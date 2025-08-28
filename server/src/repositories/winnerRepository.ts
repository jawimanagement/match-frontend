import { ENV } from "../config/env";
import mainDB from "../services/knexMainDB";
import noesaConstants from "../utils/costants";
import dataTableQuery, { DataTableRequest } from "../utils/datatable";

/**
 * @todo filter medal results for the medals conversion logic
 */

interface OtherRulesProps {
    requiredCategories: { value: number, categories: string };
    minimumAthletesContingent: number;
}

interface MedalRulesFilterProps {
    queryString: string;
    convertMedalQuery: string;
    otherRules: OtherRulesProps;
}

const winnerRepository = {
    async list(params: DataTableRequest) {
        const baseQuery = mainDB("winner")
            .innerJoin("event_detail", "event_detail.id", "winner.event_detail_id")
            .innerJoin("event_peserta", "event_peserta.group_id", "winner.group_id")
            .innerJoin("event_kontingen", "event_kontingen.id", "winner.kontingen_id")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id")
            .innerJoin("gender", "gender.id", "event_detail.gender_id")
            .innerJoin("golongan", "golongan.id", "event_detail.golongan_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "event_detail.kelas_id")
            .select(
                "winner.id",
                "kategori.name as kategori",
                "golongan.name as golongan",
                "gender.alias as gender",
                "kelas_tdg.name as kelas",
                "winner.level",
                "winner.status",
                "winner.group_id",
                "event_kontingen.name as kontingen",
            )

        let sortDir = "";
        let sortColumn = "";

        params.columns.forEach(item => {
            if (item.sortDir !== "") {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });

        if (sortColumn !== "" && sortDir !== "") baseQuery.orderBy(sortColumn, sortDir);

        const countQuery = mainDB("winner")
            .count({ total: "*" })
            .innerJoin("event_detail", "event_detail.id", "winner.event_detail_id")
            .innerJoin("event_peserta", "event_peserta.group_id", "winner.group_id")
            .innerJoin("event_kontingen", "event_kontingen.id", "winner.kontingen_id")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id")
            .innerJoin("gender", "gender.id", "event_detail.gender_id")
            .innerJoin("golongan", "golongan.id", "event_detail.golongan_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "event_detail.kelas_id");

        countQuery.where((builder) => dataTableQuery.searchQuery(builder, params));
        countQuery.where((builder) => dataTableQuery.filtersQuery(builder, params));

        // Apply same filters to main query
        baseQuery.where((builder) => dataTableQuery.searchQuery(builder, params));

        // Apply same filters to main query
        baseQuery.where((builder) => dataTableQuery.filtersQuery(builder, params));

        // Now apply pagination to baseQuery
        baseQuery.limit(params.limit).offset(params.offset);

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        // ✅ 6. Enrich athlete names (optional)
        for (let i = 0; i < list.length; i++) {
            const pesertaData: { name: string }[] = await mainDB("event_peserta")
                .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
                .select("peserta.name")
                .where({ "event_peserta.group_id": list[i]?.group_id as string });

            if (pesertaData.length > 0) {
                list[i]["athletes"] = pesertaData.map(item => item.name);
            }
        }

        return { list, total };
    },

    async listMedals(params: DataTableRequest) {

        // apply medal rules filtering
        const applyMedalRulesFilter = (medalRules: any[]): MedalRulesFilterProps => {
            let queryString: string = "AND 1=1";
            let convertMedalQuery: string = "";
            let otherRules: OtherRulesProps = { requiredCategories: { value: 0, categories: "" }, minimumAthletesContingent: 0 };
            for (let i = 0; i < medalRules.length; i++) {
                switch (medalRules[i].name as string) {

                    case ENV.MEDAL_RULES.CONVERT_MEDAL as string:
                        if (medalRules[i].input !== null) {
                            let categoryQuery: string = "";
                            if (Array.isArray(medalRules[i].categories) && Array.from(medalRules[i].categories).length > 0) {
                                const c = Array.from(medalRules[i].categories);
                                categoryQuery += ` AND ed.kategori_id IN ('${c.join("', '")}')`;
                            }
                            // let whereQuery = "";
                            // if (Array.isArray())
                            queryString += ` AND (SELECT COUNT(DISTINCT(ep.id)) FROM event_peserta ep INNER JOIN event_detail ed ON ed.id = ep.event_detail_id WHERE ep.event_id = '${medalRules[i].event_id}' AND ep.kontingen_id = event_kontingen.id ${categoryQuery} LIMIT 1) > ${medalRules[i].input}`
                        }
                        break;

                    case ENV.MEDAL_RULES.EXCLUDE_CATEGORY as string:
                        if (Array.isArray(medalRules[i].categories) && Array.from(medalRules[i].categories).length > 0) {
                            const c = Array.from(medalRules[i].categories);
                            queryString += ` AND w.event_detail_id NOT IN ('${c.join("', '")}')`;
                        }
                        break;

                    case ENV.MEDAL_RULES.MINIMUM_ATHLETES_A_CATEGORY as string:
                        if (medalRules[i].input !== null) {
                            let categoryQuery: string = "";
                            if (Array.isArray(medalRules[i].categories) && Array.from(medalRules[i].categories).length > 0) {
                                const c = Array.from(medalRules[i].categories);
                                categoryQuery += ` AND epp.event_detail_id IN ('${c.join("', '")}')`;
                            }
                            const a = `(SELECT edd.id FROM event_detail edd WHERE (SELECT COUNT(DISTINCT(epp.group_id)) FROM event_peserta epp WHERE epp.event_detail_id = edd.id AND epp.kontingen_id = event_kontingen.id ${categoryQuery} LIMIT 1) < ${medalRules[i].input} AND edd.event_id = '${medalRules[i].event_id}')`;
                            queryString += ` AND w.event_detail_id NOT IN ${a}`
                        }
                        break;

                    case ENV.MEDAL_RULES.REQUIRED_CATEGORIES_A_CONTINGENT as string:
                        if (Array.isArray(medalRules[i].categories) && Array.from(medalRules[i].categories).length > 0) {
                            let categoryData: string = "";
                            const c = Array.from(medalRules[i].categories);
                            categoryData += `('${c.join("', '")}')`;
                            otherRules.requiredCategories = { categories: categoryData, value: 1 }
                        }
                        break;

                    case ENV.MEDAL_RULES.MINIMUM_ATHLETES_A_CONTINGENT as string:
                        if (medalRules[i].input !== null) {
                            otherRules.minimumAthletesContingent = medalRules[i].input as number;
                        }
                        break;
                }
            }

            return { queryString, convertMedalQuery, otherRules };
        }

        let buildQuery: MedalRulesFilterProps = { queryString: "", convertMedalQuery: "", otherRules: { requiredCategories: { value: 0, categories: "" }, minimumAthletesContingent: 0 } };

        if (Array.isArray(params.filter) && params.filter.filter(item => item.column === "event_kontingen.event_id").length > 0) {
            const event_id = params.filter.filter(item => item.column === "event_kontingen.event_id")[0].value;
            const rulesQuery = mainDB("medal_rules")
            if (Array.isArray(event_id) && event_id.length > 0) {
                rulesQuery.whereIn("event_id", event_id);
            } else {
                rulesQuery.where({ event_id });
            }

            const medalRules = await rulesQuery;

            buildQuery = applyMedalRulesFilter(medalRules);

            // console.log({ buildQuery });
        }

        const baseQuery = mainDB("event_kontingen")
            .innerJoin("events", "events.id", "event_kontingen.event_id")
            .select(
                "event_kontingen.id",
                "event_kontingen.name",

                mainDB.raw(`(SELECT COUNT(w.id) FROM winner w INNER JOIN event_detail edet ON edet.id = w.event_detail_id WHERE w.kontingen_id = event_kontingen.id AND w.level IN (3, 4) AND edet.kategori_id IN ('${noesaConstants.tandingIDS.join("', '")}') ${buildQuery.queryString} LIMIT 1) as tandingBronze`),
                mainDB.raw(`(SELECT COUNT(w.id) FROM winner w INNER JOIN event_detail edet ON edet.id = w.event_detail_id WHERE w.kontingen_id = event_kontingen.id AND w.level = 2 AND edet.kategori_id IN ('${noesaConstants.tandingIDS.join("', '")}') ${buildQuery.queryString} LIMIT 1) as tandingSilver`),
                mainDB.raw(`(SELECT COUNT(w.id) FROM winner w INNER JOIN event_detail edet ON edet.id = w.event_detail_id WHERE w.kontingen_id = event_kontingen.id AND w.level = 1 AND edet.kategori_id IN ('${noesaConstants.tandingIDS.join("', '")}') ${buildQuery.queryString} LIMIT 1) as tandingGold`),

                mainDB.raw(`(SELECT COUNT(w.id) FROM winner w INNER JOIN event_detail edet ON edet.id = w.event_detail_id WHERE w.kontingen_id = event_kontingen.id AND w.level IN (3, 4) AND edet.kategori_id NOT IN ('${noesaConstants.tandingIDS.join("', '")}') ${buildQuery.queryString} LIMIT 1) as tgrBronze`),
                mainDB.raw(`(SELECT COUNT(w.id) FROM winner w INNER JOIN event_detail edet ON edet.id = w.event_detail_id WHERE w.kontingen_id = event_kontingen.id AND w.level = 2 AND edet.kategori_id NOT IN ('${noesaConstants.tandingIDS.join("', '")}') ${buildQuery.queryString} LIMIT 1) as tgrSilver`),
                mainDB.raw(`(SELECT COUNT(w.id) FROM winner w INNER JOIN event_detail edet ON edet.id = w.event_detail_id WHERE w.kontingen_id = event_kontingen.id AND w.level = 1 AND edet.kategori_id NOT IN ('${noesaConstants.tandingIDS.join("', '")}') ${buildQuery.queryString} LIMIT 1) as tgrGold`),

                mainDB.raw(`(SELECT COUNT(w.id) FROM winner w INNER JOIN event_detail edet ON edet.id = w.event_detail_id WHERE w.kontingen_id = event_kontingen.id AND w.level IN (3, 4) ${buildQuery.queryString} LIMIT 1) as bronze`),
                mainDB.raw(`(SELECT COUNT(w.id) FROM winner w INNER JOIN event_detail edet ON edet.id = w.event_detail_id WHERE w.kontingen_id = event_kontingen.id AND w.level = 2 ${buildQuery.queryString} LIMIT 1) as silver`),
                mainDB.raw(`(SELECT COUNT(w.id) FROM winner w INNER JOIN event_detail edet ON edet.id = w.event_detail_id WHERE w.kontingen_id = event_kontingen.id AND w.level = 1 ${buildQuery.queryString} LIMIT 1) as gold`),

                mainDB.raw(`(SELECT COUNT(w.id) FROM winner w INNER JOIN event_detail edet ON edet.id = w.event_detail_id WHERE w.kontingen_id = event_kontingen.id AND w.level IN (1, 2, 3, 4) ${buildQuery.queryString} LIMIT 1) as total`),
                mainDB.raw(`${buildQuery.otherRules.requiredCategories.categories.length > 0 && buildQuery.otherRules.requiredCategories.value > 0 ? `(CASE WHEN (SELECT COUNT(DISTINCT(ep.event_detail_id)) FROM event_peserta ep WHERE ep.kontingen_id = event_kontingen.id AND ep.event_detail_id IN ${buildQuery.otherRules.requiredCategories.categories} LIMIT 1) < ${buildQuery.otherRules.requiredCategories.value} THEN 0 ELSE 1 END)` : `1`} as requiredCategories`),
                mainDB.raw(`${buildQuery.otherRules.minimumAthletesContingent > 0 ? `(CASE WHEN (SELECT COUNT(DISTINCT(ep.group_id)) FROM event_peserta ep WHERE ep.kontingen_id = event_kontingen.id LIMIT 1) < ${buildQuery.otherRules.minimumAthletesContingent} THEN 0 ELSE 1 END)` : `1`} as minimumAthletesContingent`)
            )
            .where({ "event_kontingen.status": 1 })
            .orderBy("total", "desc")
            .orderBy("gold", "desc")
            .orderBy("silver", "desc")
            .orderBy("gold", "desc")

        let sortDir = "";
        let sortColumn = "";

        params.columns.forEach(item => {
            if (item.sortDir !== "") {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });

        if (sortColumn !== "" && sortDir !== "") baseQuery.orderBy(sortColumn, sortDir);

        const countQuery = mainDB("event_kontingen")
            .innerJoin("events", "events.id", "event_kontingen.event_id")
            .where({ "event_kontingen.status": 1 })
            .count({ total: "*" });

        countQuery.where((builder) => dataTableQuery.searchQuery(builder, params));
        countQuery.where((builder) => dataTableQuery.filtersQuery(builder, params));

        // Apply same filters to main query
        baseQuery.where((builder) => dataTableQuery.searchQuery(builder, params));

        // Apply same filters to main query
        baseQuery.where((builder) => dataTableQuery.filtersQuery(builder, params));

        // Now apply pagination to baseQuery
        baseQuery.limit(params.limit).offset(params.offset);

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        return { list, total, query: baseQuery.toQuery() };
    }
};

export default winnerRepository;