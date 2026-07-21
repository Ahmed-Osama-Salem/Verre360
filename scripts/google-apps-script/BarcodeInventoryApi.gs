/**
 * Verre 360 — Barcode inventory API (Google Apps Script)
 *
 * Searches all configured inventory workbooks (Size A, B, …).
 * Preferred tab name: "Scan to Sheets" (falls back to the first sheet).
 * Columns: A Timestamp | B Barcode | C Brand | D Product | E extra
 *
 * SETUP (from Size A workbook is fine — script opens others by ID):
 *   1. Extensions → Apps Script → paste this code, save
 *   2. Add each size file ID to SPREADSHEET_BY_SIZE below
 *   3. Run runRequestAuthorization → Allow access to those spreadsheets
 *   4. Run runTestListTabs — every size should show OK
 *   5. Deploy → Web app → Execute as: Me | Who has access: Anyone
 *      (or Manage deployments → Edit → New version after updates)
 *
 * GET  …/exec?barcode=688267125201
 * GET  …/exec?action=health
 * GET  …/exec?action=register&barcode=…&sizeCode=B&brand=…&productName=…
 */

var SIZE_CODES = ['A', 'B', 'C', 'D', 'E', 'H', 'I', 'J'];

/** Data tab inside every inventory spreadsheet file. */
var SCAN_TAB_NAME = 'Scan to Sheets';

/**
 * Spreadsheet file IDs — one workbook per lid size.
 * File title pattern: "Inventory Size X No Product"
 */
var SPREADSHEET_BY_SIZE = {
  A: '1pYdpGAbxDsci4OguBtpY5QTKFFXflUc46gwWnbDw24M',
  B: '1AGraFVJ7EMeJmfur-LgsCeTET6Bh3aOG6DCfeZtBn6I',
  C: '17IqxW29JvoR9rEawbjbf9mTW-EQGj50YBBULiR37cCs',
  D: '1ojUeWl-_XcURLUqqQtr19WYuD-vZ5CjtLjXX5YFMR4U',
  H: '1K6X83s8jxvVGq4Ponv_yVD7wrUZWDr48NGwLNUgg2wQ',
  I: '18EkDR5CNsxddNg9s_i529PXhgbsHgRioXDjByY2KlkM',
  J: '104rNDbYb_8Ke3x35MY7FUsMGzeIbZpDMysdUbLkMB10',
};

var API_KEY_PROPERTY = 'API_KEY';

var COL = {
  TIMESTAMP: 0,
  BARCODE: 1,
  BRAND: 2,
  PRODUCT: 3,
};

function normalizeBarcode(raw) {
  if (raw == null) {
    return '';
  }
  var s = String(raw).trim();
  if (s.indexOf('http') === 0) {
    return '';
  }
  // Digits only — match the sheet value as stored (no UPC→EAN padding).
  return s.replace(/\D/g, '');
}

function barcodesMatch(stored, query) {
  var a = normalizeBarcode(stored);
  var b = normalizeBarcode(query);
  if (!a || !b) {
    return false;
  }
  if (a === b) {
    return true;
  }
  if (a.length === 13 && a.charAt(0) === '0' && a.substring(1) === b) {
    return true;
  }
  if (b.length === 13 && b.charAt(0) === '0' && b.substring(1) === a) {
    return true;
  }
  return false;
}

function isValidProductRow(row) {
  // Valid if column B has a barcode — "API Error: …" in brand still means
  // this jar was inventoried for this lid size (OFF lookup just failed).
  var barcode = normalizeBarcode(row[COL.BARCODE]);
  return barcode.length >= 8;
}

/** Brand cell may hold scrape failures — treat as empty. */
function cleanBrand(value) {
  var brand = value ? String(value).trim() : '';
  if (!brand) {
    return '';
  }
  var lower = brand.toLowerCase();
  if (
    lower.indexOf('api error') === 0 ||
    lower === 'error' ||
    lower === 'not found'
  ) {
    return '';
  }
  return brand;
}

/** Product cell may hold "Not Found" from an old scrape — treat as empty. */
function cleanProductName(value) {
  var name = value ? String(value).trim() : '';
  if (!name) {
    return '';
  }
  if (name.toLowerCase() === 'not found') {
    return '';
  }
  return name;
}

