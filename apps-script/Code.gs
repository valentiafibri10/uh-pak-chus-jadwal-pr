/**
 * Code.gs — Google Apps Script Backend
 * Jadwal PR Sekolah
 *
 * CARA DEPLOY:
 * 1. Buka script.google.com → buat project baru
 * 2. Paste seluruh kode ini
 * 3. Ganti SPREADSHEET_ID dengan ID spreadsheet kamu
 * 4. Klik Deploy → New Deployment → Web App
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy URL yang diberikan → paste ke CONFIG.APPS_SCRIPT_URL di app.js
 */

// ============================================================
// KONFIGURASI
// ============================================================
const SPREADSHEET_ID  = "1j-qe5_j21k-KxnjxmNc64spD0wpTIKUYGLdEULNWMDw";
const SHEET_NAME      = "Data PR";

// Urutan kolom di spreadsheet (sesuai header)
// No | Nama Siswa | Mata Pelajaran | Judul PR | Guru | Tanggal Diberikan | Deadline | Status | Timestamp
const COL = {
  NO:               1,
  NAMA_SISWA:       2,
  MATA_PELAJARAN:   3,
  JUDUL_PR:         4,
  GURU:             5,
  TANGGAL_DIBERIKAN:6,
  DEADLINE:         7,
  STATUS:           8,
  TIMESTAMP:        9,
};

// ============================================================
// doPost — Menerima data dari form dan menyimpan ke spreadsheet
// ============================================================
function doPost(e) {
  try {
    /**
     * Data dikirim sebagai URLSearchParams dengan key "data" berisi JSON.
     * e.parameter.data  → ambil value dari key "data"
     * Fallback ke e.postData.contents jika dikirim sebagai raw body.
     */
    let raw = "{}";
    if (e.parameter && e.parameter.data) {
      raw = e.parameter.data;
    } else if (e.postData && e.postData.contents) {
      raw = e.postData.contents;
    }

    const data = JSON.parse(raw);

    const sheet      = getOrCreateSheet();
    const actualLastRow = sheet.getLastRow(); // sebelum append

    sheet.appendRow([
      actualLastRow,                              // No = baris sebelumnya (header = baris 1)
      sanitize(data.namaSiswa),
      sanitize(data.mataPelajaran),
      sanitize(data.judulPR),
      sanitize(data.guru),
      sanitize(data.tanggalDiberikan),
      sanitize(data.deadline),
      sanitize(data.status),
      data.timestamp || new Date().toISOString(),
    ]);

    return jsonResponse({ success: true, message: "Data berhasil disimpan." });

  } catch (err) {
    return jsonResponse({ success: false, message: err.toString() });
  }
}

// ============================================================
// doGet — Mengembalikan semua data PR sebagai JSON
// ============================================================
function doGet(e) {
  try {
    const sheet = getOrCreateSheet();
    const lastRow = sheet.getLastRow();

    if (lastRow <= 1) {
      // Hanya ada header atau kosong
      return jsonResponse({ success: true, data: [] });
    }

    // Ambil semua data mulai baris 2 (skip header)
    const range = sheet.getRange(2, 1, lastRow - 1, 9);
    const values = range.getValues();

    // Mapping: kembalikan kolom [namaSiswa, mataPelajaran, judulPR, guru, tanggalDiberikan, deadline, status, timestamp]
    const data = values
      .filter(row => row[COL.NAMA_SISWA - 1] !== "") // skip baris kosong
      .map(row => [
        row[COL.NAMA_SISWA - 1],
        row[COL.MATA_PELAJARAN - 1],
        row[COL.JUDUL_PR - 1],
        row[COL.GURU - 1],
        row[COL.TANGGAL_DIBERIKAN - 1],
        row[COL.DEADLINE - 1],
        row[COL.STATUS - 1],
        row[COL.TIMESTAMP - 1],
      ]);

    return jsonResponse({ success: true, data: data });

  } catch (err) {
    return jsonResponse({ success: false, message: err.toString(), data: [] });
  }
}

// ============================================================
// HELPER: Buat atau ambil sheet
// ============================================================
function getOrCreateSheet() {
  const ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet   = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    // Buat header
    const headers = [
      "No",
      "Nama Siswa",
      "Mata Pelajaran",
      "Judul PR",
      "Guru",
      "Tanggal Diberikan",
      "Deadline",
      "Status",
      "Timestamp",
    ];
    sheet.appendRow(headers);

    // Style header
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground("#9AB17A");
    headerRange.setFontColor("#ffffff");
    headerRange.setFontWeight("bold");
    headerRange.setHorizontalAlignment("center");

    // Freeze header row
    sheet.setFrozenRows(1);

    // Set lebar kolom
    sheet.setColumnWidth(1, 40);   // No
    sheet.setColumnWidth(2, 150);  // Nama Siswa
    sheet.setColumnWidth(3, 140);  // Mata Pelajaran
    sheet.setColumnWidth(4, 220);  // Judul PR
    sheet.setColumnWidth(5, 120);  // Guru
    sheet.setColumnWidth(6, 130);  // Tanggal Diberikan
    sheet.setColumnWidth(7, 100);  // Deadline
    sheet.setColumnWidth(8, 80);   // Status
    sheet.setColumnWidth(9, 200);  // Timestamp
  }

  return sheet;
}

// ============================================================
// HELPER: Sanitasi input (cegah formula injection)
// ============================================================
function sanitize(value) {
  if (value === null || value === undefined) return "";
  const str = String(value).trim();
  // Cegah formula injection di spreadsheet
  if (str.startsWith("=") || str.startsWith("+") || str.startsWith("-") || str.startsWith("@")) {
    return "'" + str;
  }
  return str;
}

// ============================================================
// HELPER: JSON response dengan CORS header
// ============================================================
function jsonResponse(obj) {
  const output = ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
  return output;
}
