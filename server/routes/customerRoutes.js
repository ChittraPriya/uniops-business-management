import { Router } from 'express';
import * as customerController from '../controllers/customerController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { requireTenantScope } from '../middleware/tenantMiddleware.js';
import { validate, validateObjectId } from '../middleware/validateMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  createCustomerSchema,
  updateCustomerSchema,
} from '../validators/customerValidators.js';

const router = Router();

router.use(authenticate, requireTenantScope);

router.get(
  '/',
  authorize(
    ROLES.SUPER_ADMIN,
    ROLES.BUSINESS_ADMIN,
    ROLES.SALES_EXECUTIVE,
    ROLES.LOGISTICS_MANAGER
  ),
  customerController.listCustomers
);

router.get(
  '/:id',
  authorize(
    ROLES.SUPER_ADMIN,
    ROLES.BUSINESS_ADMIN,
    ROLES.SALES_EXECUTIVE,
    ROLES.LOGISTICS_MANAGER
  ),
  validateObjectId('id'),
  customerController.getCustomerById
);

router.post(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE),
  validate(createCustomerSchema),
  customerController.createCustomer
);

router.patch(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE),
  validateObjectId('id'),
  validate(updateCustomerSchema),
  customerController.updateCustomer
);

router.delete(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN),
  validateObjectId('id'),
  customerController.deleteCustomer
);

export default router;
