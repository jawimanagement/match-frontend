import type { AgeGroupOption } from "../../domain/entities";
import type { GolonganRepository } from "../../application/ports/golongan.repository";
import type { PersistenceDependencies } from "./dependencies";
export default function createGolonganRepository({
  mainDB,
}: PersistenceDependencies) {
  const golonganRepository: GolonganRepository = {
    async all() {
      const data = await mainDB("golongan")
        .select("id", "name")
        .orderBy("name", "asc");
      return data as AgeGroupOption[];
    },
  };
  return golonganRepository;
}
