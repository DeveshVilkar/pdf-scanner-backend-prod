const { getPool } = require("../config/database");
const { v4: uuidv4 } = require("uuid");
const logger = require("../utils/logger");

// ── Bill header columns ──────────────────────────────────────
const BILL_FIELDS = [
  "INV_NO",
  "INV_DATE",
  "SHIPPING_BILL_NO",
  "SB_DATE",
  "NO_OF_CARTONS",
  "NT_WT",
  "GR_WT",
  "PORT_OF_LOADING",
  "PORT_OF_DISCHARGE",
  "COUNTRY_OF_DISCHARGE",
  "CONTAINER_NO",
  "LEO_NO",
  "LEO_DATE",
  "EXCHANGE_RATE",
  "Total_FREIGHT_USD",
  "Total_FOB_RS",
  "Total_INV_AMT_USD",
  "Total_FOB_VALUE_USD",
  "Total_DRAWBACK_AMT",
  "Total_RODTEP_AMT",
  "s3_key"
];

// ── Item columns ─────────────────────────────────────────────
const ITEM_FIELDS = [
  "item_id",
  "ITEM_SNO",
  "HSN_CODE",
  "DESCRIPTION",
  "FOB_VALUE_USD",
  "FOB_VALUE_RS",
  "DRAWBACK_AMT",
  "RODTEP_AMT",
  "QUANTITY_KGS"
];

// ── CREATE ───────────────────────────────────────────────────
const createWithItems = async (billPayload, itemsPayload) => {
  const pool = getPool();
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    // Insert bill
    const billColumns = ["upload_id", "file_name", ...BILL_FIELDS];
    const billValues = [
      billPayload.uploadId,
      billPayload.fileName,
      ...BILL_FIELDS.map((f) => billPayload[f] ?? null),
    ];

    const [billResult] = await conn.execute(
      `INSERT INTO shipping_bills (${billColumns.join(", ")})
       VALUES (${billColumns.map(() => "?").join(", ")})`,
      billValues
    );
    const upload_id = billPayload.uploadId;

    // Insert items
    if (itemsPayload.length > 0) {
      const itemRows = itemsPayload.map((item) => [
        upload_id,
        ...ITEM_FIELDS.map((f) => item[f] ?? null),
      ]);

      await conn.query(
        `INSERT INTO shipping_bill_items
         (upload_id, ${ITEM_FIELDS.join(", ")})
         VALUES ?`,
        [itemRows]
      );
    }

    await conn.commit();
    return upload_id;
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
    `SELECT * FROM shipping_bills WHERE upload_id = ?`,
    [id]
  );
  if (!bills.length) return null;

  const [items] = await pool.execute(
    `SELECT * FROM shipping_bill_items
     WHERE upload_id = ?
     ORDER BY ITEM_SNO ASC`,
    [id]
  );

  return { ...bills[0], ITEMS: items };
};

