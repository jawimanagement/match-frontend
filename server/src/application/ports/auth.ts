import type { AuthProps, CredentialUser, OnlineUser, SessionRecord } from "../../domain/Auth";
import type { User } from "../../domain/User";
import type { DataTableRequest } from "../contracts/datatable";
export interface AuthRepository {
    findCredentials(username: string): Promise<CredentialUser | undefined>;
    insertSession(session: SessionRecord): Promise<void>;
    removeSession(id: string): Promise<void>;
    findByTokenAndID(token: string, userId: string): Promise<User>;
    onlineUser(params: DataTableRequest): Promise<{
        list: OnlineUser[];
        total: number;
    }>;
}
export interface PasswordHasher {
    hash(password: string): Promise<string>;
    matches(password: string, hash: string): Promise<boolean>;
}
export interface TokenService {
    sign(id: string, email: string): string;
    verify(token: string): {
        id: string;
    };
}
export interface AuthDependencies {
    repository: AuthRepository;
    passwords: PasswordHasher;
    tokens: TokenService;
    newId: () => string;
}
export type LoginInput = AuthProps;
