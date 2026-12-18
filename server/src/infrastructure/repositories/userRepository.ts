import type { UserRepository } from "../../application/ports/user.repository";
import { User } from "../../domain/User";
import type { PersistenceDependencies } from "./dependencies";
export default function createUserRepository({
  mainDB,
}: PersistenceDependencies) {
  const userRepository: UserRepository = {
    async save(user: User): Promise<void> {
      await mainDB("user").insert({
        id: user.id,
        name: user.name,
        email: user.email,
        password: user.password,
      });
    },
    async findByEmail(email: string): Promise<User> {
      const user = await mainDB("user")
        .select("id", "name", "email", "role_id")
        .where({ email })
        .first();
      if (!user) throw new Error("User not found");
      return new User(
        {
          name: user.name,
          email: user.email,
          password: user.password,
          role_id: user.role_id,
        },
        user.id,
      );
    },
    async findByID(id: string): Promise<User> {
      const user = await mainDB("user")
        .select("id", "name", "email", "role_id")
        .where({ id })
        .first();
      if (!user) throw new Error("User not found");
      return new User(
        {
          name: user.name,
          email: user.email,
          password: user.password,
          role_id: user.role_id,
        },
        user.id,
      );
    },
    async list(): Promise<User[]> {
      const users = await mainDB("user")
        .select("id", "name", "email", "role_id")
        .limit(10);
      return users as User[];
    },
    async listLoginFrontEnd(): Promise<User[]> {
      const users = await mainDB("user")
        .select("id", "name", "email", "role_id")
        .whereIn("role_id", [5, 7]); // operator, dewan
      return users as User[];
    },
    async dataDashboard() {
      const data: {
        event: number;
        kontingen: number;
        peserta: number;
        jadwal: number;
      } = await mainDB("events")
        .select(
          mainDB.raw(`COUNT(events.id) as event`),
          mainDB.raw(
            `(SELECT COUNT(ek.id) FROM event_kontingen ek WHERE ek.event_id = events.id LIMIT 1) as kontingen`,
          ),
          mainDB.raw(
            `(SELECT COUNT(ep.id) FROM event_peserta ep WHERE ep.event_id = events.id LIMIT 1) as peserta`,
          ),
          mainDB.raw(
            `(SELECT COUNT(j.id) FROM jadwal j WHERE j.event_id = events.id LIMIT 1) as jadwal`,
          ),
        )
        .first();
      return data;
    },
  };
  return userRepository;
}
