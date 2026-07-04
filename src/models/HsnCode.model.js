module.exports = (sequelize, DataTypes) => {
  const HsnCode = sequelize.define(
    "HsnCode",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      hsn_code: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      description: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      is_deleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      tableName: "hsn_codes",
      timestamps: true,
      underscored: true,
    }
  );

  return HsnCode;
};