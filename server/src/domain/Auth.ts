export interface AuthProps {
    username: string;
    password: string;
}
export type { AdminCredentialUser as CredentialUser } from "./entities";
export interface LoginResult {
    user: {
        name: string;
        role_id: string;
        email: string;
        id: string;
    };
    token: string;
}
export interface SessionRecord {
    id: string;
    user_id: string;
    created_by: string;
    token: string;
}
export interface OnlineUser {
    id: string;
    arena: string | null;
    created_at: Date;
    username: string;
}
