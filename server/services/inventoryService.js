import { InventoryTransaction, Product, Supplier } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { INVENTORY_TX_TYPES } from '../utils/constants.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { runWithOptionalTransaction } from '../utils/transactionHelper.js';
import { recordAuditLog } from './auditService.js';

/**
 * Reusable atomic stock mutation helper (also used by Order confirmation/cancellation in Phase 6).
 * Enforces non-negative stock at the MongoDB query level using conditional $inc.
 */
export async function applyAtomicStockChange({
  organizationId,
  productId,
  quantityChange,
  type,
  supplierId = null,
  referenceType = 'MANUAL',
  referenceId = null,
  reason = '',
  performedBy,
  session = null,
}) {
  if (!Number.isFinite(quantityChange) || quantityChange === 0) {
    throw new AppError('Stock change must be a non-zero number.', 400, 'INVALID_STOCK_CHANGE');
  }

  const query = { _id: productId, organizationId };
  if (quantityChange < 0) {
    query.stockQuantity = { $gte: Math.abs(quantityChange) };
  }

  const options = { new: true };
  if (session) options.session = session;

  const updatedProduct = await Product.findOneAndUpdate(
    query,
    { $inc: { stockQuantity: quantityChange } },
    options
  );

  if (!updatedProduct) {
    const existing = await Product.findOne({ _id: productId, organizationId })
      .select('stockQuantity sku name')
      .session(session || null);
    if (!existing) {
      throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
    }
    throw new AppError(
      `Insufficient stock for ${existing.sku}. Available: ${existing.stockQuantity}, requested deduction: ${Math.abs(quantityChange)}.`,
      400,
      'INSUFFICIENT_STOCK'
    );
  }

  const newStock = updatedProduct.stockQuantity;
  const previousStock = newStock - quantityChange;

  const txPayload = {
    organizationId,
    productId: updatedProduct._id,
    supplierId: supplierId || null,
    type,
    quantityChange,
    previousStock,
    newStock,
    referenceType,
    referenceId,
    reason,
    performedBy,
  };

  let transactionDoc;
  try {
    const created = await InventoryTransaction.create(
      [txPayload],
      session ? { session } : {}
    );
    transactionDoc = created[0];
  } catch (err) {
    // Compensating rollback on standalone MongoDB deployments
    if (!session) {
      await Product.updateOne(
        { _id: productId, organizationId },
        { $inc: { stockQuantity: -quantityChange } }
      );
    }
    throw err;
  }

  return { product: updatedProduct, transaction: transactionDoc };
}

export async function stockIn(payload, organizationId, actor, ipAddress) {
  if (payload.supplierId) {
    const supplier = await Supplier.findOne({
      _id: payload.supplierId,
      organizationId,
    }).select('_id');
    if (!supplier) {
      throw new AppError(
        'Referenced supplier not found in this organization.',
        400,
        'INVALID_REFERENCE'
      );
    }
  }

  const result = await runWithOptionalTransaction(async (session) =>
    applyAtomicStockChange({
      organizationId,
      productId: payload.productId,
      quantityChange: payload.quantity,
      type: INVENTORY_TX_TYPES.STOCK_IN,
      supplierId: payload.supplierId || null,
      referenceType: payload.supplierId ? 'SUPPLIER' : 'MANUAL',
      referenceId: payload.supplierId || null,
      reason: payload.reason,
      performedBy: actor._id,
      session,
    })
  );

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'INVENTORY_STOCK_IN',
    entity: 'INVENTORY_TRANSACTION',
    entityId: result.transaction._id,
    details: {
      sku: result.product.sku,
      quantityChange: payload.quantity,
      previousStock: result.transaction.previousStock,
      newStock: result.transaction.newStock,
    },
    ipAddress,
  });

  return result;
}

export async function stockOut(payload, organizationId, actor, ipAddress) {
  const result = await runWithOptionalTransaction(async (session) =>
    applyAtomicStockChange({
      organizationId,
      productId: payload.productId,
      quantityChange: -payload.quantity,
      type: INVENTORY_TX_TYPES.STOCK_OUT,
      referenceType: 'MANUAL',
      reason: payload.reason,
      performedBy: actor._id,
      session,
    })
  );

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'INVENTORY_STOCK_OUT',
    entity: 'INVENTORY_TRANSACTION',
    entityId: result.transaction._id,
    details: {
      sku: result.product.sku,
      quantityChange: -payload.quantity,
      previousStock: result.transaction.previousStock,
      newStock: result.transaction.newStock,
      reason: payload.reason,
    },
    ipAddress,
  });

  return result;
}

export async function adjustStock(payload, organizationId, actor, ipAddress) {
  const result = await runWithOptionalTransaction(async (session) => {
    const product = await Product.findOne({
      _id: payload.productId,
      organizationId,
    })
      .select('stockQuantity sku')
      .session(session || null);

    if (!product) {
      throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
    }

    const quantityChange =
      payload.newQuantity !== undefined
        ? payload.newQuantity - product.stockQuantity
        : payload.delta;

    if (quantityChange === 0) {
      throw new AppError(
        `Product ${product.sku} is already at stock quantity ${product.stockQuantity}.`,
        400,
        'NO_STOCK_CHANGE'
      );
    }

    return applyAtomicStockChange({
      organizationId,
      productId: payload.productId,
      quantityChange,
      type: INVENTORY_TX_TYPES.ADJUSTMENT,
      referenceType: 'MANUAL',
      reason: payload.reason,
      performedBy: actor._id,
      session,
    });
  });

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'INVENTORY_ADJUSTED',
    entity: 'INVENTORY_TRANSACTION',
    entityId: result.transaction._id,
    details: {
      sku: result.product.sku,
      quantityChange: result.transaction.quantityChange,
      previousStock: result.transaction.previousStock,
      newStock: result.transaction.newStock,
      reason: payload.reason,
    },
    ipAddress,
  });

  return result;
}

export async function listLowStockProducts(query, organizationId) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {
    organizationId,
    isActive: true,
    $expr: { $lte: ['$stockQuantity', '$minStockLevel'] },
  };

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate('supplierId', 'companyName supplierCode phone')
      .sort({ stockQuantity: 1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getInventorySummary(organizationId) {
  const [stats] = await Product.aggregate([
    { $match: { organizationId, isActive: true } },
    {
      $group: {
        _id: null,
        totalSkus: { $sum: 1 },
        totalUnits: { $sum: '$stockQuantity' },
        inventoryCostValue: {
          $sum: { $multiply: ['$stockQuantity', '$purchasePrice'] },
        },
        lowStockCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $gt: ['$stockQuantity', 0] },
                  { $lte: ['$stockQuantity', '$minStockLevel'] },
                ],
              },
              1,
              0,
            ],
          },
        },
        outOfStockCount: {
          $sum: { $cond: [{ $eq: ['$stockQuantity', 0] }, 1, 0] },
        },
      },
    },
  ]);

  return (
    stats || {
      totalSkus: 0,
      totalUnits: 0,
      inventoryCostValue: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
    }
  );
}

export async function listTransactions(query, organizationId) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { organizationId };

  if (query.productId) filter.productId = query.productId;
  if (query.type) filter.type = query.type;
  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) filter.createdAt.$gte = new Date(query.startDate);
    if (query.endDate) filter.createdAt.$lte = new Date(query.endDate);
  }

  const [items, total] = await Promise.all([
    InventoryTransaction.find(filter)
      .populate('productId', 'sku name unit category')
      .populate('supplierId', 'companyName supplierCode')
      .populate('performedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    InventoryTransaction.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}
