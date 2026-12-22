import { Router } from 'express';
import * as inventoryController from '../controllers/inventoryController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { requireTenantScope } from '../middleware/tenantMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  stockAdjustSchema,
  stockInSchema,
  stockOutSchema,
} from '../validators/inventoryValidators.js';

const router = Router();

router.use(authenticate, requireTenantScope);

router.get(
  '/summary',
  authorize(
    ROLES.SUPER_ADMIN,
    ROLES.BUSINESS_ADMIN,
    ROLES.INVENTORY_MANAGER,
    ROLES.SALES_EXECUTIVE
  ),
  inventoryController.getSummary
);

router.get(
  '/low-stock',
  authorize(
    ROLES.SUPER_ADMIN,
    ROLES.BUSINESS_ADMIN,
    ROLES.INVENTORY_MANAGER,
    ROLES.SALES_EXECUTIVE
  ),
  inventoryController.listLowStock
);

router.get(
  '/transactions',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER),
  inventoryController.listTransactions
);

router.post(
  '/stock-in',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER),
  validate(stockInSchema),
  inventoryController.stockIn
);

router.post(
  '/stock-out',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER),
  validate(stockOutSchema),
  inventoryController.stockOut
);

router.post(
  '/adjust',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER),
  validate(stockAdjustSchema),
  inventoryController.adjustStock
);

export default router;
