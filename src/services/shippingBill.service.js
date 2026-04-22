const { getPool } = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

// ── Bill header columns ──────────────────────────────────────
const BILL_FIELDS = [
  'INV_NO', 'INV_DATE', 'SHIPPING_BILL_NO', 'SB_DATE',
  'NO_OF_CARTONS', 'NT_WT', 'GR_WT',
  'PORT_OF_LOADING', 'PORT_OF_DISCHARGE', 'COUNTRY_OF_DISCHARGE',
  'CONTAINER_NO', 'LEO_NO', 'LEO_DATE',
  'EXCHANGE_RATE',
  'Total_FREIGHT_USD', 'Total_FREIGHT_RS',
  'Total_INV_AMT_USD', 'Total_FOB_VALUE_USD',
  'Total_DRAWBACK_AMT', 'Total_RODTEP_AMT',
];

// ── Item columns ─────────────────────────────────────────────
const ITEM_FIELDS = [
  'itemId','ITEM_SNO', 'HSN_CODE', 'DESCRIPTION',
  'QUANTITY_KGS','FOB_VALUE_USD', 'FOB_VALUE_RS',
  'DRAWBACK_AMT', 'RODTEP_AMT',
];

// ── CREATE ───────────────────────────────────────────────────
const createWithItems = async (billPayload, itemsPayload) => {
  const pool = getPool();
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    // 1️⃣ Insert bill
    const billColumns = ['upload_id', 'file_name', ...BILL_FIELDS];
    const billValues = [
      billPayload.uploadId,
      billPayload.fileName,
      ...BILL_FIELDS.map(f => billPayload[f] ?? null),
    ];

    const [billResult] = await conn.execute(
      `INSERT INTO shipping_bills (${billColumns.join(', ')})
       VALUES (${billColumns.map(() => '?').join(', ')})`,
      billValues
    );

    const bill_id   = billResult.insertId;
    const upload_id = billPayload.uploadId;

    // 2️⃣ Insert items
    if (itemsPayload.length > 0) {
      const itemRows = itemsPayload.map(item => ([
        bill_id,
        upload_id,
        ...ITEM_FIELDS.map(f => item[f] ?? null)
      ]));

      await conn.query(
        `INSERT INTO shipping_bill_items
         (bill_id, upload_id, ${ITEM_FIELDS.join(', ')})
         VALUES ?`,
        [itemRows]
      );
    }

    await conn.commit();
    return bill_id;

  } catch (err) {
    await conn.rollback();
    logger.error(`[DB] CREATE rollback: ${err.message}`);
    throw err;
  } finally {
    conn.release();
  }
};

// ── FIND BY ID ───────────────────────────────────────────────
const findById = async (id) => {
  const pool = getPool();

  const [bills] = await pool.execute(
    `SELECT * FROM shipping_bills WHERE id = ?`, [id]
  );
  if (!bills.length) return null;

  const [items] = await pool.execute(
    `SELECT * FROM shipping_bill_items
     WHERE bill_id = ?
     ORDER BY ITEM_SNO ASC`,
    [id]
  );

  return { ...bills[0], ITEMS: items };
};

