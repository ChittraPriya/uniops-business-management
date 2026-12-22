import { Router } from 'express';
import * as organizationController from '../controllers/organizationController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validate, validateObjectId } from '../middleware/validateMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  createOrganizationSchema,
  setOrganizationStatusSchema,
  updateOrganizationSchema,
} from '../validators/organizationValidators.js';

const router = Router();

router.use(authenticate);

// Authenticated tenant users can view their own organization details
router.get('/current', organizationController.getCurrentOrganization);

// Platform-level organization management (SUPER_ADMIN only)
router.get('/', authorize(ROLES.SUPER_ADMIN), organizationController.listOrganizations);
router.post(
  '/',
  authorize(ROLES.SUPER_ADMIN),
  validate(createOrganizationSchema),
  organizationController.createOrganization
);
router.get(
  '/:id',
  authorize(ROLES.SUPER_ADMIN),
  validateObjectId('id'),
  organizationController.getOrganizationById
);
router.patch(
  '/:id',
  authorize(ROLES.SUPER_ADMIN),
  validateObjectId('id'),
  validate(updateOrganizationSchema),
  organizationController.updateOrganization
);
router.patch(
  '/:id/status',
  authorize(ROLES.SUPER_ADMIN),
  validateObjectId('id'),
  validate(setOrganizationStatusSchema),
  organizationController.setOrganizationStatus
);

export default router;
