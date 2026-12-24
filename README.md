# 26. SmartEdu One (Platform Sekolah & Evaluasi Terpadu) — Panduan Pemasangan & Deploy Multi-Device

Aplikasi sekolah terpadu yang menggabungkan **SmartEdu Enterprise** (Administrasi Guru, AI Perangkat Ajar, Bank Soal, CBT Online, Buku Nilai, Rapor & Leger) dan **Koreksi LJK OMR** (Pindai Foto/Galeri Offline, Katrol, Analisis KR-20, Remedial, Cetak Template LJK) ke dalam satu aplikasi **PWA Multi-Device**.

---

## A. Struktur Berkas Penting

- **Untuk Hosting HTTPS (GitHub Pages / Cloudflare Pages / Netlify):**
  Unggah seluruh isi folder **`dist-pwa/`** (**17 berkas** siap pakai):
  - `.nojekyll`, `index.html` *(sudah membundel `src/app.css` & 10 modul `src/*.js` anti-404)*, `manifest.webmanifest`, `sw.js`
  - `assets/` (6 ikon PWA & logo sekolah/kabupaten)
  - `lib/` (7 pustaka PDF, Excel, Word, Chart, QRCode — 100% lokal agar jalan offline)
  *(Berkas sumber modular `src/` di root workspace digunakan untuk pengembangan lokal.)*
- **Untuk Backend Google Apps Script (`gas/`):**
  - `gas/setup.gs`, `gas/code.gs`, `gas/ljk-service.gs`
- **Versi Standalone Satu Berkas (tanpa hosting):**
  - `26.SmartEdu_offline.html` (juga tersimpan salinan di `offline/26.SmartEdu_offline.html`) — dapat langsung dibuka dengan Chrome/Edge atau ditempel ke `index.html` Google Apps Script.
- **Data Rujukan (`data/`):**
  - CSV daftar siswa, pengguna login, dan referensi template LJK.

---

## B. Langkah 1 — Pasang Backend di Google Apps Script (Sekali Saja)

1. Buka [script.google.com](https://script.google.com) dan buat project baru (mis. `26. SmartEdu One`).
   *(Atau buka Google Spreadsheet sekolah -> **Ekstensi > Apps Script**).*
2. Di editor Apps Script, buat 3 berkas skrip berikut:
   - `code` (salin seluruh isi `gas/code.gs`)
   - `setup` (salin seluruh isi `gas/setup.gs`)
   - `ljk-service` (salin seluruh isi `gas/ljk-service.gs`)
3. Simpan semua (`Ctrl+S`), pilih file `setup`, pilih fungsi **`setupDatabase`**, lalu klik **Run** (berikan izin akses Spreadsheet & Drive saat diminta).
4. *(Opsional untuk fitur AI Generator Soal & Modul Ajar)*: pilih fungsi `setGeminiApiKey` atau atur API Key Gemini nantinya di menu **Pengaturan Sistem** dalam aplikasi.
5. Klik **Deploy > New deployment > Type: Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` *(wajib agar PWA dan siswa CBT dapat terhubung)*
6. Salin **Web App URL** yang berakhiran `/exec`.
   - Login admin bawaan pertama kali: username **`admin`**, password **`admin123`** *(segera ubah setelah masuk)*.

---

## C. Langkah 2 — Pasang Frontend PWA di Hosting HTTPS (Gratis)

Agar aplikasi **bisa diinstal di iPhone/iPad (iOS), HP Android, Tablet, dan Laptop**, taruh berkas frontend di hosting `https://`:

### Opsi 1: GitHub Pages (Direkomendasikan)
1. Buat repository baru di GitHub (Public).
2. Unggah **semua isi folder `dist-pwa/`** (`.nojekyll`, `index.html`, `manifest.webmanifest`, `sw.js`, folder `assets/`, dan folder `lib/`).
3. Buka **Settings > Pages > Source: Deploy from a branch (`main` / `root`) > Save**.
4. Tunggu 1–2 menit hingga alamat `https://NAMAANDA.github.io/NAMA-REPO/` aktif.

### Opsi 2: Cloudflare Pages / Netlify
- Seret folder `dist-pwa/` ke dashboard Netlify / Cloudflare Pages.

### Menghubungkan PWA ke Server GAS:
- Buka alamat PWA Anda -> klik **Hubungkan Server GAS** -> tempel URL `/exec` dari Langkah B.
- **Trik Cepat untuk Guru:** Bagikan link `https://ALAMAT-PWA-ANDA/?gas=URL_EXEC_GAS` — URL server otomatis tersimpan di perangkat guru saat tautan dibuka!

---

## D. Langkah 3 — Instalasi di Semua Perangkat

- **HP / Tablet Android (Chrome):** Buka alamat PWA -> ketuk menu titik tiga -> **Pasang aplikasi** (*Install app*) -> ikon muncul di layar utama.
- **iPhone / iPad (iOS Safari):** Buka alamat PWA di **Safari** -> ketuk ikon **Bagikan (Share)** -> pilih **Tambahkan ke Layar Utama** (*Add to Home Screen*). *(Catatan: iOS mewajibkan browser Safari pada URL `https://`).*
- **Laptop / PC (Windows, Mac, Chromebook via Chrome/Edge):** Klik ikon **Pasang / Install** di ujung kanan bilah alamat URL.
- **Siswa Ujian CBT:** Cetak kartu peserta dari menu *Siswa & Peserta* — QR code otomatis mengarah ke `?mode=siswa&u=...&p=...`.

---

## E. Mode LJK Offline Tanpa Server & Cadangan PC

- Di layar login PWA, guru dapat langsung menekan **Buka Koreksi LJK Langsung (Offline)** untuk memindai LJK tanpa koneksi server/internet. Hasil tetap tersimpan aman di IndexedDB perangkat dan dapat diekspor ke PDF/Word/Excel atau disinkronkan saat online.
- Untuk PC tanpa hosting sama sekali (atau untuk ditempel langsung sebagai satu berkas di Google Apps Script), buka berkas `26.SmartEdu_offline.html` (atau salinannya `offline/26.SmartEdu_offline.html`) di Chrome/Edge. *(Catatan: berkas lokal `file://` tidak mendukung instalasi Home Screen iOS; untuk iPhone/iPad tetap gunakan versi PWA HTTPS pada Langkah C–D).*

---

## F. Memperbarui Aplikasi

1. Perbarui berkas di GitHub Pages / hosting Anda.
2. Pastikan nomor `VERSI` di `sw.js` naik tiap pembaruan (saat ini `smartedu26-v46`).
3. Jika ada pembaruan di `gas/*.gs`, jalankan ulang `setupDatabase()` (aman, tidak menghapus data lama) dan buat **New deployment** di Apps Script.
