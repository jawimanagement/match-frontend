import { User } from "../domain/User";
import jawiDB from "../services/knexJawiDB";


const userRepository = {
    async save(user: User): Promise<void> {
        await jawiDB('user').insert({
            id: user.id,
            name: user.name,
            email: user.email,
            password: user.password,
        });
    },

    async findByEmail(email: string): Promise<User> {
        const user = await jawiDB('user').select("id", "name", "email").where({ email }).first();
        if (!user) throw new Error('User not found');
        return new User({
            name: user.name,
            email: user.email,
            password: user.password,
        }, user.id);
    },

    async findByID(id: string): Promise<User> {
        const user = await jawiDB('user').select("id", "name", "email").where({ id }).first();
        if (!user) throw new Error('User not found');
        return new User({
            name: user.name,
            email: user.email,
            password: user.password,
        }, user.id);
    },

    async list(): Promise<User[]> {
        const users = await jawiDB("user")
            .select("id", "name", "email")
            .limit(10);

        return users as User[];
    },

    async listLoginFrontEnd(): Promise<User[]> {
        const users = await jawiDB("user")
            .select("id", "name", "email")
            .whereIn("role_id", [5, 7]) // operator, dewan

        return users as User[];
    },
};

export default userRepository;
