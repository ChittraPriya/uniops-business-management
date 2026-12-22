import * as auditLogService from '../services/auditLogService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listAuditLogs = asyncHandler(async (req, res) => {
  const { items, meta } = await auditLogService.listAuditLogs(
    req.query,
    req.user
  );
  return sendSuccess(res, {
    message: 'Audit logs fetched.',
    data: items,
    meta,
  });
});
