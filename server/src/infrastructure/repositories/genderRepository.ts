import type { GenderRepository } from "../../application/ports/gender.repository";
import type { PersistenceDependencies } from "./dependencies";
export default function createGenderRepository({
  mainDB,
}: PersistenceDependencies) {
  const genderRepository: GenderRepository = {
    async all() {
      const data = await mainDB("gender")
        .select("id", "alias as name")
        .orderBy("alias", "asc");
      return data as {
        id: string;
        name: string;
      }[];
    },
  };
  return genderRepository;
}
