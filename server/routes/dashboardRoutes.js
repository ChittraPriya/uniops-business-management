import { Router } from 'express';
import * as dashboardController from '../controllers/dashboardController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { requireTenantScope } from '../middleware/tenantMiddleware.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(authenticate, requireTenantScope);

router.get(
  '/',
  authorize(
    ROLES.SUPER_ADMIN,
    ROLES.BUSINESS_ADMIN,
    ROLES.SALES_EXECUTIVE,
    ROLES.INVENTORY_MANAGER,
    ROLES.LOGISTICS_MANAGER
  ),
  dashboardController.getDashboard
);

export default router;
