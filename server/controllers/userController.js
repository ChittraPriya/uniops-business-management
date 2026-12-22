import * as userService from '../services/userService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUserAccount(req.body, req.user, req.ip);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Employee account created successfully.',
    data: user,
  });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { items, meta } = await userService.listUsers(req.query, req.user);
  return sendSuccess(res, {
    message: 'Users fetched.',
    data: items,
    meta,
  });
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body, req.user, req.ip);
  return sendSuccess(res, {
    message: 'User updated successfully.',
    data: user,
  });
});

export const assignRole = asyncHandler(async (req, res) => {
  const user = await userService.assignUserRole(
    req.params.id,
    req.body.role,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: 'User role updated successfully.',
    data: user,
  });
});

export const setUserStatus = asyncHandler(async (req, res) => {
  const user = await userService.setUserStatus(
    req.params.id,
    req.body.isActive,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
    data: user,
  });
});
