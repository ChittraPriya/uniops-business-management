import { Router } from 'express';
import * as shipmentController from '../controllers/shipmentController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { requireTenantScope } from '../middleware/tenantMiddleware.js';
import { validate, validateObjectId } from '../middleware/validateMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  createShipmentSchema,
  updateDeliveryPartnerSchema,
  updateShipmentStatusSchema,
} from '../validators/shipmentValidators.js';

const router = Router();

router.use(authenticate, requireTenantScope);

router.get(
  '/',
  authorize(
    ROLES.SUPER_ADMIN,
    ROLES.BUSINESS_ADMIN,
    ROLES.LOGISTICS_MANAGER,
    ROLES.SALES_EXECUTIVE,
    ROLES.INVENTORY_MANAGER
  ),
  shipmentController.listShipments
);

router.get(
  '/:id',
  authorize(
    ROLES.SUPER_ADMIN,
    ROLES.BUSINESS_ADMIN,
    ROLES.LOGISTICS_MANAGER,
    ROLES.SALES_EXECUTIVE,
    ROLES.INVENTORY_MANAGER
  ),
  validateObjectId('id'),
  shipmentController.getShipmentById
);

router.post(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.LOGISTICS_MANAGER),
  validate(createShipmentSchema),
  shipmentController.createShipment
);

router.patch(
  '/:id/status',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.LOGISTICS_MANAGER),
  validateObjectId('id'),
  validate(updateShipmentStatusSchema),
  shipmentController.updateShipmentStatus
);

router.patch(
  '/:id/partner',
  authorize(ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.LOGISTICS_MANAGER),
  validateObjectId('id'),
  validate(updateDeliveryPartnerSchema),
  shipmentController.updateDeliveryPartner
);

export default router;