// ── FIND ALL (flat rows) ─────────────────────────────────────
const findAll = async ({
  from,
  to,
  invoiceFrom,
  invoiceTo,
  sbFrom,
  sbTo,
  status,
}) => {
  const pool = getPool();
  const params = [];
  let where = "WHERE 1=1";

  if (from) {
    where += " AND b.saved_at >= ?";
    params.push(from);
  }
  if (to) {
    where += " AND b.saved_at <= ?";
    params.push(to);
  }
  if (invoiceFrom) {
    where += " AND b.INV_DATE >= ?";
    params.push(invoiceFrom);
  }
  if (invoiceTo) {
    where += " AND b.INV_DATE <= ?";
    params.push(invoiceTo);
  }
  if (sbFrom) {
    where += " AND b.SB_DATE >= ?";
    params.push(sbFrom);
  }
  if (sbTo) {
    where += " AND b.SB_DATE <= ?";
    params.push(sbTo);
  }
  if (status) {
    where += " AND b.status = ?";
    params.push(status);
  }

  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM shipping_bills b
     LEFT JOIN shipping_bill_items i ON i.upload_id = b.upload_id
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
        b.GR_WT,
        b.PORT_OF_LOADING,
        b.PORT_OF_DISCHARGE,
        b.COUNTRY_OF_DISCHARGE,
        b.Total_FREIGHT_USD,
        b.Total_INV_AMT_USD,

       b.SB_DATE,
       b.saved_at,

       i.item_id,         -- ✅ FIXED
       i.ITEM_SNO,
       i.HSN_CODE,
       i.DESCRIPTION,
       i.FOB_VALUE_USD,
       i.FOB_VALUE_RS,
       i.DRAWBACK_AMT,
       i.RODTEP_AMT,
       i.QUANTITY_KGS

     FROM shipping_bills b
     LEFT JOIN shipping_bill_items i ON i.upload_id = b.upload_id
     ${where}
     ORDER BY b.saved_at DESC, i.ITEM_SNO ASC`,
    params
  );

  return { data: rows, total: parseInt(total) };
};

// SUMMARY
const findSummary = async () => {
  const pool = getPool();
  const [[{ total }]] = await pool.execute(`
    SELECT COUNT(*) AS total
    FROM shipping_bills
  `);
  const [rows] = await pool.execute(`
  SELECT
  sb.id,
  sb.upload_id,
  sb.file_name,
  sb.INV_NO,
  sb.INV_DATE,
  sb.SHIPPING_BILL_NO,
  sb.SB_DATE,
  sb.NO_OF_CARTONS,
  sb.NT_WT,
  sb.GR_WT,
  sb.PORT_OF_LOADING,
  sb.PORT_OF_DISCHARGE,
  sb.COUNTRY_OF_DISCHARGE,
  sb.CONTAINER_NO,
  sb.LEO_NO,
  sb.LEO_DATE,
  sb.Total_FOB_VALUE_USD AS FOB_VALUE_USD,
  sb.Total_INV_AMT_USD,
  sb.Total_DRAWBACK_AMT AS DRAWBACK_AMT,
  sb.Total_RODTEP_AMT AS RODTEP_AMT,
  sb.Total_FREIGHT_USD,
  sb.Total_FOB_RS,
  sb.EXCHANGE_RATE,
  sb.saved_at,

  -- ✅ Only one HSN (since same)
  MAX(i.HSN_CODE) AS HSN_CODE,

  -- ✅ Multiple descriptions (comma separated)
  GROUP_CONCAT(i.DESCRIPTION ORDER BY i.DESCRIPTION SEPARATOR ', ') AS DESCRIPTION

FROM shipping_bills sb
LEFT JOIN shipping_bill_items i 
  ON sb.upload_id = i.upload_id

GROUP BY sb.id
ORDER BY sb.saved_at DESC;
`);

  return {
    rows,
    total: parseInt(total),
  };
};

// ── EXPORT ───────────────────────────────────────────────────
const findAllForExport = async ({ from, to, status }) => {
  const pool = getPool();
  const params = [];
  let where = "WHERE 1=1";

  if (from) {
    where += " AND DATE(b.saved_at) >= ?";
    params.push(from);
  }
  if (to) {
    where += " AND DATE(b.saved_at) <= ?";
    params.push(to);
  }
  if (status) {
    where += " AND b.status = ?";
    params.push(status);
  }

  const [rows] = await pool.execute(
    `SELECT b.*, i.*
     FROM shipping_bills b
     LEFT JOIN shipping_bill_items i ON i.upload_id = b.upload_id
     ${where}
     ORDER BY b.saved_at DESC`,
    params
  );

  return rows;
};

// ── UPDATE ───────────────────────────────────────────────────
const updateSingleItemWithBill = async (upload_id, bill, item, existing) => {
  const conn = await getPool().getConnection();

  try {
    await conn.beginTransaction();

    const billPayload = {};
    const itemPayload = {};

    // Get existing item
    const [rows] = await conn.execute(
      `SELECT * FROM shipping_bill_items WHERE item_id = ?`,
      [item.item_id]
    );

    if (!rows.length) {
      throw new Error("Item not found");
    }

    const itemOldData = rows[0];

    // BILL PAYLOAD CREATION
    const billFields = [
      "INV_NO",
      "INV_DATE",
      "SHIPPING_BILL_NO",
      "SB_DATE",
      "NO_OF_CARTONS",
      "NT_WT",
      "GR_WT",
      "PORT_OF_LOADING",
      "PORT_OF_DISCHARGE",
      "COUNTRY_OF_DISCHARGE",
      "CONTAINER_NO",
      "LEO_NO",
      "LEO_DATE",
      "EXCHANGE_RATE",
      "Total_INV_AMT_USD",
      "Total_FREIGHT_USD",
    ];

    billFields.forEach((field) => {
      if (bill?.[field] != existing?.[field]) {
        billPayload[field] = bill[field];
      }
    });

    // ITEM PAYLOAD CREATION
    const itemFields = [
      "DESCRIPTION",
      "HSN_CODE",
      "FOB_VALUE_RS",
      "FOB_VALUE_USD",
      "DRAWBACK_AMT",
      "RODTEP_AMT",
    ];

    itemFields.forEach((field) => {
      if (item?.[field] != itemOldData?.[field]) {
        itemPayload[field] = item[field];
      }
    });

    // FOB USD Calculation
    const oldUsd = Number(itemOldData.FOB_VALUE_USD || 0);
    const newUsd = Number(item.FOB_VALUE_USD || 0);
    const usdDiff = newUsd - oldUsd;

    const exchangeRate = Number(
      billPayload.EXCHANGE_RATE || existing.EXCHANGE_RATE
    );

    if (usdDiff !== 0) {
      billPayload.Total_FOB_VALUE_USD =
        Number(existing.Total_FOB_VALUE_USD || 0) + usdDiff;

      // billPayload.Total_FOB_VALUE_IND =
      //   billPayload.Total_FOB_VALUE_USD * exchangeRate;

      itemPayload.FOB_VALUE_USD = newUsd;
      itemPayload.FOB_VALUE_RS = newUsd * exchangeRate;
    }

    // RODTEP CALCULATION
    const oldRodtep = Number(itemOldData.RODTEP_AMT || 0);
    const newRodtep = Number(item.RODTEP_AMT || 0);

    if (oldRodtep !== newRodtep) {
      const diff = newRodtep - oldRodtep;

      itemPayload.RODTEP_AMT = newRodtep;
      billPayload.Total_RODTEP_AMT =
        Number(existing.Total_RODTEP_AMT || 0) + diff;
    }

    // DRAWBACK CALCULATION
    const oldDrawback = Number(itemOldData.DRAWBACK_AMT || 0);
    const newDrawback = Number(item.DRAWBACK_AMT || 0);

    if (oldDrawback !== newDrawback) {
      const diff = newDrawback - oldDrawback;

      itemPayload.DRAWBACK_AMT = newDrawback;
      billPayload.Total_DRAWBACK_AMT =
        Number(existing.Total_DRAWBACK_AMT || 0) + diff;
    }

    // UPDATE ITEM CALLED
    if (Object.keys(itemPayload).length > 0) {
      const fields = Object.keys(itemPayload)
        .map((key) => `${key} = ?`)
        .join(", ");

      await conn.execute(
        `UPDATE shipping_bill_items SET ${fields} WHERE item_id = ?`,
        [...Object.values(itemPayload), item.item_id]
      );
    }

    // UPDATE BILL CALLED
    if (Object.keys(billPayload).length > 0) {
      const fields = Object.keys(billPayload)
        .map((key) => `${key} = ?`)
        .join(", ");

      await conn.execute(
        `UPDATE shipping_bills SET ${fields} WHERE upload_id = ?`,
        [...Object.values(billPayload), upload_id]
      );
    }

    await conn.commit();
    return {
      success: true,
      message: "Updated successfully",
      updatedBill: { ...existing, ...billPayload },
      updatedItem: { ...itemOldData, ...itemPayload },
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

// ── DELETE ───────────────────────────────────────────────────
const remove = async (upload_id, item_id) => {
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // 1. Count how many items exist for this upload_id
    const [[{ count }]] = await conn.execute(
      `SELECT COUNT(*) AS count FROM shipping_bill_items WHERE upload_id = ?`,
      [upload_id]
    );

    if (count === 0) {
      await conn.rollback();
      return false;
    }

    // 2. If more than 1 item → delete only that item
    if (count > 1) {
      const [itemResult] = await conn.execute(
        `DELETE FROM shipping_bill_items WHERE item_id = ?`,
        [item_id]
      );

      await conn.commit();
      return itemResult.affectedRows > 0;
    }

    // 3. If only 1 item → delete item + bill
    await conn.execute(`DELETE FROM shipping_bill_items WHERE item_id = ?`, [
      item_id,
    ]);

    const [billResult] = await conn.execute(
      `DELETE FROM shipping_bills WHERE upload_id = ?`,
      [upload_id]
    );

    await conn.commit();

    logger.info(
      `[DB] Deleted item ${item_id} and bill for upload ${upload_id}`
    );
    return billResult.affectedRows > 0;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

module.exports = {
  createWithItems,
  findById,
  findAll,
  findAllForExport,
  updateSingleItemWithBill,
  remove,
  findSummary,
};
