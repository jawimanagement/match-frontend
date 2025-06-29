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
        const user = await jawiDB('user').select("id", "name", "email", "role_id").where({ email }).first();
        if (!user) throw new Error('User not found');
        return new User({
            name: user.name,
            email: user.email,
            password: user.password,
            role_id: user.role_id,
        }, user.id);
    },

    async findByID(id: string): Promise<User> {
        const user = await jawiDB('user').select("id", "name", "email", "role_id").where({ id }).first();
        if (!user) throw new Error('User not found');
        return new User({
            name: user.name,
            email: user.email,
            password: user.password,
            role_id: user.role_id,
        }, user.id);
    },

    async list(): Promise<User[]> {
        const users = await jawiDB("user")
            .select("id", "name", "email", "role_id")
            .limit(10);

        return users as User[];
    },

    async listLoginFrontEnd(): Promise<User[]> {
        const users = await jawiDB("user")
            .select("id", "name", "email", "role_id")
            .whereIn("role_id", [5, 7]) // operator, dewan

        return users as User[];
    },

    async dataDashboard() {
        const data: { event: number, kontingen: number, peserta: number, jadwal: number } = await jawiDB("events")
            .select(
                jawiDB.raw(`COUNT(events.id) as event`),
                jawiDB.raw(`(SELECT COUNT(ek.id) FROM event_kontingen ek WHERE ek.event_id = events.id LIMIT 1) as kontingen`),
                jawiDB.raw(`(SELECT COUNT(ep.id) FROM event_peserta ep WHERE ep.event_id = events.id LIMIT 1) as peserta`),
                jawiDB.raw(`(SELECT COUNT(j.id) FROM jadwal j WHERE j.event_id = events.id LIMIT 1) as jadwal`),
            )
            .first();

        return data;
    }
};

export default userRepository;
