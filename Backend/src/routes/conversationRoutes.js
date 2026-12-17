import { Router } from 'express';
import * as conversationController from '../controllers/conversationController.js';
import requireAuth from '../middleware/requireAuth.js';

const router = Router();

router.use(requireAuth); // every route below needs a logged-in user

router.get('/', conversationController.list);
router.post('/', conversationController.open);
router.post('/groups', conversationController.createGroup);
router.patch('/:id', conversationController.rename);
router.post('/:id/members', conversationController.addMembers);
router.delete('/:id/members/:userId', conversationController.removeMember);
router.get('/:id/messages', conversationController.messages);
router.post('/:id/messages', conversationController.send);

export default router;
