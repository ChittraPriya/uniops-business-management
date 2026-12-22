import { Router } from 'express';
import * as auditLogController from '../controllers/auditLogController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN),
  auditLogController.listAuditLogs
);

export default router;
