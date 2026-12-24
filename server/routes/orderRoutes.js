import { Router } from 'express';
import * as orderController from '../controllers/orderController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { requireTenantScope } from '../middleware/tenantMiddleware.js';
import { validate, validateObjectId } from '../middleware/validateMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  createOrderSchema,
  updateOrderStatusSchema,
} from '../validators/orderValidators.js';

const router = Router();

router.use(authenticate, requireTenantScope);

router.get(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE, ROLES.INVENTORY_MANAGER, ROLES.LOGISTICS_MANAGER),
  orderController.listOrders
);
router.get(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE, ROLES.INVENTORY_MANAGER, ROLES.LOGISTICS_MANAGER),
  validateObjectId('id'),
  orderController.getOrderById
);

router.post(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE),
  validate(createOrderSchema),
  orderController.createOrder
);

router.post(
  '/:id/confirm',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN),
  validateObjectId('id'),
  orderController.confirmOrder
);

router.patch(
  '/:id/status',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER),
  validateObjectId('id'),
  validate(updateOrderStatusSchema),
  orderController.updateOrderStatus
);

export default router;
