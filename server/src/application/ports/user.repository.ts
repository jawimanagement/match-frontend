import type { User } from "../../domain/User";
export interface UserRepository {
    save(user: User): Promise<void>;
    findByEmail(email: string): Promise<User>;
    findByID(id: string): Promise<User>;
    list(): Promise<User[]>;
    listLoginFrontEnd(): Promise<User[]>;
    dataDashboard(): Promise<{
        event: number;
        kontingen: number;
        peserta: number;
        jadwal: number;
    }>;
}