function getScanSheet(ss) {
  var sheet = ss.getSheetByName(SCAN_TAB_NAME);
  if (sheet) {
    return sheet;
  }
  // Size B (and others) may use a different tab name — use the first sheet.
  var sheets = ss.getSheets();
  return sheets.length > 0 ? sheets[0] : null;
}

function sizeCodeFromWorkbookName(name) {
  // Matches "Inventory Size A No Product", "Inventory Size C- No Product", etc.
  var match = String(name).match(/Inventory Size\s*([ABCDEHIJ])/i);
  return match ? match[1].toUpperCase() : null;
}

function inventoryFileNameForSize(sizeCode) {
  return 'Inventory Size ' + sizeCode + ' No Product';
}

function configuredSizeCodes() {
  var list = [];
  for (var i = 0; i < SIZE_CODES.length; i++) {
    var code = SIZE_CODES[i];
    if (SPREADSHEET_BY_SIZE[code]) {
      list.push(code);
    }
  }
  return list;
}

function openInventorySpreadsheet(sizeCode) {
  var id = SPREADSHEET_BY_SIZE[sizeCode];
  if (!id) {
    return null;
  }
  try {
    return SpreadsheetApp.openById(id);
  } catch (err) {
    Logger.log('openById failed for size ' + sizeCode + ': ' + err);
    return null;
  }
}

function findBarcodeInSpreadsheet(ss, sizeCode, queryBarcode) {
  var sheet = getScanSheet(ss);
  if (!sheet) {
    return null;
  }
  var values = sheet.getDataRange().getValues();
  // May include a header row — skipped by isValidProductRow (no digits).
  for (var row = 0; row < values.length; row++) {
    if (!isValidProductRow(values[row])) {
      continue;
    }
    if (!barcodesMatch(values[row][COL.BARCODE], queryBarcode)) {
      continue;
    }
    return {
      found: true,
      sizeCode: sizeCode,
      barcode: normalizeBarcode(values[row][COL.BARCODE]),
      brand: cleanBrand(values[row][COL.BRAND]),
      productName: cleanProductName(values[row][COL.PRODUCT]),
      tabName: sheet.getName(),
      spreadsheetName: ss.getName(),
    };
  }
  return null;
}

