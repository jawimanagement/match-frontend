import dewanDB from "../infrastructure/database/knexDewanDB";
import categories from "../infrastructure/config/categories";
import { passwords } from "../infrastructure/security/passwords";
import mainDB from "../infrastructure/database/knexMainDB";
import createAuditLogger from "../infrastructure/database/logger";
import type { PersistenceDependencies } from "../infrastructure/repositories/dependencies";
import { randomUUID } from "node:crypto";
import { createAuthService } from "../application/auth/auth.service";
import type { ApplicationServices } from "../application/services";
import createAuthRepository from "../infrastructure/repositories/authRepository";
import { createTokenService } from "../infrastructure/security/tokens";
import { ENV } from "../infrastructure/config/env";
import { createAuthMiddleware } from "../presentation/http/middleware/auth";
import { createControllers } from "../presentation/http/controllers";
import createEventDetailRepository from "../infrastructure/repositories/eventDetailRepository";
import { createEventDetailService } from "../application/services/eventDetail.service";
import createEventKontingenRepository from "../infrastructure/repositories/eventKontingenRepository";
import { createEventKontingenService } from "../application/services/eventKontingen.service";
import createEventPesertaRepository from "../infrastructure/repositories/eventPesertaRepository";
import { createEventPesertaService } from "../application/services/eventPeserta.service";
import createEventsRepository from "../infrastructure/repositories/eventsRepository";
import { createEventsService } from "../application/services/events.service";
import createGenderRepository from "../infrastructure/repositories/genderRepository";
import { createGenderService } from "../application/services/gender.service";
import createGolonganRepository from "../infrastructure/repositories/golonganRepository";
import { createGolonganService } from "../application/services/golongan.service";
import createKategoriRepository from "../infrastructure/repositories/kategoriRepository";
import { createKategoriService } from "../application/services/kategori.service";
import createKelasRepository from "../infrastructure/repositories/kelasRepository";
import { createKelasService } from "../application/services/kelas.service";
import createLottingRepository from "../infrastructure/repositories/lottingRepository";
import { createLottingService } from "../application/services/lotting.service";
import createMedalRulesRepository from "../infrastructure/repositories/medalRulesRepository";
import { createMedalRulesService } from "../application/services/medalRules.service";
import createMvpRepository from "../infrastructure/repositories/mvpRepository";
import { createMvpService } from "../application/services/mvp.service";
import createScheduleRepository from "../infrastructure/repositories/scheduleRepository";
import { createScheduleService } from "../application/services/schedule.service";
import createUserRepository from "../infrastructure/repositories/userRepository";
import { createUserService } from "../application/services/user.service";
import createWinnerRepository from "../infrastructure/repositories/winnerRepository";
import { createWinnerService } from "../application/services/winner.service";
export function createContainer() {
  const tokens = createTokenService(ENV.JWT_SECRET as string);
  const persistence: PersistenceDependencies = {
    mainDB,
    dewanDB,
    logger: createAuditLogger(mainDB),
    config: ENV,
    categories,
    newId: randomUUID,
  };
  const services: ApplicationServices = {
    auth: createAuthService({
      repository: createAuthRepository(persistence),
      passwords,
      tokens,
      newId: randomUUID,
    }),
    eventDetail: createEventDetailService(
      createEventDetailRepository(persistence),
    ),
    eventKontingen: createEventKontingenService(
      createEventKontingenRepository(persistence),
    ),
    eventPeserta: createEventPesertaService(
      createEventPesertaRepository(persistence),
    ),
    events: createEventsService(createEventsRepository(persistence)),
    gender: createGenderService(createGenderRepository(persistence)),
    golongan: createGolonganService(createGolonganRepository(persistence)),
    kategori: createKategoriService(createKategoriRepository(persistence)),
    kelas: createKelasService(createKelasRepository(persistence)),
    lotting: createLottingService(createLottingRepository(persistence)),
    medalRules: createMedalRulesService(
      createMedalRulesRepository(persistence),
    ),
    mvp: createMvpService(createMvpRepository(persistence)),
    schedule: createScheduleService(createScheduleRepository(persistence)),
    user: createUserService(createUserRepository(persistence)),
    winner: createWinnerService(createWinnerRepository(persistence)),
  };
  return {
    services,
    controllers: createControllers(services),
    middleware: createAuthMiddleware(services.auth, tokens),
  };
}
