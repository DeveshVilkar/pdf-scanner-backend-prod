const userService = require("../services/user.service");
const { sendSuccess, sendError } = require("../utils/response");

const createUser = async (req, res, next) => {
  try {
    const { name, email, role, status } = req.body;

    if (!name?.trim()) return sendError(res, "Name is required", 400);
    if (!email?.trim()) return sendError(res, "Email is required", 400);

    const data = await userService.createUser({
      name,
      email,
      role,
      status,
    });

    return sendSuccess(
      res,
      data,
      `User created successfully. Credentials sent to ${email}`
    );
  } catch (err) {
    next(err);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    const updated = await userService.updateUser(id, req.body);

    return sendSuccess(res, updated, "User updated successfully");
  } catch (err) {
    next(err);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    await userService.deleteUser(id);

    return sendSuccess(res, null, "User deleted successfully");
  } catch (err) {
    next(err);
  }
};

const listUsers = async (req, res, next) => {
  try {
    const users = await userService.listUsers();

    return sendSuccess(res, users, "Users fetched successfully");
  } catch (err) {
    next(err);
  }
};

const getUserByCognitoSub = async (req, res, next) => {
  try {
    const { cognitoSub } = req.params;

    const user = await userService.getUserByCognitoSub(cognitoSub);

    return sendSuccess(res, user, "User fetched successfully");
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createUser,
  updateUser,
  deleteUser,
  listUsers,
  getUserByCognitoSub
};