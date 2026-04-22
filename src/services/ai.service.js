const OpenAI  = require('openai');
const fs      = require('fs');
const logger  = require('../utils/logger');

// Singleton client
let client;
const getClient = () => {
  if (!client) {
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  console.log('API KEY:', process.env.OPENAI_API_KEY);
  return client;
};

// ── Prompt ────────────────────────────────────────────────────
const EXTRACTION_PROMPT = `
You are an expert in Indian Customs EDI Shipping Bill extraction.

Extract structured data from a multi-page Shipping Bill PDF.

=== DOCUMENT STRUCTURE ===

PART I   → Shipping Bill Summary (header totals, drawback total, rodtep total)
PART II  → Invoice details — valuation row + item list
PART III → Item details continuation (FOB INR per item, PMV)
PART IV  → Export scheme details: Drawback table per item + RODTEP table per item
PART V   → Declarations only (ignore)

=== HEADER TOTAL FIELDS ===

Extract these from PART I (Shipping Bill Summary) and PART II (Invoice Details valuation row):

EXCHANGE_RATE      → PART II valuation row "9.EXCHANGE RATE" e.g. "1 USD INR 90.8" → extract only the number 90.8
Total_INV_AMT_USD  → PART II header "1.INVOICE VALUE" in USD e.g. 176053.01
Total_FOB_VALUE_USD→ PART II valuation row "2.FOB VALUE" in USD e.g. 173910.01
Total_FREIGHT_USD  → PART II valuation row "3.FREIGHT" in USD e.g. 2143
Total_FREIGHT_RS   → PART I summary "C.VALU SUMMA" section "2.FREIGHT" in INR e.g. 194584
                     OR calculate: Total_FREIGHT_USD × EXCHANGE_RATE if INR freight not found
Total_DRAWBACK_AMT → PART I summary "D.EX.PR." section "1.DBK CLAIM" in INR e.g. 298098
Total_RODTEP_AMT   → PART I summary "D.EX.PR." section "5.RODTEP AMT" in INR e.g. 381311

IMPORTANT: These are BILL-LEVEL TOTALS — single values for the entire shipment.
Do NOT sum from items. Extract directly from PART I / PART II summary rows.

=== ITEMS EXTRACTION ===

Extract ALL items exactly as they appear — do NOT merge or skip any row.
Each item has its own ITEM SNO (1 through 6 or however many exist).
Even if QUANTITY=1 and RATE=0.00001 and VALUE=0, still extract that item separately.
Total number of items in ITEMS array must match exactly the number of item rows in the document.

=== DESCRIPTION EXTRACTION (CRITICAL FIX) ===

Each item's DESCRIPTION must be extracted ONLY from the text belonging to that specific ITEM SNO.

STRICT BOUNDARY RULE:
- Description starts immediately after that item's HSN_CODE row
- Description ends BEFORE the next ITEM SNO begins
- NEVER include text from the next item

MULTI-LINE HANDLING:
- Merge only lines that belong to the SAME item
- Stop merging when:
  1. Next ITEM SNO appears
  2. A new item row structure starts (QUANTITY / RATE / VALUE of next item)

DO NOT CROSS ITEMS:
- NEVER merge description of one item with another
- If boundary is unclear, STOP early instead of merging incorrectly

VALIDATION RULE:
- Each ITEM must have its OWN DESCRIPTION
- Total DESCRIPTION count must equal ITEM count
- If descriptions look duplicated across items → fix separation

CLEANING:
- Remove line breaks
- Normalize spaces
- Preserve full text exactly (no summarization)

=== ITEM FIELD EXTRACTION ===

For each item extract:
- ITEM_SNO         → from column "ITEM SNO" or "2.ITEM SNO"
- HSN_CODE         → from column "HS CD" or "3.HS CD"
- DESCRIPTION      → follow strict rules above
- QUANTITY_KGS     → from column "QUANTITY" / "5.QUANTITY" for that item row
- FOB_VALUE_USD    → from column "VALUE(F/C)" / "8VALUE(F/C)" / "7.VALUE(F/C)"
- FOB_VALUE_RS     → from column "FOB(INR)" / "9.FOB(INR)" in PART III
- DRAWBACK_AMT     → from PART IV section A Drawback table, column "7.DBK AMT"
- RODTEP_AMT       → from PART IV section M RODTEP DETAILS table, column "6.VALUE"

=== NT_WT CALCULATION ===

NT_WT = sum of QUANTITY_KGS of ALL items (add all rows including quantity=1 rows).
Calculate this yourself from extracted item quantities. DO NOT leave null.

=== GR_WT ===
Extract from PART I header top-right area "G.WT KGS"

=== NO_OF_CARTONS ===
Extract from PART I header "PKG"

=== DRAWBACK MATCHING ===
From PART IV section A:
Match by ITEM SNO → extract "DBK AMT"
If missing → "0"

=== RODTEP MATCHING ===
From PART IV section M:
Match by ITMSN → extract "VALUE"
If missing → "0"

=== NUMBER FORMAT ===
Return ALL numeric values as STRINGS.

=== RETURN FORMAT ===

Return ONLY valid JSON. No markdown. No explanation.

{
  "INV_NO": "string",
  "INV_DATE": "YYYY-MM-DD",
  "SHIPPING_BILL_NO": "string",
  "SB_DATE": "YYYY-MM-DD",
  "NO_OF_CARTONS": "string",
  "NT_WT": "string",
  "GR_WT": "string",
  "PORT_OF_LOADING": "string",
  "PORT_OF_DISCHARGE": "string",
  "COUNTRY_OF_DISCHARGE": "string",
  "CONTAINER_NO": "string",
  "LEO_NO": "string",
  "LEO_DATE": "YYYY-MM-DD",
  "EXCHANGE_RATE": "string",
  "Total_INV_AMT_USD": "string",
  "Total_FOB_VALUE_USD": "string",
  "Total_FREIGHT_USD": "string",
  "Total_FREIGHT_RS": "string",
  "Total_DRAWBACK_AMT": "string",
  "Total_RODTEP_AMT": "string",
  "ITEMS": [
    {
      "ITEM_SNO": "string",
      "HSN_CODE": "string",
      "DESCRIPTION": "string",
      "QUANTITY_KGS": "string",
      "FOB_VALUE_USD": "string",
      "FOB_VALUE_RS": "string",
      "DRAWBACK_AMT": "string",
      "RODTEP_AMT": "string"
    }
  ]
}

=== FINAL STRICT RULES ===
1. Extract ALL item rows — do NOT skip rows with zero value
2. ITEMS array length must match exact item count in the document
3. NT_WT = sum of all QUANTITY_KGS — never null
4. Total_* fields come from PART I / PART II summary — NOT summed from items
5. FOB_VALUE_USD per item is VALUE(F/C) column — NOT the RATE column
6. All numbers returned as strings
7. No null for numeric fields — use "0"
8. Description must NOT mix across items
9. Return ONLY JSON
`;
/**
 * Extract shipping bill data from a PDF file path.
 *
 * @param {string} filePath  - absolute path to the uploaded PDF
 * @param {string} fileName  - original file name (for logging)
 * @returns {{
 *   extracted: object,
 *   inputTokens: number,
 *   outputTokens: number,
 *   totalTokens: number,
 *   aiCostUsd: number
 * }}
 */
const extractShippingBill = async (filePath, fileName) => {
  logger.info(`[AI] Starting extraction for: ${fileName}`);

  // Read file as base64
  const pdfBase64 = fs.readFileSync(filePath, { encoding: 'base64' });

  const response = await getClient().responses.create({
    model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
    text:  { format: { type: 'json_object' } },
    input: [
      {
        role: 'user',
        content: [
          {
            type: 'input_text',
            text: EXTRACTION_PROMPT,
          },
          {
            type:      'input_file',
            filename:  'shipping_bill.pdf',
            file_data: `data:application/pdf;base64,${pdfBase64}`,
          },
        ],
      },
    ],
  });

  // Parse extracted JSON
  let extracted;
  try {
    extracted = JSON.parse(response.output_text);
  } catch {
    logger.error('[AI] Failed to parse JSON response:', response.output_text);
    throw new Error('AI returned invalid JSON. Please try again.');
  }

  const inputTokens  = response.usage?.input_tokens  ?? 0;
  const outputTokens = response.usage?.output_tokens ?? 0;
  const totalTokens  = response.usage?.total_tokens  ?? (inputTokens + outputTokens);

  console.log("Input token", inputTokens);
  console.log("Output token", outputTokens);
  console.log("Total token", totalTokens);

  logger.info(
    `[AI] Done — in:${inputTokens} out:${outputTokens} total:${totalTokens}`
  );

  return { extracted, inputTokens, outputTokens, totalTokens };
};

module.exports = { extractShippingBill };