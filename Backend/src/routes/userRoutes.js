import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import requireAuth from '../middleware/requireAuth.js';

const router = Router();

router.use(requireAuth); // every route below needs a logged-in user

router.get('/', userController.search);
router.patch('/me', userController.updateMe);

export default router;
