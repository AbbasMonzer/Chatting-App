import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import requireAuth from '../middleware/requireAuth.js';
import limitFailedAttempts from '../middleware/limitFailedAttempts.js';

const router = Router();

// 10 wrong passwords from one address, then that address waits 15 minutes
const limitLogins = limitFailedAttempts({ max: 10, windowMs: 15 * 60 * 1000 });

router.post('/register', authController.register);
router.post('/login', limitLogins, authController.login);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);

export default router;