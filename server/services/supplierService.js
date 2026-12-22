import { Supplier } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateDocCode } from '../utils/codeGenerator.js';
import { buildPaginationMeta, escapeRegex, parsePagination } from '../utils/pagination.js';
import { recordAuditLog } from './auditService.js';

export async function createSupplier(payload, organizationId, actor, ipAddress) {
  const supplierCode = payload.supplierCode || generateDocCode('SUP');
  const exists = await Supplier.exists({ organizationId, supplierCode });
  if (exists) {
    throw new AppError(
      `Supplier code "${supplierCode}" already exists in this organization.`,
      409,
      'DUPLICATE_SUPPLIER_CODE'
    );
  }

  const supplier = await Supplier.create({
    ...payload,
    organizationId,
    supplierCode,
  });

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'SUPPLIER_CREATED',
    entity: 'SUPPLIER',
    entityId: supplier._id,
    details: { supplierCode: supplier.supplierCode, companyName: supplier.companyName },
    ipAddress,
  });

  return supplier;
}

export async function listSuppliers(query, organizationId) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { organizationId };

  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true';
  }
  if (query.category) {
    filter.suppliedCategories = new RegExp(`^${escapeRegex(query.category.trim())}$`, 'i');
  }
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { companyName: regex },
      { supplierCode: regex },
      { contactPerson: regex },
      { email: regex },
      { phone: regex },
    ];
  }

  const [items, total] = await Promise.all([
    Supplier.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Supplier.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getSupplierById(supplierId, organizationId) {
  const supplier = await Supplier.findOne({ _id: supplierId, organizationId });
  if (!supplier) {
    throw new AppError('Supplier not found.', 404, 'SUPPLIER_NOT_FOUND');
  }
  return supplier;
}

export async function updateSupplier(supplierId, payload, organizationId, actor, ipAddress) {
  const supplier = await Supplier.findOneAndUpdate(
    { _id: supplierId, organizationId },
    payload,
    { new: true, runValidators: true }
  );
  if (!supplier) {
    throw new AppError('Supplier not found.', 404, 'SUPPLIER_NOT_FOUND');
  }

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'SUPPLIER_UPDATED',
    entity: 'SUPPLIER',
    entityId: supplier._id,
    details: { updatedFields: Object.keys(payload) },
    ipAddress,
  });

  return supplier;
}
