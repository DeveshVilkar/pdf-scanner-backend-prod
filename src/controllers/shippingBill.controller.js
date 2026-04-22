const fs                      = require('fs');
const { v4: uuidv4 }          = require('uuid');
const { extractShippingBill } = require('../services/ai.service');
const sbService               = require('../services/shippingBill.service');
const { sendSuccess, sendError } = require('../utils/response');
const logger                  = require('../utils/logger');

// ── Helpers ─────────────────────────────────────────────

// ✅ FORCE 2 DECIMAL
const toDecimal = (val) => {
  if (val === null || val === undefined || val === '') return null;
  const n = parseFloat(val);
  return isNaN(n) ? null : parseFloat(n.toFixed(2));
};

const toInt = (val) => {
  if (val === null || val === undefined || val === '') return null;
  const n = parseInt(val, 10);
  return isNaN(n) ? null : n;
};

const toStr = (val) => {
  if (val === null || val === undefined || val === '') return null;
  return String(val).trim();
};

// ── Date normalize ──────────────────────────────────────
function toISODate(date) {
  if (!date) return null;
  const d = new Date(date);
  if (isNaN(d)) return null;
  return d.toISOString().split('T')[0];
}

function normalizeDates(obj) {
  ['INV_DATE', 'SB_DATE', 'LEO_DATE'].forEach(f => {
    obj[f] = toISODate(obj[f]);
  });
  return obj;
}

// ── Build payload ───────────────────────────────────────
function buildBillPayload(b, uploadId, fileName) {
  const items = Array.isArray(b.ITEMS) ? b.ITEMS : [];

  const sumItems = (field) =>
    parseFloat(
      items.reduce((acc, i) => acc + (toDecimal(i[field]) || 0), 0).toFixed(2)
    ) || null;

  return {
    uploadId,
    fileName,
    INV_NO: toStr(b.INV_NO),
    INV_DATE: toStr(b.INV_DATE),
    SHIPPING_BILL_NO: toStr(b.SHIPPING_BILL_NO),
    SB_DATE: toStr(b.SB_DATE),

    NO_OF_CARTONS: toInt(b.NO_OF_CARTONS),
    NT_WT: toDecimal(b.NT_WT),
    GR_WT: toDecimal(b.GR_WT),

    PORT_OF_LOADING: toStr(b.PORT_OF_LOADING),
    PORT_OF_DISCHARGE: toStr(b.PORT_OF_DISCHARGE),
    COUNTRY_OF_DISCHARGE: toStr(b.COUNTRY_OF_DISCHARGE),

    CONTAINER_NO: toStr(b.CONTAINER_NO),
    LEO_NO: toStr(b.LEO_NO),
    LEO_DATE: toStr(b.LEO_DATE),

    EXCHANGE_RATE: toDecimal(b.EXCHANGE_RATE),

    Total_INV_AMT_USD: toDecimal(b.Total_INV_AMT_USD),
    Total_FOB_VALUE_USD: toDecimal(b.Total_FOB_VALUE_USD) ?? sumItems('FOB_VALUE_USD'),

    Total_FREIGHT_USD: toDecimal(b.Total_FREIGHT_USD),
    Total_FREIGHT_RS: toDecimal(b.Total_FREIGHT_RS),

    Total_DRAWBACK_AMT:
      toDecimal(b.Total_DRAWBACK_AMT) ?? sumItems('DRAWBACK_AMT'),

    Total_RODTEP_AMT:
      toDecimal(b.Total_RODTEP_AMT) ?? sumItems('RODTEP_AMT'),
  };
}

function buildItemsPayload(items) {
  return items.map(i => ({
    itemId: uuidv4(),
    ITEM_SNO: toInt(i.ITEM_SNO),
    HSN_CODE: toStr(i.HSN_CODE),
    DESCRIPTION: toStr(i.DESCRIPTION),
    QUANTITY_KGS: toDecimal(i.QUANTITY_KGS),
    FOB_VALUE_USD: toDecimal(i.FOB_VALUE_USD),
    FOB_VALUE_RS: toDecimal(i.FOB_VALUE_RS),
    DRAWBACK_AMT: toDecimal(i.DRAWBACK_AMT),
    RODTEP_AMT: toDecimal(i.RODTEP_AMT),
  }));
}

