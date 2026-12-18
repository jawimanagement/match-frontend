import type { MvpRepository } from "../../application/ports/mvp.repository";
import dataTableQuery from "../database/datatable";
import type { DataTableRequest } from "../../application/contracts/datatable";
import type { PersistenceDependencies } from "./dependencies";
export default function createMvpRepository({
  mainDB,
}: PersistenceDependencies) {
  /**
   * @todo fixing MVP list query
   */
  const mvpRepository: MvpRepository = {
    async list(params: DataTableRequest) {
      const nextPartaiQuery = (corner: "red" | "blue") =>
        `(SELECT j.partai FROM jadwal j WHERE j.event_id = jadwal.event_id AND j.kategori_id = jadwal.kategori_id AND j.golongan_id = jadwal.golongan_id AND j.gender_id = jadwal.gender_id AND j.kelas_id = jadwal.kelas_id AND j.pool = jadwal.pool AND j.${corner}_bye = jadwal.partai AND j.winner IS NULL AND j.id != jadwal.id LIMIT 1)`;
      const baseQuery = mainDB("jadwal")
        .innerJoin("event_peserta", "event_peserta.group_id", "jadwal.winner")
        .innerJoin(
          "event_kontingen",
          "event_kontingen.id",
          "event_peserta.kontingen_id",
        )
        .innerJoin("kategori", "jadwal.kategori_id", "kategori.id")
        .innerJoin("golongan", "jadwal.golongan_id", "golongan.id")
        .innerJoin("gender", "gender.id", "jadwal.gender_id")
        .leftJoin("kelas_tdg", "kelas_tdg.id", "jadwal.kelas_id")
        .select(
          "jadwal.id",
          mainDB.raw(
            "(SELECT j.winner FROM jadwal j WHERE j.winner = event_peserta.group_id ORDER BY FIELD(j.cualification, 3, 2) LIMIT 1) as winner",
          ),
          "jadwal.pool",
          "jadwal.winner",
          "jadwal.partai",
          "event_peserta.group_id",
          mainDB.raw(
            "IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalScore",
          ),
          mainDB.raw(
            "IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.bina.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.bina.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalBinaScore",
          ),
          mainDB.raw(
            "IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.hukum.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.hukum.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalHukumScore",
          ),
          mainDB.raw(
            "IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.peringatan.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.peringatan.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalPeringatanScore",
          ),
          mainDB.raw(
            "IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.jatuh.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.jatuh.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalJatuhanScore",
          ),
          mainDB.raw(
            "IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.tendang.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.tendang.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalTendanganScore",
          ),
          mainDB.raw(
            "IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.pukul.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.pukul.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalPukulanScore",
          ),
          mainDB.raw(
            "(SELECT p.name FROM peserta p INNER JOIN event_peserta ep ON ep.peserta_id = p.id WHERE ep.group_id = event_peserta.group_id LIMIT 1) as pesertaName",
          ),
          "event_kontingen.name as kontingen",
          mainDB.raw(
            "(SELECT j.cualification FROM jadwal j WHERE j.winner = event_peserta.group_id ORDER BY FIELD(j.cualification, 3, 2) LIMIT 1) as cualification",
          ),
          "gender.alias as gender",
          "golongan.name as group",
          "kategori.name as kategori",
          "kelas_tdg.name as kelas",
          mainDB.raw(
            `IFNULL(${nextPartaiQuery("red")}, ${nextPartaiQuery("blue")}) as nextPartai`,
          ),
        )
        .whereRaw(
          "jadwal.winner NOT IN (SELECT w.group_id FROM winner w WHERE w.level IN (2, 3, 4) AND w.event_detail_id = event_peserta.event_detail_id)",
        )
        .whereIn("jadwal.cualification", [2, 3]) // semi final and grand final
        .where({ "jadwal.schedule_type": 1 })
        .whereRaw("jadwal.score IS NOT NULL")
        .whereRaw("jadwal.winner IS NOT NULL")
        .orderBy("totalScore", "desc")
        .orderBy("totalPeringatanScore", "asc")
        .orderBy("totalHukumScore", "asc")
        .orderBy("totalBinaScore", "asc")
        .orderBy("totalJatuhanScore", "desc")
        .orderBy("totalTendanganScore", "desc")
        .orderBy("totalPukulanScore", "desc")
        .groupBy("jadwal.winner");
      baseQuery.where((builder) => {
        dataTableQuery.searchQuery(builder, params);
        dataTableQuery.filtersQuery(builder, params);
      });
      let sortDir = "";
      let sortColumn = "";
      params.columns.forEach((item) => {
        if (item.sortDir !== "") {
          sortDir = item.sortDir;
          sortColumn = item.name;
        }
      });
      if (sortColumn !== "" && sortDir !== "")
        baseQuery.orderBy(sortColumn, sortDir);
      const countQuery = mainDB("jadwal")
        .innerJoin("event_peserta", "event_peserta.group_id", "jadwal.winner")
        .innerJoin(
          "event_kontingen",
          "event_kontingen.id",
          "event_peserta.kontingen_id",
        )
        .innerJoin("kategori", "jadwal.kategori_id", "kategori.id")
        .innerJoin("golongan", "jadwal.golongan_id", "golongan.id")
        .innerJoin("gender", "gender.id", "jadwal.gender_id")
        .leftJoin("kelas_tdg", "kelas_tdg.id", "jadwal.kelas_id")
        .whereRaw(
          "jadwal.winner NOT IN (SELECT w.group_id FROM winner w WHERE w.level IN (2, 3, 4) AND w.event_detail_id = event_peserta.event_detail_id)",
        )
        .whereIn("jadwal.cualification", [2, 3]) // semi final and grand final
        .where({ "jadwal.schedule_type": 1 })
        .whereRaw("jadwal.score IS NOT NULL")
        .modify((builder) => {
          dataTableQuery.searchQuery(builder, params);
          dataTableQuery.filtersQuery(builder, params);
        })
        .countDistinct({ total: "jadwal.winner" });
      const [countResult] = await countQuery;
      const total = Number(countResult.total);
      const list = await baseQuery;
      return { list, total };
    },
  };
  return mvpRepository;
}
