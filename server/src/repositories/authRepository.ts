import { randomUUID } from "crypto";
import middleware from "../config/middleware";
import { Auth } from "../domain/Auth";
import dewanDB from "../services/knexDewanDB";
import jawiDB from "../services/knexJawiDB";
import { User } from "../domain/User";
import { DataTableRequest } from "../utils/datatable";
import { ENV } from "../config/env";

const authRepository = {
    async login({ username, password }: { username: string, password: string }) {
        try {
            const payloads = new Auth({ username, password });
            const user = await payloads.getByUsername();
            const userLoginID = randomUUID();
            let token: string = "";
            if (user?.password) {

                const isMatch = await payloads.matchPassword(user.password);
                if (!isMatch) {
                    throw new Error(`Password mismatch`);
                }

                await dewanDB.transaction(async (trx) => {

                    token = middleware.generateToken(user.id, user.email);

                    await trx("user_login").insert({
                        id: userLoginID,
                        user_id: user.id,
                        created_by: user.id,
                        token: token,
                    });

                });
            } else {
                throw new Error("Unknown Error");
            }

            return { user: { name: user.name, role_id: user.role_id, email: user.email, id: userLoginID }, token };
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },

    async logout(id: string) {
        try {
            const data = await dewanDB("user_login").where({ id }).first();
            await dewanDB.transaction(async (trx) => {
                if (data) {
                    await trx("user_login").where({ id }).delete();
                } else {
                    throw new Error("User not found");
                }
            });
        } catch (error: any) {
            throw new Error(error);
        }
    },

    async findByTokenAndID(token: string, user_id: string) {
        try {
            const data = await dewanDB("user_login").where({ user_id, token }).first();
            if (!data?.id) {
                throw new Error("User not found");
            }

            const user = await jawiDB("user").select("*").where({ "id": user_id }).first();

            return user as User;
        } catch (error: any) {
            throw new Error(error);
        }
    },

    async onlineUser(params: DataTableRequest) {
        const baseQuery = dewanDB("user_login")
            .innerJoin(`${ENV.JAWI_DB.NAME}.user`, `${ENV.JAWI_DB.NAME}.user.id`, 'user_login.user_id')
            .select(
                "user_login.id",
                "user_login.arena",
                "user_login.created_at",
                "user.name as username",
            );

        const applySearchFilter = (builder: any) => {
            const searchValue = `%${params.search.value}%`;

            if (params.search.value !== "") {
                if (params.search.column !== "") {
                    builder.where(params.search.column, "like", searchValue);
                } else {
                    params.columns.forEach((col, index) => {
                        if (col.searchable) {
                            if (index === 0) {
                                builder.where(col.name, "like", searchValue);
                            } else {
                                builder.orWhere(col.name, "like", searchValue);
                            }
                        }
                    });
                }
            }
        };

        let sortDir = "";
        let sortColumn = "";

        params.columns.forEach(item => {
            if (item.sortDir !== "") {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });

        if (sortColumn !== "" && sortDir !== "") baseQuery.orderBy(sortColumn, sortDir);

        // Clone for total count with filter
        const countQuery = dewanDB("user_login").count({ total: "*" });
        countQuery.where((builder) => applySearchFilter(builder));

        // Apply same filters to main query
        baseQuery.where((builder) => applySearchFilter(builder));

        // Now apply pagination to baseQuery
        baseQuery.limit(params.limit).offset(params.offset);

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        return { list, total, query: baseQuery.toQuery() };
    },

    async terminateSession(id: string) {
        try {
            const data = await dewanDB("user_login").where({ id }).first();
            await dewanDB.transaction(async (trx) => {
                if (data) {
                    await trx("user_login").where({ id }).delete();
                } else {
                    throw new Error("User not found");
                }
            });
        } catch (error: any) {
            throw new Error(error);
        }
    },
}

export default authRepository;