// ── SCAN ───────────────────────────────────────────────
const scan = async (req, res, next) => {
  const file = req.file;
  if (!file) return sendError(res, 'No PDF file uploaded', 400);

  try {
    const { extracted } = await extractShippingBill(file.path);
    normalizeDates(extracted);

    fs.unlink(file.path, () => {});

    return sendSuccess(res, {
      fileName: file.originalname,
      ...extracted,
    }, 'PDF scanned');
  } catch (err) {
    next(err);
  }
};

// ── SAVE ───────────────────────────────────────────────
const save = async (req, res, next) => {
  try {
    const b = req.body;

    const billPayload = buildBillPayload(
      b,
      uuidv4(),
      b.fileName || 'unknown.pdf'
    );

    const itemsPayload = buildItemsPayload(b.ITEMS || []);

    const id = await sbService.createWithItems(billPayload, itemsPayload);
    const record = await sbService.findById(id);

    return sendSuccess(res, record, 'Saved', 201);
  } catch (err) {
    next(err);
  }
};

const calculateTotals = (items) => {
  const sum = (field) =>
    items.reduce((acc, i) => acc + (parseFloat(i[field]) || 0), 0);

  return {
    Total_FOB_VALUE_USD: sum('FOB_VALUE_USD'),
    Total_DRAWBACK_AMT: sum('DRAWBACK_AMT'),
    Total_RODTEP_AMT:   sum('RODTEP_AMT'),
  };
};

const findByUploadId = async (upload_id) => {
  const [rows] = await getPool().execute(
    `SELECT * FROM shipping_bills WHERE upload_id = ?`,
    [upload_id]
  );
  return rows[0] || null;
};

// ── UPDATE ─────────────────────────────────────────────
const update = async (req, res, next) => {
  try {
    const upload_id = req.body.upload_id;

    if (!upload_id) {
      return sendError(res, 'upload_id is required', 400);
    }

    const existing = await findByUploadId(upload_id);
    if (!existing) return sendError(res, 'Not found', 404);

    let itemsPayload = null;
    let totals = {};

    if (req.body.ITEMS) {
      itemsPayload = buildItemsPayload(req.body.ITEMS);
      totals = calculateTotals(itemsPayload);
    }

    const billPayload = buildBillPayload(
      { ...req.body, ...totals },
      existing.upload_id,
      existing.file_name
    );

    const updated = await sbService.updateWithItems(
      existing.id,   // 👈 use DB numeric id internally
      billPayload,
      itemsPayload
    );

    return sendSuccess(res, updated, 'Updated');
  } catch (err) {
    next(err);
  }
};

// ── DELETE ─────────────────────────────────────────────
const remove = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);

    const ok = await sbService.remove(id);
    if (!ok) return sendError(res, 'Not found', 404);

    return sendSuccess(res, null, 'Deleted');
  } catch (err) {
    next(err);
  }
};

// ── LIST ───────────────────────────────────────────────
const list = async (req, res, next) => {
  try {
    const data = await sbService.findAll(req.query);
    return sendSuccess(res, data, 'Fetched');
  } catch (err) {
    next(err);
  }
};

// ── EXPORT (🔥 ADDED PROPERLY) ─────────────────────────
const exportAll = async (req, res, next) => {
  try {
    const rows = await sbService.findAllForExport(req.query);
    return sendSuccess(res, rows, `${rows.length} records`);
  } catch (err) {
    next(err);
  }
};

// ── GET ONE ────────────────────────────────────────────
const getOne = async (req, res, next) => {
  try {
    const record = await sbService.findById(parseInt(req.params.id));
    if (!record) return sendError(res, 'Not found', 404);
    return sendSuccess(res, record, 'Fetched');
  } catch (err) {
    next(err);
  }
};

// ── STATS ──────────────────────────────────────────────
const stats = async (req, res, next) => {
  try {
    const data = await sbService.getStats(req.query);
    return sendSuccess(res, data, 'Stats');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  scan,
  save,
  update,
  findByUploadId,
  remove,
  list,
  exportAll, 
  getOne,
  stats,
};