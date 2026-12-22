import { Product, Supplier } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginationMeta, escapeRegex, parsePagination } from '../utils/pagination.js';
import { recordAuditLog } from './auditService.js';

async function verifySupplier(supplierId, organizationId) {
  if (!supplierId) return;
  const supplier = await Supplier.findOne({ _id: supplierId, organizationId }).select('_id');
  if (!supplier) {
    throw new AppError(
      'Referenced supplier not found in this organization.',
      400,
      'INVALID_REFERENCE'
    );
  }
}

export async function createProduct(payload, organizationId, actor, ipAddress) {
  if (payload.supplierId) {
    await verifySupplier(payload.supplierId, organizationId);
  }

  const sku = payload.sku.toUpperCase();
  const exists = await Product.exists({ organizationId, sku });
  if (exists) {
    throw new AppError(
      `SKU "${sku}" already exists in this organization.`,
      409,
      'DUPLICATE_SKU'
    );
  }

  const product = await Product.create({
    ...payload,
    organizationId,
    sku,
  });

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'PRODUCT_CREATED',
    entity: 'PRODUCT',
    entityId: product._id,
    details: { sku: product.sku, name: product.name, category: product.category },
    ipAddress,
  });

  return product;
}

export async function listProducts(query, organizationId) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { organizationId };

  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true';
  }
  if (query.category) {
    filter.category = new RegExp(`^${escapeRegex(query.category.trim())}$`, 'i');
  }
  if (query.supplierId) {
    filter.supplierId = query.supplierId;
  }
  if (query.lowStock === 'true') {
    filter.$expr = { $lte: ['$stockQuantity', '$minStockLevel'] };
  }
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { sku: regex },
      { name: regex },
      { brand: regex },
      { category: regex },
      { hsnCode: regex },
    ];
  }

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate('supplierId', 'companyName supplierCode')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getProductById(productId, organizationId) {
  const product = await Product.findOne({ _id: productId, organizationId }).populate(
    'supplierId',
    'companyName supplierCode contactPerson phone'
  );
  if (!product) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  return product;
}

export async function updateProduct(productId, payload, organizationId, actor, ipAddress) {
  if (payload.supplierId) {
    await verifySupplier(payload.supplierId, organizationId);
  }

  // Never allow direct stockQuantity mutation through catalog updates
  const safeUpdate = { ...payload };
  delete safeUpdate.stockQuantity;
  delete safeUpdate.organizationId;

  const product = await Product.findOneAndUpdate(
    { _id: productId, organizationId },
    safeUpdate,
    { new: true, runValidators: true }
  );
  if (!product) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'PRODUCT_UPDATED',
    entity: 'PRODUCT',
    entityId: product._id,
    details: { updatedFields: Object.keys(safeUpdate) },
    ipAddress,
  });

  return product;
}
