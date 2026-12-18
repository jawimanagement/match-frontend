import { createAuthController } from "./controllers/auth.controller";
import { createEventDetailController } from "./controllers/event/detail.controller";
import { createEventsController } from "./controllers/event/event.controller";
import { createEventKontingenController } from "./controllers/event/kontingen.controller";
import { createEventPesertaController } from "./controllers/event/peserta.controller";
import { createGenderController } from "./controllers/gender.controller";
import { createGolonganController } from "./controllers/golongan.controller";
import { createKategoriController } from "./controllers/kategori.controller";
import { createKelasController } from "./controllers/kelas.controller";
import { createLottingController } from "./controllers/lotting.controller";
import { createMedalRulesController } from "./controllers/medalRules.controller";
import { createMvpController } from "./controllers/mvp.controller";
import { createScheduleController } from "./controllers/schedule.controller";
import { createUserController } from "./controllers/user.controller";
import { createWinnerController } from "./controllers/winner.controller";
import type { ApplicationServices } from "../../application/services";
export function createControllers(services: ApplicationServices) {
  return {
    auth: createAuthController(services.auth),
    eventDetail: createEventDetailController(services.eventDetail),
    events: createEventsController(services.events),
    eventKontingen: createEventKontingenController(services.eventKontingen),
    eventPeserta: createEventPesertaController(services.eventPeserta),
    gender: createGenderController(services.gender),
    golongan: createGolonganController(services.golongan),
    kategori: createKategoriController(services.kategori),
    kelas: createKelasController(services.kelas),
    lotting: createLottingController(services.lotting),
    medalRules: createMedalRulesController(services.medalRules),
    mvp: createMvpController(services.mvp),
    schedule: createScheduleController(services.schedule),
    user: createUserController(services.user),
    winner: createWinnerController(services.winner),
  };
}
export type Controllers = ReturnType<typeof createControllers>;