function assertApiKey(params) {
  var expected = PropertiesService.getScriptProperties().getProperty(
    API_KEY_PROPERTY,
  );
  if (!expected) {
    return;
  }
  if (params.key !== expected) {
    throw new Error('Unauthorized');
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function healthCheck() {
  var sizes = [];
  for (var i = 0; i < SIZE_CODES.length; i++) {
    var code = SIZE_CODES[i];
    var id = SPREADSHEET_BY_SIZE[code];
    if (!id) {
      sizes.push({ sizeCode: code, configured: false });
      continue;
    }
    var ss = openInventorySpreadsheet(code);
    if (!ss) {
      sizes.push({
        sizeCode: code,
        configured: true,
        ok: false,
        error: 'open_failed',
        spreadsheetId: id,
      });
      continue;
    }
    var sheet = getScanSheet(ss);
    sizes.push({
      sizeCode: code,
      configured: true,
      ok: true,
      spreadsheetName: ss.getName(),
      spreadsheetId: id,
      tabFound: !!sheet,
      tabName: sheet ? sheet.getName() : SCAN_TAB_NAME,
      rowCount: sheet ? sheet.getLastRow() : 0,
    });
  }
  return { ok: true, sizes: sizes };
}

/** Search every configured size workbook; first hit wins. */
function findBarcode(barcode) {
  var normalized = normalizeBarcode(barcode);
  if (!normalized) {
    return { found: false, error: 'missing_barcode' };
  }

  var codes = configuredSizeCodes();
  if (codes.length === 0) {
    return {
      found: false,
      barcode: normalized,
      error: 'no_spreadsheets_configured',
    };
  }

  for (var i = 0; i < codes.length; i++) {
    var sizeCode = codes[i];
    var ss = openInventorySpreadsheet(sizeCode);
    if (!ss) {
      continue;
    }
    var hit = findBarcodeInSpreadsheet(ss, sizeCode, barcode);
    if (hit) {
      return hit;
    }
  }

  return { found: false, barcode: normalized };
}

function registerBarcode(params) {
  var sizeCode = String(params.sizeCode || '').toUpperCase();
  if (SIZE_CODES.indexOf(sizeCode) === -1) {
    return { ok: false, error: 'invalid_size_code' };
  }

  var barcode = normalizeBarcode(params.barcode);
  if (!barcode) {
    return { ok: false, error: 'missing_barcode' };
  }

  var existing = findBarcode(barcode);
  if (existing.found) {
    return {
      ok: true,
      skipped: true,
      reason: 'already_registered',
      sizeCode: existing.sizeCode,
    };
  }

  var ss = openInventorySpreadsheet(sizeCode);
  if (!ss) {
    return {
      ok: false,
      error: 'spreadsheet_not_configured',
      sizeCode: sizeCode,
      spreadsheetName: inventoryFileNameForSize(sizeCode),
    };
  }

  var sheet = getScanSheet(ss);
  if (!sheet) {
    return {
      ok: false,
      error: 'tab_not_found',
      tabName: SCAN_TAB_NAME,
      spreadsheetName: ss.getName(),
    };
  }

  var brand = params.brand ? String(params.brand) : '';
  var productName = params.productName ? String(params.productName) : '';

  sheet.appendRow([new Date(), barcode, brand, productName, '']);

  return {
    ok: true,
    sizeCode: sizeCode,
    barcode: barcode,
    tabName: sheet.getName(),
    spreadsheetName: ss.getName(),
  };
}

function doGet(e) {
  try {
    var params = e && e.parameter ? e.parameter : {};
    assertApiKey(params);

    if (params.action === 'health') {
      return jsonResponse(healthCheck());
    }

    if (params.action === 'register') {
      return jsonResponse(registerBarcode(params));
    }

    return jsonResponse(findBarcode(params.barcode));
  } catch (err) {
    return jsonResponse({
      found: false,
      ok: false,
      error: err.message || String(err),
    });
  }
}

function doPost(e) {
  try {
    var params = e && e.parameter ? e.parameter : {};
    assertApiKey(params);
    var body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
    var merged = {};
    for (var k in params) {
      merged[k] = params[k];
    }
    for (var j in body) {
      merged[j] = body[j];
    }

    if (merged.action === 'register' || merged.sizeCode) {
      return jsonResponse(registerBarcode(merged));
    }
    return jsonResponse(findBarcode(merged.barcode));
  } catch (err) {
    return jsonResponse({
      found: false,
      ok: false,
      error: err.message || String(err),
    });
  }
}

/**
 * Run this FIRST after adding a new size ID.
 * Allow access when prompted (needs permission to open other workbooks).
 */
function runRequestAuthorization() {
  var codes = configuredSizeCodes();
  Logger.log('Configured sizes: ' + codes.join(', '));
  for (var i = 0; i < codes.length; i++) {
    var code = codes[i];
    var ss = openInventorySpreadsheet(code);
    if (!ss) {
      Logger.log('Size ' + code + ': FAILED to open');
      continue;
    }
    var detected = sizeCodeFromWorkbookName(ss.getName());
    var sheet = getScanSheet(ss);
    Logger.log(
      'Size ' +
        code +
        ': "' +
        ss.getName() +
        '" id=' +
        ss.getId() +
        ' detected=' +
        (detected || '?') +
        ' tab=' +
        (sheet ? '"' + sheet.getName() + '" OK (' + sheet.getLastRow() + ' rows)' : 'MISSING'),
    );
  }
  Logger.log('Authorization OK.');
}

/** Run from editor (▶) — check View → Executions / Logs. */
function runTestLookup() {
  var samples = {
    A: '910001033585',
    B: '810091780732',
    C: '854349008117',
    D: '73214001606',
    H: '70796600340',
    I: '4099100044683',
  };
  var codes = Object.keys(samples);
  for (var i = 0; i < codes.length; i++) {
    var code = codes[i];
    var barcode = samples[code];
    Logger.log(
      'lookup ' + code + ' ' + barcode + ': ' + JSON.stringify(findBarcode(barcode)),
    );
  }
}

/** Lists every configured workbook and tab status. */
function runTestListTabs() {
  var report = healthCheck();
  Logger.log(JSON.stringify(report, null, 2));
}
