import { Router } from 'express';
import * as supplierController from '../controllers/supplierController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { requireTenantScope } from '../middleware/tenantMiddleware.js';
import { validate, validateObjectId } from '../middleware/validateMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  createSupplierSchema,
  updateSupplierSchema,
} from '../validators/supplierValidators.js';

const router = Router();

router.use(
  authenticate,
  requireTenantScope,
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER)
);

router.get('/', supplierController.listSuppliers);
router.get('/:id', validateObjectId('id'), supplierController.getSupplierById);
router.post('/', validate(createSupplierSchema), supplierController.createSupplier);
router.patch(
  '/:id',
  validateObjectId('id'),
  validate(updateSupplierSchema),
  supplierController.updateSupplier
);

export default router;
