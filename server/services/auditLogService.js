import { AuditLog } from '../models/index.js';
import { ROLES } from '../utils/constants.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export async function listAuditLogs(query, actor) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (actor.role === ROLES.SUPER_ADMIN) {
    if (query.organizationId) filter.organizationId = query.organizationId;
  } else {
    filter.organizationId = actor.organizationId;
  }

  if (query.action) filter.action = query.action.toUpperCase();
  if (query.entity) filter.entity = query.entity.toUpperCase();
  if (query.entityId) filter.entityId = query.entityId;
  if (query.userId) filter.userId = query.userId;

  if (query.startDate || query.endDate) {
    filter.timestamp = {};
    if (query.startDate) filter.timestamp.$gte = new Date(query.startDate);
    if (query.endDate) filter.timestamp.$lte = new Date(query.endDate);
  }

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('userId', 'name email role')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}
