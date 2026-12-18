import type { CategoryOption } from "../../domain/entities";
import type { KategoriRepository } from "../../application/ports/kategori.repository";
import type { PersistenceDependencies } from "./dependencies";
export default function createKategoriRepository({
  mainDB,
}: PersistenceDependencies) {
  const kategoriRepository: KategoriRepository = {
    async all() {
      const data = await mainDB("kategori")
        .select("id", "name")
        .orderBy("name", "asc");
      return data as CategoryOption[];
    },
  };
  return kategoriRepository;
}
