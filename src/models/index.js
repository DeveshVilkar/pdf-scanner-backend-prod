const { Sequelize, DataTypes } = require("sequelize");

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    dialect: "mysql",
    logging: false,
  }
);

const Consignee = require("../models/Consignee.model")(sequelize, DataTypes);
const Agent     = require("./Agent.model")(sequelize, DataTypes);
const User      = require("./User.model")(sequelize, DataTypes);
const Product   = require("./Product.model")(sequelize, DataTypes);
const HsnCode   = require("../models/HsnCode.model")(sequelize, DataTypes);

const models = { Consignee, Agent, User, Product, HsnCode };

Object.values(models).forEach((model) => {
  if (model.associate) {
    model.associate(models);
  }
});

module.exports = {
  sequelize,
  ...models,
};