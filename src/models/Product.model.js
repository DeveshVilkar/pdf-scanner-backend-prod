module.exports = (sequelize, DataTypes) => {
  const Product = sequelize.define(
    "Product",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      hsn_code_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "hsn_codes",
          key: "id",
        },
      },
      is_deleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      tableName: "products",
      timestamps: true,
      underscored: true,
    }
  );

  Product.associate = (models) => {
    Product.belongsTo(models.HsnCode, {
      foreignKey: "hsn_code_id",
      as: "hsnCode",
    });
  };

  return Product;
};