// ── FIND ALL (flat rows) ─────────────────────────────────────
const findAll = async ({ from, to, invoiceFrom, invoiceTo, sbFrom, sbTo, status }) => {
  const pool = getPool();
  const params = [];
  let where = 'WHERE 1=1';

  if (from)        { where += ' AND b.saved_at >= ?'; params.push(from); }
  if (to)          { where += ' AND b.saved_at <= ?'; params.push(to); }
  if (invoiceFrom) { where += ' AND b.INV_DATE >= ?'; params.push(invoiceFrom); }
  if (invoiceTo)   { where += ' AND b.INV_DATE <= ?'; params.push(invoiceTo); }
  if (sbFrom)      { where += ' AND b.SB_DATE >= ?'; params.push(sbFrom); }
  if (sbTo)        { where += ' AND b.SB_DATE <= ?'; params.push(sbTo); }
  if (status)      { where += ' AND b.status = ?'; params.push(status); }

  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM shipping_bills b
     LEFT JOIN shipping_bill_items i ON i.bill_id = b.id
     ${where}`,
    params
  );

  const [rows] = await pool.execute(
    `SELECT
       b.id,
       b.upload_id,
       b.file_name,
       b.INV_NO,
       b.INV_DATE,
       b.SHIPPING_BILL_NO,
       b.CONTAINER_NO,
       b.LEO_NO,
       b.LEO_DATE,
       b.EXCHANGE_RATE,
       b.NO_OF_CARTONS,
        b.NT_WT,
        b.GR_WT,
        b.PORT_OF_LOADING,
        b.PORT_OF_DISCHARGE,
        b.COUNTRY_OF_DISCHARGE,
        b.Total_FREIGHT_USD,
        b.Total_INV_AMT_USD,

       b.SB_DATE,
       b.saved_at,

       i.itemId,         -- ✅ FIXED
       i.ITEM_SNO,
       i.HSN_CODE,
       i.DESCRIPTION,
       i.QUANTITY_KGS,
       i.FOB_VALUE_USD,
       i.FOB_VALUE_RS,
       i.DRAWBACK_AMT,
       i.RODTEP_AMT

     FROM shipping_bills b
     LEFT JOIN shipping_bill_items i ON i.bill_id = b.id
     ${where}
     ORDER BY b.saved_at DESC, i.ITEM_SNO ASC`,
    params
  );

  return { data: rows, total: parseInt(total) };
};

// ── EXPORT ───────────────────────────────────────────────────
const findAllForExport = async ({ from, to, status }) => {
  const pool = getPool();
  const params = [];
  let where = 'WHERE 1=1';

  if (from)   { where += ' AND DATE(b.saved_at) >= ?'; params.push(from); }
  if (to)     { where += ' AND DATE(b.saved_at) <= ?'; params.push(to); }
  if (status) { where += ' AND b.status = ?'; params.push(status); }

  const [rows] = await pool.execute(
    `SELECT b.*, i.*
     FROM shipping_bills b
     LEFT JOIN shipping_bill_items i ON i.bill_id = b.id
     ${where}
     ORDER BY b.saved_at DESC`,
    params
  );

  return rows;
};

// ── UPDATE ───────────────────────────────────────────────────
const updateWithItems = async (id, billPayload, itemsPayload) => {
  const pool = getPool();
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    // update bill
    const updates = BILL_FIELDS.map(f => `\`${f}\` = ?`).join(', ');
    const values = [...BILL_FIELDS.map(f => billPayload[f] ?? null), id];

    await conn.execute(
      `UPDATE shipping_bills SET ${updates} WHERE id = ?`,
      values
    );

    if (itemsPayload !== null) {
      const [[bill]] = await conn.execute(
        `SELECT upload_id FROM shipping_bills WHERE id = ?`, [id]
      );

      await conn.execute(
        `DELETE FROM shipping_bill_items WHERE bill_id = ?`, [id]
      );

      if (itemsPayload.length > 0) {
        const itemRows = itemsPayload.map(item => ([
          uuidv4(),
          id,
          bill.upload_id,
          ...ITEM_FIELDS.map(f => item[f] ?? null)
        ]));

        await conn.query(
          `INSERT INTO shipping_bill_items
           (item_id, bill_id, upload_id, ${ITEM_FIELDS.join(', ')})
           VALUES ?`,
          [itemRows]
        );
      }
    }

    await conn.commit();
    return findById(id);

  } catch (err) {
    await conn.rollback();
    logger.error(`[DB] UPDATE rollback: ${err.message}`);
    throw err;
  } finally {
    conn.release();
  }
};

// ── DELETE ───────────────────────────────────────────────────
const remove = async (id) => {
  const pool = getPool();

  const [[exists]] = await pool.execute(
    `SELECT id FROM shipping_bills WHERE id = ?`, [id]
  );

  if (!exists) return false;

  const [result] = await pool.execute(
    `DELETE FROM shipping_bills WHERE id = ?`, [id]
  );

  logger.info(`[DB] Deleted bill ${id}`);
  return result.affectedRows > 0;
};

// ── STATS ────────────────────────────────────────────────────
const getStats = async ({ from, to }) => {
  const pool = getPool();
  const params = [];
  let where = 'WHERE 1=1';

  if (from) { where += ' AND DATE(saved_at) >= ?'; params.push(from); }
  if (to)   { where += ' AND DATE(saved_at) <= ?'; params.push(to); }

  const [[summary]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM shipping_bills ${where}`,
    params
  );

  return {
    total: parseInt(summary.total)
  };
};

module.exports = {
  createWithItems,
  findById,
  findAll,
  findAllForExport,
  updateWithItems,
  remove,
  getStats,
};
