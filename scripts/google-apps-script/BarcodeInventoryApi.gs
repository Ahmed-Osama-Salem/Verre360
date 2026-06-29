/**
 * Verre 360 — Barcode inventory API (Google Apps Script)
 *
 * IMPORTANT: Create this script from INSIDE each inventory workbook:
 *   Open "Inventory Size A No Product" → Extensions → Apps Script → paste code
 *
 * @OnlyCurrentDoc = only accesses THIS spreadsheet (simpler/safer authorization).
 * One deployment per size workbook. Same code, different bound file.
 *
 * Tab inside each file: "Scan to Sheets"
 * Columns: A Timestamp | B Barcode | C Brand | D Product | E extra
 *
 * SETUP:
 *   1. Extensions → Apps Script (from the inventory workbook, not script.google.com)
 *   2. Paste this code, save, name project "Verre360 Barcode API"
 *   3. Run runRequestAuthorization → Allow (see note below on "unverified app")
 *   4. Run runTestLookup — should log found:true
 *   5. Deploy → Web app → Execute as: Me | Who has access: Anyone
 *
 * "Google hasn't verified this app" — normal for private Apps Script. Safe if you
 * trust the owner (alainasgorka@gmail.com): Advanced → Go to … (unsafe) → Allow.
 *
 * GET  …/exec?barcode=688267125201
 * GET  …/exec?action=register&barcode=…&sizeCode=A&brand=…&productName=…
 */

/** @OnlyCurrentDoc */

var SIZE_CODES = ['A', 'B', 'C', 'D', 'E', 'H', 'I', 'J'];

/** Data tab inside every inventory spreadsheet file. */
var SCAN_TAB_NAME = 'Scan to Sheets';

/**
 * Optional reference IDs (not used for openById — script is bound to one file).
 * Size is detected from the workbook title: "Inventory Size A No Product".
 */
var SPREADSHEET_BY_SIZE = {
  A: '1pYdpGAbxDsci4OguBtpY5QTKFFXflUc46gwWnbDw24M',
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
  var digits = s.replace(/\D/g, '');
  if (digits.length === 12) {
    return '0' + digits;
  }
  return digits;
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
  var brand = row[COL.BRAND] ? String(row[COL.BRAND]).trim() : '';
  if (brand.indexOf('API Error') === 0) {
    return false;
  }
  var barcode = normalizeBarcode(row[COL.BARCODE]);
  return barcode.length >= 8;
}

function sizeCodeFromWorkbookName(name) {
  var match = String(name).match(/Inventory Size ([ABCDEHIJ])/i);
  return match ? match[1].toUpperCase() : null;
}

function getBoundInventorySpreadsheet() {
  try {
    return SpreadsheetApp.getActiveSpreadsheet();
  } catch (err) {
    Logger.log('getActiveSpreadsheet failed: ' + err);
    return null;
  }
}

function openInventorySpreadsheet(sizeCode) {
  var ss = getBoundInventorySpreadsheet();
  if (!ss) {
    return null;
  }
  var boundSize = sizeCodeFromWorkbookName(ss.getName());
  if (boundSize === sizeCode) {
    return ss;
  }
  var expectedId = SPREADSHEET_BY_SIZE[sizeCode];
  if (expectedId && ss.getId() === expectedId) {
    return ss;
  }
  return null;
}

function inventoryFileNameForSize(sizeCode) {
  return 'Inventory Size ' + sizeCode + ' No Product';
}

function findBarcodeInSpreadsheet(ss, sizeCode, queryBarcode) {
  var sheet = ss.getSheetByName(SCAN_TAB_NAME);
  if (!sheet) {
    return null;
  }
  var values = sheet.getDataRange().getValues();
  // Sheet has no header row — data starts on row 1 (index 0).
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
      brand: values[row][COL.BRAND] ? String(values[row][COL.BRAND]).trim() : '',
      productName: values[row][COL.PRODUCT]
        ? String(values[row][COL.PRODUCT]).trim()
        : '',
      tabName: SCAN_TAB_NAME,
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
  var ss = getBoundInventorySpreadsheet();
  if (!ss) {
    return {
      ok: false,
      error: 'Script must be bound to an inventory workbook (Extensions → Apps Script from the sheet file).',
    };
  }

  var boundSize = sizeCodeFromWorkbookName(ss.getName());
  var sheet = ss.getSheetByName(SCAN_TAB_NAME);
  return {
    ok: true,
    spreadsheetName: ss.getName(),
    sizeCode: boundSize,
    tabFound: !!sheet,
    tabName: SCAN_TAB_NAME,
    rowCount: sheet ? sheet.getLastRow() : 0,
  };
}

function findBarcode(barcode) {
  var normalized = normalizeBarcode(barcode);
  if (!normalized) {
    return { found: false, error: 'missing_barcode' };
  }

  var ss = getBoundInventorySpreadsheet();
  if (!ss) {
    return { found: false, barcode: normalized, error: 'no_bound_spreadsheet' };
  }

  var boundSize = sizeCodeFromWorkbookName(ss.getName());
  if (boundSize) {
    var hit = findBarcodeInSpreadsheet(ss, boundSize, barcode);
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

  var sheet = ss.getSheetByName(SCAN_TAB_NAME);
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
    tabName: SCAN_TAB_NAME,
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
 * Run this FIRST. Uses only the bound workbook — no openById.
 * If you see "Google hasn't verified this app": Advanced → Go to project (unsafe) → Allow.
 */
function runRequestAuthorization() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Logger.log('Bound to: "' + ss.getName() + '" id=' + ss.getId());
  var boundSize = sizeCodeFromWorkbookName(ss.getName());
  Logger.log('Detected lid size: ' + (boundSize || 'UNKNOWN — rename file to "Inventory Size X No Product"'));
  var sheet = ss.getSheetByName(SCAN_TAB_NAME);
  Logger.log('Tab "' + SCAN_TAB_NAME + '": ' + (sheet ? 'OK (' + sheet.getLastRow() + ' rows)' : 'MISSING'));
  Logger.log('Authorization OK.');
}

/** Run from editor (▶) — check View → Executions / Logs. */
function runTestLookup() {
  var sample = '688267125201';
  var result = findBarcode(sample);
  Logger.log('lookup ' + sample + ': ' + JSON.stringify(result));
}

/** Lists bound workbook and tab status. */
function runTestListTabs() {
  var ss = getBoundInventorySpreadsheet();
  if (!ss) {
    Logger.log('No bound spreadsheet. Open this script from Extensions → Apps Script inside the inventory file.');
    return;
  }
  var boundSize = sizeCodeFromWorkbookName(ss.getName());
  var sheet = ss.getSheetByName(SCAN_TAB_NAME);
  Logger.log(
    'Size ' +
      (boundSize || '?') +
      ' "' +
      ss.getName() +
      '": tab "' +
      SCAN_TAB_NAME +
      '" ' +
      (sheet ? 'OK' : 'MISSING'),
  );
}
