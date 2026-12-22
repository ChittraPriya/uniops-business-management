import mongoose from 'mongoose';
import {
  AuditLog,
  Customer,
  Order,
  Product,
  Shipment,
} from '../models/index.js';
import { ORDER_STATUSES, SHIPMENT_STATUSES } from '../utils/constants.js';

const ACTIVE_SALE_STATUSES = [
  ORDER_STATUSES.CONFIRMED,
  ORDER_STATUSES.PROCESSING,
  ORDER_STATUSES.PACKED,
  ORDER_STATUSES.SHIPPED,
  ORDER_STATUSES.DELIVERED,
];

const PENDING_SHIPMENT_STATUSES = [
  SHIPMENT_STATUSES.PENDING,
  SHIPMENT_STATUSES.PACKED,
  SHIPMENT_STATUSES.DISPATCHED,
  SHIPMENT_STATUSES.IN_TRANSIT,
  SHIPMENT_STATUSES.OUT_FOR_DELIVERY,
];

export async function getDashboardMetrics(organizationId) {
  const orgObjectId =
    organizationId instanceof mongoose.Types.ObjectId
      ? organizationId
      : new mongoose.Types.ObjectId(organizationId);

  const days = 14;
  const startDate = new Date();
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

  const [
    salesAgg,
    statusBreakdownAgg,
    totalCustomers,
    totalProducts,
    lowStockCount,
    lowStockProducts,
    pendingShipments,
    recentOrders,
    recentActivities,
    dailySalesAgg,
  ] = await Promise.all([
    Order.aggregate([
      {
        $match: {
          organizationId: orgObjectId,
          status: { $in: ACTIVE_SALE_STATUSES },
        },
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: '$grandTotal' },
          confirmedOrders: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      { $match: { organizationId: orgObjectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Customer.countDocuments({ organizationId: orgObjectId, isArchived: false }),
    Product.countDocuments({ organizationId: orgObjectId, isActive: true }),
    Product.countDocuments({
      organizationId: orgObjectId,
      isActive: true,
      $expr: { $lte: ['$stockQuantity', '$minStockLevel'] },
    }),
    Product.find({
      organizationId: orgObjectId,
      isActive: true,
      $expr: { $lte: ['$stockQuantity', '$minStockLevel'] },
    })
      .select('sku name category stockQuantity minStockLevel unit')
      .sort({ stockQuantity: 1 })
      .limit(10),
    Shipment.countDocuments({
      organizationId: orgObjectId,
      status: { $in: PENDING_SHIPMENT_STATUSES },
    }),
    Order.find({ organizationId: orgObjectId })
      .populate('customerId', 'businessName customerCode')
      .select('orderNumber status grandTotal createdAt expectedDeliveryDate')
      .sort({ createdAt: -1 })
      .limit(8),
    AuditLog.find({ organizationId: orgObjectId })
      .populate('userId', 'name role')
      .select('action entity entityId details timestamp userId')
      .sort({ timestamp: -1 })
      .limit(10),
    Order.aggregate([
      {
        $match: {
          organizationId: orgObjectId,
          status: { $in: ACTIVE_SALE_STATUSES },
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          sales: { $sum: '$grandTotal' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const statusBreakdown = {};
  let totalOrders = 0;
  for (const row of statusBreakdownAgg) {
    statusBreakdown[row._id] = row.count;
    totalOrders += row.count;
  }

  const dailyMap = new Map(dailySalesAgg.map((entry) => [entry._id, entry]));
  const salesChartData = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(startDate);
    d.setUTCDate(startDate.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    const point = dailyMap.get(key);
    salesChartData.push({
      date: key,
      sales: point ? Math.round((point.sales + Number.EPSILON) * 100) / 100 : 0,
      orders: point ? point.orders : 0,
    });
  }

  const totalSalesRaw = salesAgg[0]?.totalSales || 0;

  return {
    totalSales: Math.round((totalSalesRaw + Number.EPSILON) * 100) / 100,
    totalOrders,
    statusBreakdown,
    totalCustomers,
    totalProducts,
    lowStockCount,
    lowStockProducts,
    pendingShipments,
    recentOrders,
    recentActivities,
    salesChartData,
  };
}
