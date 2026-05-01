# 📚 Jadwal PR Sekolah

Website penjadwalan PR (Pekerjaan Rumah) berbasis HTML, CSS, dan JavaScript dengan integrasi Google Spreadsheet via Google Apps Script.

---

## 🎨 Color Palette

| Warna | Hex | Penggunaan |
|-------|-----|------------|
| Primary | `#9AB17A` | Header, tombol, aksen utama |
| Secondary | `#C3CC9B` | Border, elemen sekunder |
| Section BG | `#E4DFB5` | Background section, footer |
| Main BG | `#FBE8CE` | Background halaman utama |

---

## 📁 Struktur File

```
├── index.html          → Struktur halaman utama
├── style.css           → Styling sesuai color palette
├── app.js              → Logic form, validasi, fetch API
├── apps-script/
│   └── Code.gs         → Backend Google Apps Script
└── README.md           → Dokumentasi ini
```

---

## 🚀 Cara Setup

### 1. Setup Google Spreadsheet

1. Buka [Google Sheets](https://sheets.google.com) → buat spreadsheet baru
2. Catat **ID spreadsheet** dari URL:
   ```
   https://docs.google.com/spreadsheets/d/[SPREADSHEET_ID]/edit
   ```

### 2. Deploy Google Apps Script

1. Buka [script.google.com](https://script.google.com) → **New Project**
2. Hapus kode default, paste seluruh isi `apps-script/Code.gs`
3. Ganti `SPREADSHEET_ID` dengan ID spreadsheet kamu:
   ```javascript
   const SPREADSHEET_ID = "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms";
   ```
4. Klik **Deploy** → **New Deployment**
   - Type: **Web App**
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Klik **Deploy** → **Authorize** → Copy URL yang muncul

### 3. Konfigurasi app.js

Buka `app.js`, ganti URL di bagian CONFIG:

```javascript
const CONFIG = {
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/PASTE_URL_KAMU_DISINI/exec",
  DEADLINE_WARNING_DAYS: 3,
};
```

### 4. Buka Website

Buka `index.html` di browser — selesai! 🎉

---

## ✨ Fitur

- **Form Input PR** dengan validasi lengkap
- **Simpan ke Google Spreadsheet** otomatis via Apps Script
- **Daftar PR** dengan tabel terstruktur
- **Filter** berdasarkan mata pelajaran
- **Highlight deadline** — warning jika ≤ 3 hari lagi
- **Status badge** berwarna (Belum/Proses/Selesai)
- **Mode Demo** — bisa digunakan tanpa Apps Script (data tersimpan lokal)
- **Responsive** — tampil baik di mobile & desktop

---

## 🔧 Mode Demo

Jika URL Apps Script belum dikonfigurasi, website berjalan dalam **Mode Demo**:
- Data tersimpan di `localStorage` browser
- Form tetap bisa digunakan
- Tabel tetap menampilkan data

---

## 📊 Struktur Spreadsheet

| Kolom | Header | Keterangan |
|-------|--------|------------|
| A | No | Nomor urut otomatis |
| B | Nama Siswa | Nama lengkap siswa |
| C | Mata Pelajaran | Mapel terkait |
| D | Judul PR | Deskripsi tugas |
| E | Guru | Nama guru (opsional) |
| F | Tanggal Diberikan | Format YYYY-MM-DD |
| G | Deadline | Format YYYY-MM-DD |
| H | Status | Belum / Proses / Selesai |
| I | Timestamp | Waktu input (ISO 8601) |
