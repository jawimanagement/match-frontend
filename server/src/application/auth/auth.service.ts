import type { AuthDependencies, LoginInput } from "../ports/auth";
import type { LoginResult } from "../../domain/Auth";
import type { DataTableRequest } from "../contracts/datatable";
export function createAuthService({ repository, passwords, tokens, newId }: AuthDependencies) {
    return {
        async login({ username, password }: LoginInput): Promise<LoginResult> {
            const user = await repository.findCredentials(username);
            if (!user)
                throw new Error("Invalid credentials");
            const sessionId = newId();
            if (!user.password)
                throw new Error("Unknown Error");
            if (!await passwords.matches(password, user.password))
                throw new Error("Password mismatch");
            const token = tokens.sign(user.id, user.email);
            await repository.insertSession({ id: sessionId, user_id: user.id, created_by: user.id, token });
            // The public user.id is the session identifier, as in the existing API.
            return { user: { name: user.name, role_id: user.role_id, email: user.email, id: sessionId }, token };
        },
        async logout(id: string): Promise<void> {
            try {
                await repository.removeSession(id);
            }
            catch (error) {
                throw new Error(String(error));
            }
        },
        async terminateSession(id: string): Promise<void> {
            try {
                await repository.removeSession(id);
            }
            catch (error) {
                throw new Error(String(error));
            }
        },
        async findByTokenAndID(token: string, userId: string) {
            try {
                return await repository.findByTokenAndID(token, userId);
            }
            catch (error) {
                throw new Error(String(error));
            }
        },
        onlineUser(params: DataTableRequest) { return repository.onlineUser(params); },
    };
}
export type AuthService = ReturnType<typeof createAuthService>;
