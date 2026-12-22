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

router.get('/', productController.listProducts);
router.get('/:id', validateObjectId('id'), productController.getProductById);

router.post(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER),
  validate(createProductSchema),
  productController.createProduct
);

router.patch(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER),
  validateObjectId('id'),
  validate(updateProductSchema),
  productController.updateProduct
);

export default router;
