import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimitMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  loginSchema,
  registerUserSchema,
  setupSuperAdminSchema,
} from '../validators/authValidators.js';

const router = Router();

// One-time bootstrap route locked automatically once any SUPER_ADMIN exists
router.post(
  '/setup',
  authLimiter,
  validate(setupSuperAdminSchema),
  authController.setupSuperAdmin
);

router.post('/login', authLimiter, validate(loginSchema), authController.login);

// Admin-controlled registration only
router.post(
  '/register',
  authLimiter,
  authenticate,
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN),
  validate(registerUserSchema),
  authController.register
);

router.get('/me', authenticate, authController.me);
router.post('/logout', authenticate, authController.logout);

export default router;
