import type { AuthRepository } from "../../application/ports/auth";
import type { CredentialUser, SessionRecord } from "../../domain/Auth";
import type { User } from "../../domain/User";
import dataTableQuery from "../database/datatable";
import type { DataTableRequest } from "../../application/contracts/datatable";
import type { PersistenceDependencies } from "./dependencies";
export default function createAuthRepository({
  mainDB,
  dewanDB,
  config: ENV,
}: PersistenceDependencies) {
  const authRepository: AuthRepository = {
    async findCredentials(username: string) {
      return (await mainDB("user")
        .select("name", "password", "email", "id", "role_id")
        .where({ username })
        .orWhere({ email: username })
        .first()) as CredentialUser | undefined;
    },
    async insertSession(session: SessionRecord) {
      await dewanDB.transaction(async (trx) => {
        await trx("user_login").insert(session);
      });
    },
    async removeSession(id: string) {
      const data = await dewanDB("user_login").where({ id }).first();
      await dewanDB.transaction(async (trx) => {
        if (!data) throw new Error("User not found");
        await trx("user_login").where({ id }).delete();
      });
    },
    async findByTokenAndID(token: string, user_id: string) {
      const session = await dewanDB("user_login")
        .where({ user_id, token })
        .first();
      if (!session?.id) throw new Error("User not found");
      return (await mainDB("user")
        .select("name", "email", "password", "role_id")
        .where({ id: user_id })
        .first()) as User;
    },
    async onlineUser(params: DataTableRequest) {
      const baseQuery = dewanDB("user_login")
        .innerJoin(
          `${ENV.MAIN_DB.NAME}.user`,
          `${ENV.MAIN_DB.NAME}.user.id`,
          "user_login.user_id",
        )
        .select(
          "user_login.id",
          "user_login.arena",
          "user_login.created_at",
          "user.name as username",
        );
      let sortDir = "";
      let sortColumn = "";
      params.columns.forEach((item) => {
        if (item.sortDir !== "") {
          sortDir = item.sortDir;
          sortColumn = item.name;
        }
      });
      if (sortColumn !== "" && sortDir !== "")
        baseQuery.orderBy(sortColumn, sortDir);
      // Clone for total count with filter
      const countQuery = dewanDB("user_login").count({ total: "*" });
      countQuery.where((builder) =>
        dataTableQuery.searchQuery(builder, params),
      );
      // Apply same filters to main query
      baseQuery.where((builder) => dataTableQuery.searchQuery(builder, params));
      // Now apply pagination to baseQuery
      baseQuery.limit(params.limit).offset(params.offset);
      const [countResult] = await countQuery;
      const total = Number(countResult.total);
      const list = await baseQuery;
      return { list, total };
    },
  };
  return authRepository;
}
