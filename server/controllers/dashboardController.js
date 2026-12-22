import * as dashboardService from '../services/dashboardService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const metrics = await dashboardService.getDashboardMetrics(req.tenantOrgId);
  return sendSuccess(res, {
    message: 'Dashboard metrics fetched.',
    data: metrics,
  });
});
