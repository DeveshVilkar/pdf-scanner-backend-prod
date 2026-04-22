require('dotenv').config();
const mysql  = require('mysql2/promise');
const logger = require('../utils/logger');

const run = async () => {
  const conn = await mysql.createConnection({
    host:     process.env.DB_HOST,
    port:     process.env.DB_PORT,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });

  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``);
  await conn.query(`USE \`${process.env.DB_NAME}\``);
  logger.info(`Database "${process.env.DB_NAME}" ready`);

  // ── Table 1: shipping_bills ───────────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS shipping_bills (
      id                   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      upload_id            CHAR(36) NOT NULL UNIQUE DEFAULT (UUID()),
      file_name            VARCHAR(255) NOT NULL DEFAULT 'unknown.pdf',

      INV_NO               VARCHAR(100),
      INV_DATE             DATE,
      SHIPPING_BILL_NO     VARCHAR(100),
      SB_DATE              DATE,

      NO_OF_CARTONS        INT UNSIGNED,
      NT_WT                DECIMAL(12,3),
      GR_WT                DECIMAL(12,3),

      PORT_OF_LOADING      VARCHAR(200),
      PORT_OF_DISCHARGE    VARCHAR(200),
      COUNTRY_OF_DISCHARGE VARCHAR(200),
      CONTAINER_NO         VARCHAR(100),
      LEO_NO               VARCHAR(100),
      LEO_DATE             DATE,

      Total_FREIGHT_USD    DECIMAL(14,2),
      Total_FREIGHT_RS     DECIMAL(16,2),
      EXCHANGE_RATE        DECIMAL(10,4), -- keep 4 for precision
      Total_INV_AMT_USD    DECIMAL(14,2),
      Total_FOB_VALUE_USD  DECIMAL(14,2),
      Total_DRAWBACK_AMT   DECIMAL(14,2),
      Total_RODTEP_AMT     DECIMAL(14,2),

      saved_at             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      INDEX idx_upload_id (upload_id),
      INDEX idx_sb_no     (SHIPPING_BILL_NO),
      INDEX idx_inv_no    (INV_NO),
      INDEX idx_saved     (saved_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  logger.info('Table "shipping_bills" ready ✅');

  // ── Table 2: shipping_bill_items ──────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS shipping_bill_items (
      id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

      item_id        CHAR(36) NOT NULL UNIQUE DEFAULT (UUID()), -- ✅ item UUID
      bill_id        INT UNSIGNED NOT NULL,                     -- ✅ fast joins
      upload_id      CHAR(36) NOT NULL,                         -- ✅ API relation

      ITEM_SNO       TINYINT UNSIGNED,
      HSN_CODE       VARCHAR(20),
      DESCRIPTION    TEXT,
      
      FOB_VALUE_USD  DECIMAL(14,2),
      FOB_VALUE_RS   DECIMAL(16,2),

      DRAWBACK_AMT   DECIMAL(14,2),
      RODTEP_AMT     DECIMAL(14,2),

      saved_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      CONSTRAINT fk_bill
        FOREIGN KEY (bill_id)
        REFERENCES shipping_bills(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

      CONSTRAINT fk_upload
        FOREIGN KEY (upload_id)
        REFERENCES shipping_bills(upload_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

      INDEX idx_item_id   (item_id),
      INDEX idx_bill_id   (bill_id),
      INDEX idx_upload_id (upload_id),
      INDEX idx_hsn_code  (HSN_CODE),
      INDEX idx_item_sno  (ITEM_SNO)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  logger.info('Table "shipping_bill_items" ready ✅');

  await conn.end();
  logger.info('Migration complete ✅');
  process.exit(0);
};

run().catch(err => {
  logger.error('Migration failed:', err);
  process.exit(1);
});