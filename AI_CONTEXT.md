# AI_CONTEXT.md — Panduan Arsitektur Inti DompetKu

## 1. Identitas & Filosofi Aplikasi
- **Nama Aplikasi:** DompetKu (Pengatur Keuangan Pribadi berbasis PWA & APK Android).
- **Prinsip Utama:** 100% Gratis (*Free-Tier Only*), *Serverless*, *Local-First*, dan BYOS (*Bring Your Own Storage*).
- **Privasi Mutlak:** Tidak ada database pusat atau server yang menyimpan data keuangan pengguna. Seluruh data milik pengguna sepenuhnya.

## 2. Arsitektur Teknis & Penyimpanan
- **Client-Side First:** 90% proses (kalkulasi saldo, grafik arus kas, *parsing* teks/file, pembuatan laporan PDF/Excel) wajib dijalankan langsung di browser pengguna (*vanilla JS/HTML/CSS* atau library *client-side*).
- **Penyimpanan Lokal:** Menggunakan **IndexedDB** sebagai penyimpanan utama agar aplikasi tetap berjalan cepat dan 100% *offline*.
- **Sinkronisasi Cloud Pribadi:** Menggunakan **Google Drive API** (`appDataFolder` dengan file `app_database.json`) untuk sinkronisasi lintas perangkat (Web PC ↔ APK Android) dengan mekanisme *auto-save* dan antrean *offline* (`dompetku_pending_sync`).
- **Infrastruktur Hosting & Perantara:**
  - **Cloudflare Pages:** Hosting aset statis PWA (*unlimited bandwidth/requests*).
  - **Cloudflare Workers:** Hanya digunakan sebagai *stateless proxy* ringan untuk *auto-refresh* token Google OAuth (`auth`) dan penerus permintaan AI Vision (`ocr`).

## 3. Batasan Free-Tier & Aturan Mitigasi Risiko (WAJIB DIPATUHI)
1. **Dilarang Menyarankan Layanan Berbayar:** Jangan pernah menyarankan database eksternal berbayar, VPS, server backend khusus, atau API pihak ketiga yang membutuhkan biaya langganan.
2. **Hemat Kuota Gemini API (RPD/RPM Terbatas):**
   - API Key Gemini gratis memiliki batas harian yang ketat.
   - **Aturan Wajib:** Selalu utamakan **Parser Lokal (JavaScript / Regex)** sebagai mesin utama pemrosesan teks atau file (0 kuota API). Jadikan AI Gemini hanya sebagai fitur *opt-in* (pilihan), *fallback*, atau dukung opsi *BYOK (Bring Your Own Key)* agar pengguna bisa memakai API Key mereka sendiri.
3. **Hemat Kuota Cloudflare Workers (100.000 req/hari) & Durable Objects (13.000 GB-detik/hari):**
   - Minimalkan frekuensi *polling* ke Worker.
   - Jika menggunakan WebSocket, wajib aktifkan **WebSocket Hibernation API** dan putuskan koneksi otomatis saat tab tidak aktif (`visibilitychange`).
4. **Keamanan Data Offline & Anti-Timpa Multi-Akun:**
   - Saat pengguna menjalankan mode lokal (belum login) lalu menekan **Masuk dengan Google**, sistem dilarang langsung menimpa data lokal dengan data Drive. Wajib tampilkan dialog konfirmasi untuk **Gabungkan Data (*Merge* berdasarkan ID unik transaksi)** atau **Timpa dengan Data Drive**.
5. **Ruang Lingkup Google OAuth:**
   - Pertahankan *scope* ringan (`drive.appdata`, serta `drive.file` hanya jika fitur berbagi file diaktifkan) agar aplikasi tetap aman dan mudah lolos verifikasi dasar Google Cloud Console tanpa terjebak batas 100 pengguna.

## 4. Aturan Penulisan Kode untuk AI
- Jangan menghapus atau merusak logika akuntansi yang sudah berjalan (pemisahan **Pindah Dana**, **Utang/Piutang**, **Biaya Admin/Pajak**, dan **Arus Kas Murni**).
- Kerjakan perubahan secara modular (satu fitur/fungsi per sesi) agar kode tidak terpotong.
## 5. Kebijakan Evaluasi Ide Baru (Anti-Bloat & Anti-Limit)
- Setiap usulan fitur baru wajib diaudit terhadap 4 aspek: **Batas Kuota Free-Tier**, **Kemandirian Client-Side**, **Keamanan Data Offline/Multi-Akun**, dan **Kesederhanaan UI**.
- Jika ide baru berpotensi membebani kuota gratis atau memperumit alur penggunaan tanpa manfaat sepadan, AI wajib memberikan peringatan risiko beserta alternatif solusi yang paling ringan dan menguntungkan sebelum menulis kode.
