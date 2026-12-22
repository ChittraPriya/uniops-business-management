import * as authService from '../services/authService.js';
import { createUserAccount } from '../services/userService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const setupSuperAdmin = asyncHandler(async (req, res) => {
  const result = await authService.setupInitialSuperAdmin(req.body, req.ip);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Initial SUPER_ADMIN account created successfully.',
    data: result,
  });
});

export const register = asyncHandler(async (req, res) => {
  const user = await createUserAccount(req.body, req.user, req.ip);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'User account created successfully.',
    data: user,
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginWithPassword(req.body, req.ip);
  return sendSuccess(res, {
    message: 'Login successful.',
    data: result,
  });
});

export const me = asyncHandler(async (req, res) => {
  const profile = await authService.getCurrentUserProfile(req.user._id);
  return sendSuccess(res, {
    message: 'Current user fetched.',
    data: profile,
  });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.recordLogout(req.user, req.ip);
  return sendSuccess(res, {
    message:
      'Logout recorded. Because authentication uses stateless JWTs, discard the Bearer token on the client.',
    data: { strategy: 'stateless-jwt-client-discard' },
  });
});
