import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validate, validateObjectId } from '../middleware/validateMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  assignRoleSchema,
  createUserSchema,
  setUserStatusSchema,
  updateUserSchema,
} from '../validators/userValidators.js';

const router = Router();

router.use(authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN));

router.get('/', userController.listUsers);
router.post('/', validate(createUserSchema), userController.createUser);
router.patch(
  '/:id',
  validateObjectId('id'),
  validate(updateUserSchema),
  userController.updateUser
);
router.patch(
  '/:id/role',
  validateObjectId('id'),
  validate(assignRoleSchema),
  userController.assignRole
);
router.patch(
  '/:id/status',
  validateObjectId('id'),
  validate(setUserStatusSchema),
  userController.setUserStatus
);

export default router;
