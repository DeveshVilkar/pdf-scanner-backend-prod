const { Consignee, Agent, User, Product, HsnCode } = require("../models");

// ─── Consignee ───────────────────────────────────────────
const getAllConsignees = async () => {
  return await Consignee.findAll({ where: { is_deleted: false } });
};

const getConsigneeById = async (id) => {
  return await Consignee.findOne({ where: { id, is_deleted: false } });
};

const createConsignee = async (data) => {
  return await Consignee.create(data);
};

const updateConsignee = async (id, data) => {
  const consignee = await Consignee.findOne({ where: { id, is_deleted: false } });
  if (!consignee) return null;
  return await consignee.update(data);
};

const deleteConsignee = async (id) => {
  const consignee = await Consignee.findOne({ where: { id, is_deleted: false } });
  if (!consignee) return null;
  return await consignee.update({ is_deleted: true });
};

// ─── Agent ───────────────────────────────────────────────
const getAllAgents = async () => {
  return await Agent.findAll({ where: { is_deleted: false } });
};

const getAgentById = async (id) => {
  return await Agent.findOne({ where: { id, is_deleted: false } });
};

const createAgent = async (data) => {
  return await Agent.create(data);
};

const updateAgent = async (id, data) => {
  const agent = await Agent.findOne({ where: { id, is_deleted: false } });
  if (!agent) return null;
  return await agent.update(data);
};

const deleteAgent = async (id) => {
  const agent = await Agent.findOne({ where: { id, is_deleted: false } });
  if (!agent) return null;
  return await agent.update({ is_deleted: true });
};

// ─── User ────────────────────────────────────────────────
const getAllUsers = async () => {
  return await User.findAll({ where: { is_deleted: false } });
};

const getUserById = async (id) => {
  return await User.findOne({ where: { id, is_deleted: false } });
};

const createUser = async (data) => {
  return await User.create(data);
};

const updateUser = async (id, data) => {
  const user = await User.findOne({ where: { id, is_deleted: false } });
  if (!user) return null;
  return await user.update(data);
};

const deleteUser = async (id) => {
  const user = await User.findOne({ where: { id, is_deleted: false } });
  if (!user) return null;
  return await user.update({ is_deleted: true });
};

// ─── Product ─────────────────────────────────────────────
const getAllProducts = async () => {
  return await Product.findAll({ where: { is_deleted: false } });
};

const getProductById = async (id) => {
  return await Product.findOne({ where: { id, is_deleted: false } });
};

const createProduct = async (data) => {
  return await Product.create(data);
};

const updateProduct = async (id, data) => {
  const product = await Product.findOne({ where: { id, is_deleted: false } });
  if (!product) return null;
  return await product.update(data);
};

const deleteProduct = async (id) => {
  const product = await Product.findOne({ where: { id, is_deleted: false } });
  if (!product) return null;
  return await product.update({ is_deleted: true });
};

// ─── HSN Code ────────────────────────────────────────────
const getAllHsnCodes = async () => {
  return await HsnCode.findAll({ where: { is_deleted: false } });
};

const getHsnCodeById = async (id) => {
  return await HsnCode.findOne({ where: { id, is_deleted: false } });
};

const createHsnCode = async (data) => {
  return await HsnCode.create(data);
};

const updateHsnCode = async (id, data) => {
  const hsnCode = await HsnCode.findOne({ where: { id, is_deleted: false } });
  if (!hsnCode) return null;
  return await hsnCode.update(data);
};

const deleteHsnCode = async (id) => {
  const hsnCode = await HsnCode.findOne({ where: { id, is_deleted: false } });
  if (!hsnCode) return null;
  return await hsnCode.update({ is_deleted: true });
};

module.exports = {
  // Consignee
  getAllConsignees, getConsigneeById, createConsignee, updateConsignee, deleteConsignee,
  // Agent
  getAllAgents, getAgentById, createAgent, updateAgent, deleteAgent,
  // User
  getAllUsers, getUserById, createUser, updateUser, deleteUser,
  // Product
  getAllProducts, getProductById, createProduct, updateProduct, deleteProduct,
  // HSN Code
  getAllHsnCodes, getHsnCodeById, createHsnCode, updateHsnCode, deleteHsnCode,
};