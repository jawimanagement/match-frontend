import { Knex } from "knex";
const setInc = async (knex: Knex, tableName: string) => {
  await knex.raw(`DROP TRIGGER IF EXISTS set_inc_before_insert_${tableName};`);
  await knex.raw(`
    CREATE TRIGGER set_inc_before_insert_${tableName}
    BEFORE INSERT ON ${tableName}
    FOR EACH ROW
    SET NEW.inc = (
      SELECT IFNULL(MAX(inc), 0) + 1 FROM ${tableName}
    );
  `);
};
const dropConstraints = async (knex: Knex, tableName: string) => {
  const foreignKeys = await knex.raw(
    `
    SELECT CONSTRAINT_NAME
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_NAME = ? AND TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL
    `,
    [tableName],
  );
  for (const row of foreignKeys[0]) {
    await knex.raw(`ALTER TABLE ?? DROP FOREIGN KEY ??`, [
      tableName,
      row.CONSTRAINT_NAME,
    ]);
  }
};
const tableName = {
  role: "role",
  user: "user",
  validNia: "valid_nia",
  userLogin: "user_login",
  events: "events",
  medalRules: "medal_rules",
  gender: "gender",
  golongan: "golongan",
  kategori: "kategori",
  kelas: "kelas",
  eventDetail: "event_detail",
  kontingen: "kontingen",
  peserta: "peserta",
  coach: "coach",
  manager: "manager",
  eventCoach: "event_coach",
  eventKontingen: "event_kontingen",
  eventPeserta: "event_peserta",
  weight: "weight",
  weightVerification: "weight_verification",
  undian: "undian",
  jadwal: "jadwal",
  winner: "winner",
};
const database = {
  setInc,
  dropConstraints,
  tableName,
};
export default database;
