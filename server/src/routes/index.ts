import { Router } from 'express';
import userRoutes from './user';
import eventKontingenRoutes from './event/eventKontingen';
import eventPesertaRoutes from './event/eventPeserta';
import eventsRoutes from './event/events';
import genderRoutes from './gender';
import golonganRoutes from './golongan';
import kelasRoutes from './kelas';
import kategoriRoutes from './kategori';
import authRoutes from './auth';
import lottingRoutes from './lotting';
import scheduleRoutes from './schedule';
import eventDetailRouter from './event/eventDetail';
import winnerRouter from './winner';
import medalRulesRoutes from './medalRules';
import mvpRoutes from './mvp';

const router = Router();

router.use(authRoutes);
router.use(userRoutes);
router.use(eventKontingenRoutes);
router.use(eventPesertaRoutes);
router.use(eventsRoutes);
router.use(genderRoutes);
router.use(golonganRoutes);
router.use(kelasRoutes);
router.use(kategoriRoutes);
router.use(lottingRoutes);
router.use(scheduleRoutes);
router.use(eventDetailRouter);
router.use(winnerRouter);
router.use(medalRulesRoutes);
router.use(mvpRoutes);

export default router;
