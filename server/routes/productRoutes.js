import { Router } from 'express';
import * as productController from '../controllers/productController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { requireTenantScope } from '../middleware/tenantMiddleware.js';
import { validate, validateObjectId } from '../middleware/validateMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  createProductSchema,
  updateProductSchema,
} from '../validators/productValidators.js';

const router = Router();

router.use(authenticate, requireTenantScope);

router.get(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE, ROLES.INVENTORY_MANAGER, ROLES.LOGISTICS_MANAGER),
  productController.listProducts
);
router.get(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE, ROLES.INVENTORY_MANAGER, ROLES.LOGISTICS_MANAGER),
  validateObjectId('id'),
  productController.getProductById
);

router.post(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN),
  validate(createProductSchema),
  productController.createProduct
);

router.patch(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN),
  validateObjectId('id'),
  validate(updateProductSchema),
  productController.updateProduct
);

export default router;
