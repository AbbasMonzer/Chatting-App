import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import requireAuth from '../middleware/requireAuth.js';

const router = Router();

router.use(requireAuth);

router.get('/', userController.search);
router.patch('/me', userController.updateMe);

export default router;
