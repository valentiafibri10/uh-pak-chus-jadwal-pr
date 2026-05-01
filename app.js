/**
 * app.js — Jadwal PR Sekolah
 * Mengelola form input, validasi, pengiriman ke Google Apps Script,
 * dan tampilan daftar PR dengan filter & highlight deadline.
 */

// ============================================================
// KONFIGURASI — Ganti URL ini dengan Web App URL dari Apps Script
// ============================================================
const CONFIG = {
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbyM_obG8d1SMbdaTOiHS9ts5hFRTSIn4bC9wMq8whRALC17ZXwm-hoJH540vrgHU-CcxQ/exec",
  DEADLINE_WARNING_DAYS: 3, // highlight jika deadline ≤ N hari lagi
};

// ============================================================
// STATE
// ============================================================
let prList = []; // data lokal (dari spreadsheet atau input baru)

// ============================================================
// DOM REFERENCES
// ============================================================
const form          = document.getElementById("prForm");
const btnSubmit     = document.getElementById("btnSubmit");
const btnText       = document.getElementById("btnText");
const btnLoader     = document.getElementById("btnLoader");
const alertBox      = document.getElementById("alertBox");
const prTableBody   = document.getElementById("prTableBody");
const filterMapel   = document.getElementById("filterMapel");
const btnRefresh    = document.getElementById("btnRefresh");
const tableInfo     = document.getElementById("tableInfo");

// ============================================================
// INIT
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  setDefaultDates();
  loadFromStorage();
  renderTable();

  form.addEventListener("submit", handleSubmit);
  filterMapel.addEventListener("change", renderTable);
  btnRefresh.addEventListener("click", fetchFromSheet);
});

// ============================================================
// SET DEFAULT DATES
// ============================================================
function setDefaultDates() {
  const today = formatDateInput(new Date());
  document.getElementById("tanggalDiberikan").value = today;
}

// ============================================================
// VALIDASI FORM
// ============================================================
const REQUIRED_FIELDS = [
  { id: "namaSiswa",       label: "Nama Siswa" },
  { id: "mataPelajaran",   label: "Mata Pelajaran" },
  { id: "judulPR",         label: "Judul PR" },
  { id: "tanggalDiberikan",label: "Tanggal Diberikan" },
  { id: "deadline",        label: "Deadline" },
  { id: "status",          label: "Status" },
];

function validateForm() {
  let valid = true;

  REQUIRED_FIELDS.forEach(({ id, label }) => {
    const el  = document.getElementById(id);
    const err = document.getElementById(`err-${id}`);
    const val = el.value.trim();

    if (!val) {
      showFieldError(el, err, `${label} wajib diisi.`);
      valid = false;
    } else {
      clearFieldError(el, err);
    }
  });

  // Validasi: deadline tidak boleh sebelum tanggal diberikan
  const tglEl       = document.getElementById("tanggalDiberikan");
  const deadlineEl  = document.getElementById("deadline");
  const errDeadline = document.getElementById("err-deadline");

  if (tglEl.value && deadlineEl.value && deadlineEl.value < tglEl.value) {
    showFieldError(deadlineEl, errDeadline, "Deadline tidak boleh sebelum tanggal diberikan.");
    valid = false;
  }

  return valid;
}

function showFieldError(el, errEl, msg) {
  el.classList.add("invalid");
  if (errEl) errEl.textContent = msg;
}

function clearFieldError(el, errEl) {
  el.classList.remove("invalid");
  if (errEl) errEl.textContent = "";
}

function clearAllErrors() {
  REQUIRED_FIELDS.forEach(({ id }) => {
    const el  = document.getElementById(id);
    const err = document.getElementById(`err-${id}`);
    clearFieldError(el, err);
  });
}

// ============================================================
// HANDLE SUBMIT
// ============================================================
async function handleSubmit(e) {
  e.preventDefault();
  hideAlert();
  clearAllErrors();

  if (!validateForm()) return;

  const data = collectFormData();

  setLoading(true);

  try {
    await sendToAppsScript(data);
    showAlert("✅ PR berhasil disimpan ke Spreadsheet!", "success");
    addToLocalList(data);
    renderTable();
    saveToStorage();
    form.reset();
    setDefaultDates();
    clearAllErrors();
  } catch (err) {
    console.error("Gagal kirim data:", err);
    showAlert("❌ Gagal menyimpan PR. Periksa koneksi atau URL Apps Script.", "error");
  } finally {
    setLoading(false);
  }
}

