import { Router } from 'express';
import auditLogRoutes from './auditLogRoutes.js';
import authRoutes from './authRoutes.js';
import customerRoutes from './customerRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import healthRoutes from './healthRoutes.js';
import inventoryRoutes from './inventoryRoutes.js';
import invoiceRoutes from './invoiceRoutes.js';
import orderRoutes from './orderRoutes.js';
import organizationRoutes from './organizationRoutes.js';
import productRoutes from './productRoutes.js';
import shipmentRoutes from './shipmentRoutes.js';
import supplierRoutes from './supplierRoutes.js';
import userRoutes from './userRoutes.js';

const apiRouter = Router();

apiRouter.use('/health', healthRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/organizations', organizationRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/customers', customerRoutes);
apiRouter.use('/products', productRoutes);
apiRouter.use('/suppliers', supplierRoutes);
apiRouter.use('/inventory', inventoryRoutes);
apiRouter.use('/orders', orderRoutes);
apiRouter.use('/invoices', invoiceRoutes);
apiRouter.use('/shipments', shipmentRoutes);
apiRouter.use('/dashboard', dashboardRoutes);
apiRouter.use('/audit-logs', auditLogRoutes);

export default apiRouter;
