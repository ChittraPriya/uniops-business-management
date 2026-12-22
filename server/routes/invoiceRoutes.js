import { Router } from 'express';
import * as invoiceController from '../controllers/invoiceController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { requireTenantScope } from '../middleware/tenantMiddleware.js';
import { validate, validateObjectId } from '../middleware/validateMiddleware.js';
import { ROLES } from '../utils/constants.js';
import { recordPaymentSchema } from '../validators/invoiceValidators.js';

const router = Router();

router.use(authenticate, requireTenantScope);

router.get(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE),
  invoiceController.listInvoices
);

router.get(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE),
  validateObjectId('id'),
  invoiceController.getInvoiceById
);

router.get(
  '/:id/print',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE),
  validateObjectId('id'),
  invoiceController.getPrintableInvoice
);

router.patch(
  '/:id/payment',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN),
  validateObjectId('id'),
  validate(recordPaymentSchema),
  invoiceController.recordPayment
);

export default router;