// ============================================================
// COLLECT FORM DATA
// ============================================================
function collectFormData() {
  return {
    namaSiswa:        document.getElementById("namaSiswa").value.trim(),
    mataPelajaran:    document.getElementById("mataPelajaran").value,
    judulPR:          document.getElementById("judulPR").value.trim(),
    guru:             document.getElementById("guru").value.trim() || "-",
    tanggalDiberikan: document.getElementById("tanggalDiberikan").value,
    deadline:         document.getElementById("deadline").value,
    status:           document.getElementById("status").value,
    timestamp:        new Date().toISOString(),
  };
}

// ============================================================
// KIRIM KE APPS SCRIPT
// ============================================================
async function sendToAppsScript(data) {
  // Jika URL belum dikonfigurasi, simulasikan sukses (mode demo)
  if (CONFIG.APPS_SCRIPT_URL.includes("GANTI_DENGAN_URL")) {
    console.warn("⚠️ Mode Demo: URL Apps Script belum dikonfigurasi.");
    return;
  }

  /**
   * PENTING — Kenapa pakai URLSearchParams + no-cors?
   *
   * Google Apps Script Web App tidak mengembalikan CORS header
   * untuk request dari domain lain (file:// atau domain berbeda).
   * Solusinya:
   *   1. mode: "no-cors"  → browser tidak blokir request
   *   2. body: URLSearchParams → Content-Type otomatis
   *      "application/x-www-form-urlencoded" (simple request,
   *      tidak trigger preflight OPTIONS yang diblokir Apps Script)
   *   3. Data JSON dikirim sebagai value dari key "data"
   *      lalu di-parse di Apps Script via e.parameter.data
   */
  await fetch(CONFIG.APPS_SCRIPT_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: JSON.stringify(data) }),
  });

  // Dengan no-cors, response selalu "opaque" — tidak bisa dicek statusnya.
  // Anggap sukses jika fetch tidak throw error.
}

// ============================================================
// LOCAL DATA MANAGEMENT
// ============================================================
function addToLocalList(data) {
  prList.unshift({ ...data, no: prList.length + 1 });
  // Re-number
  prList.forEach((item, i) => { item.no = i + 1; });
}

function saveToStorage() {
  try {
    localStorage.setItem("prList", JSON.stringify(prList));
  } catch (_) { /* storage penuh, abaikan */ }
}

function loadFromStorage() {
  try {
    const saved = localStorage.getItem("prList");
    if (saved) prList = JSON.parse(saved);
  } catch (_) {
    prList = [];
  }
}

// ============================================================
// FETCH DATA DARI SPREADSHEET (GET)
// ============================================================
async function fetchFromSheet() {
  if (CONFIG.APPS_SCRIPT_URL.includes("GANTI_DENGAN_URL")) {
    showAlert("ℹ️ Mode Demo aktif. Konfigurasi URL Apps Script untuk sinkronisasi.", "error");
    return;
  }

  btnRefresh.textContent = "⏳";
  btnRefresh.disabled = true;

  try {
    const res  = await fetch(CONFIG.APPS_SCRIPT_URL);
    const json = await res.json();

    if (json.data && Array.isArray(json.data)) {
      prList = json.data.map((row, i) => ({
        no:               i + 1,
        namaSiswa:        row[0] || "",
        mataPelajaran:    row[1] || "",
        judulPR:          row[2] || "",
        guru:             row[3] || "-",
        tanggalDiberikan: row[4] || "",
        deadline:         row[5] || "",
        status:           row[6] || "",
        timestamp:        row[7] || "",
      }));
      saveToStorage();
      renderTable();
      showAlert(`✅ Data berhasil dimuat (${prList.length} PR).`, "success");
    }
  } catch (err) {
    console.error("Gagal fetch data:", err);
    showAlert("❌ Gagal memuat data dari Spreadsheet.", "error");
  } finally {
    btnRefresh.textContent = "🔄";
    btnRefresh.disabled = false;
  }
}

