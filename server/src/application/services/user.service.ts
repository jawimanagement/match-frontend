import type { User } from "../../domain/User";
import type { UserRepository } from "../ports/user.repository";
export function createUserService(repository: UserRepository): UserRepository {
    return {
        save(user: User) { return repository.save(user); },
        findByEmail(email: string) { return repository.findByEmail(email); },
        findByID(id: string) { return repository.findByID(id); },
        list() { return repository.list(); },
        listLoginFrontEnd() { return repository.listLoginFrontEnd(); },
        dataDashboard() { return repository.dataDashboard(); },
    };
}
export type UserService = ReturnType<typeof createUserService>;
