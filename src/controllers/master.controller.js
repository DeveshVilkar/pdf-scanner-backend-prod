const masterService = require("../services/master.service");

// ─── Consignee ───────────────────────────────────────────
const getAllConsignees = async (req, res) => {
  try {
    const data = await masterService.getAllConsignees();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getConsigneeById = async (req, res) => {
  try {
    const data = await masterService.getConsigneeById(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: "Consignee not found" });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const createConsignee = async (req, res) => {
  try {
    const data = await masterService.createConsignee(req.body);
    return res.status(201).json({ success: true, message: "Consignee created successfully", data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateConsignee = async (req, res) => {
  try {
    const data = await masterService.updateConsignee(req.params.id, req.body);
    if (!data) return res.status(404).json({ success: false, message: "Consignee not found" });
    return res.status(200).json({ success: true, message: "Consignee updated successfully", data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteConsignee = async (req, res) => {
  try {
    const data = await masterService.deleteConsignee(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: "Consignee not found" });
    return res.status(200).json({ success: true, message: "Consignee deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Agent ───────────────────────────────────────────────
const getAllAgents = async (req, res) => {
  try {
    const data = await masterService.getAllAgents();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getAgentById = async (req, res) => {
  try {
    const data = await masterService.getAgentById(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: "Agent not found" });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const createAgent = async (req, res) => {
  try {
    const data = await masterService.createAgent(req.body);
    return res.status(201).json({ success: true, message: "Agent created successfully", data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateAgent = async (req, res) => {
  try {
    const data = await masterService.updateAgent(req.params.id, req.body);
    if (!data) return res.status(404).json({ success: false, message: "Agent not found" });
    return res.status(200).json({ success: true, message: "Agent updated successfully", data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteAgent = async (req, res) => {
  try {
    const data = await masterService.deleteAgent(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: "Agent not found" });
    return res.status(200).json({ success: true, message: "Agent deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Product ─────────────────────────────────────────────
const getAllProducts = async (req, res) => {
  try {
    const data = await masterService.getAllProducts();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getProductById = async (req, res) => {
  try {
    const data = await masterService.getProductById(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: "Product not found" });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const createProduct = async (req, res) => {
  try {
    const data = await masterService.createProduct(req.body);
    return res.status(201).json({ success: true, message: "Product created successfully", data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateProduct = async (req, res) => {
  try {
    const data = await masterService.updateProduct(req.params.id, req.body);
    if (!data) return res.status(404).json({ success: false, message: "Product not found" });
    return res.status(200).json({ success: true, message: "Product updated successfully", data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const data = await masterService.deleteProduct(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: "Product not found" });
    return res.status(200).json({ success: true, message: "Product deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── HSN Code ────────────────────────────────────────────
const getAllHsnCodes = async (req, res) => {
  try {
    const data = await masterService.getAllHsnCodes();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getHsnCodeById = async (req, res) => {
  try {
    const data = await masterService.getHsnCodeById(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: "HSN Code not found" });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const createHsnCode = async (req, res) => {
  try {
    const data = await masterService.createHsnCode(req.body);
    return res.status(201).json({ success: true, message: "HSN Code created successfully", data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateHsnCode = async (req, res) => {
  try {
    const data = await masterService.updateHsnCode(req.params.id, req.body);
    if (!data) return res.status(404).json({ success: false, message: "HSN Code not found" });
    return res.status(200).json({ success: true, message: "HSN Code updated successfully", data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteHsnCode = async (req, res) => {
  try {
    const data = await masterService.deleteHsnCode(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: "HSN Code not found" });
    return res.status(200).json({ success: true, message: "HSN Code deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  // Consignee
  getAllConsignees, getConsigneeById, createConsignee, updateConsignee, deleteConsignee,
  // Agent
  getAllAgents, getAgentById, createAgent, updateAgent, deleteAgent,
  // Product
  getAllProducts, getProductById, createProduct, updateProduct, deleteProduct,
  // HSN Code
  getAllHsnCodes, getHsnCodeById, createHsnCode, updateHsnCode, deleteHsnCode,
};