// ============================================================
// RENDER TABLE
// ============================================================
function renderTable() {
  const filterVal = filterMapel.value;
  const today     = new Date();
  today.setHours(0, 0, 0, 0);

  const filtered = filterVal
    ? prList.filter(p => p.mataPelajaran === filterVal)
    : [...prList];

  if (filtered.length === 0) {
    prTableBody.innerHTML = `
      <tr>
        <td colspan="8" class="empty-state">
          <div class="empty-icon">📭</div>
          <p>${filterVal ? `Tidak ada PR untuk ${filterVal}.` : "Belum ada data PR. Tambahkan PR pertama kamu!"}</p>
        </td>
      </tr>`;
    tableInfo.textContent = "";
    return;
  }

  // Sort: deadline terdekat dulu, lalu status belum/proses duluan
  const sorted = [...filtered].sort((a, b) => {
    const da = new Date(a.deadline);
    const db = new Date(b.deadline);
    return da - db;
  });

  prTableBody.innerHTML = sorted.map((pr, i) => {
    const deadlineDate = new Date(pr.deadline);
    deadlineDate.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((deadlineDate - today) / (1000 * 60 * 60 * 24));
    const isUrgent = diffDays <= CONFIG.DEADLINE_WARNING_DAYS && diffDays >= 0 && pr.status !== "Selesai";
    const isPast   = diffDays < 0 && pr.status !== "Selesai";

    const rowClass = isUrgent || isPast ? "row-urgent" : "";

    const deadlineDisplay = formatDateDisplay(pr.deadline);
    const tglDisplay      = formatDateDisplay(pr.tanggalDiberikan);

    let deadlineLabel = deadlineDisplay;
    if (isPast)   deadlineLabel += ` <span class="badge badge-urgent">Terlambat</span>`;
    else if (isUrgent) deadlineLabel += ` <span class="badge badge-urgent">⚠ ${diffDays}h lagi</span>`;

    return `
      <tr class="${rowClass}">
        <td>${i + 1}</td>
        <td>${escapeHtml(pr.namaSiswa)}</td>
        <td>${escapeHtml(pr.mataPelajaran)}</td>
        <td>${escapeHtml(pr.judulPR)}</td>
        <td>${escapeHtml(pr.guru)}</td>
        <td>${tglDisplay}</td>
        <td>${deadlineLabel}</td>
        <td>${statusBadge(pr.status)}</td>
      </tr>`;
  }).join("");

  const urgentCount = sorted.filter(p => {
    const d = new Date(p.deadline);
    d.setHours(0,0,0,0);
    const diff = Math.ceil((d - today) / (1000*60*60*24));
    return diff <= CONFIG.DEADLINE_WARNING_DAYS && diff >= 0 && p.status !== "Selesai";
  }).length;

  tableInfo.textContent = `Menampilkan ${sorted.length} PR${urgentCount > 0 ? ` · ⚠ ${urgentCount} deadline dekat` : ""}`;
}

// ============================================================
// STATUS BADGE
// ============================================================
function statusBadge(status) {
  const map = {
    "Belum":  `<span class="badge badge-belum">Belum</span>`,
    "Proses": `<span class="badge badge-proses">Proses</span>`,
    "Selesai":`<span class="badge badge-selesai">Selesai</span>`,
  };
  return map[status] || `<span class="badge">${escapeHtml(status)}</span>`;
}

// ============================================================
// UI HELPERS
// ============================================================
function setLoading(isLoading) {
  btnSubmit.disabled = isLoading;
  btnText.classList.toggle("hidden", isLoading);
  btnLoader.classList.toggle("hidden", !isLoading);
}

function showAlert(msg, type) {
  alertBox.className = `alert alert-${type}`;
  alertBox.innerHTML = msg;
  alertBox.classList.remove("hidden");

  // Auto-hide setelah 5 detik
  clearTimeout(alertBox._timer);
  alertBox._timer = setTimeout(hideAlert, 5000);
}

function hideAlert() {
  alertBox.classList.add("hidden");
}

// ============================================================
// DATE HELPERS
// ============================================================
function formatDateInput(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDateDisplay(dateStr) {
  if (!dateStr) return "-";
  const [y, m, d] = dateStr.split("-");
  const months = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
  return `${parseInt(d)} ${months[parseInt(m) - 1]} ${y}`;
}

// ============================================================
// SECURITY HELPER
// ============================================================
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
