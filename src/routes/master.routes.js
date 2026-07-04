const express = require("express");
const router = express.Router();

const masterController = require("../controllers/master.controller");
const userController = require("../controllers/user.controller");


// ─── Consignee ───────────────────────────────────────────
router.get("/consignee",        masterController.getAllConsignees);
router.get("/consignee/:id",    masterController.getConsigneeById);
router.post("/consignee",       masterController.createConsignee);
router.put("/consignee/:id",    masterController.updateConsignee);
router.delete("/consignee/:id", masterController.deleteConsignee);

// ─── Agent ───────────────────────────────────────────────
router.get("/agent",        masterController.getAllAgents);
router.get("/agent/:id",    masterController.getAgentById);
router.post("/agent",       masterController.createAgent);
router.put("/agent/:id",    masterController.updateAgent);
router.delete("/agent/:id", masterController.deleteAgent);

// ─── User ────────────────────────────────────────────────
router.get("/user",        userController.listUsers);
router.post("/user",       userController.createUser);
router.put("/user/:id",    userController.updateUser);
router.delete("/user/:id", userController.deleteUser);
router.get("/user/cognito/:cognitoSub",userController.getUserByCognitoSub);

// ─── Product ─────────────────────────────────────────────
router.get("/product",        masterController.getAllProducts);
router.get("/product/:id",    masterController.getProductById);
router.post("/product",       masterController.createProduct);
router.put("/product/:id",    masterController.updateProduct);
router.delete("/product/:id", masterController.deleteProduct);

// ─── HSN Code ────────────────────────────────────────────
router.get("/hsn-code",        masterController.getAllHsnCodes);
router.get("/hsn-code/:id",    masterController.getHsnCodeById);
router.post("/hsn-code",       masterController.createHsnCode);
router.put("/hsn-code/:id",    masterController.updateHsnCode);
router.delete("/hsn-code/:id", masterController.deleteHsnCode);

module.exports = router;