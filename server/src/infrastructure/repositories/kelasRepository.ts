import type { WeightClassOption } from "../../domain/entities";
import type { KelasRepository } from "../../application/ports/kelas.repository";
import type { PersistenceDependencies } from "./dependencies";
export default function createKelasRepository({
  mainDB,
}: PersistenceDependencies) {
  const kelasRepository: KelasRepository = {
    async all() {
      const data = await mainDB("kelas_tdg")
        .select("id", "name")
        .orderBy("name", "asc");
      return data as WeightClassOption[];
    },
  };
  return kelasRepository;
}
