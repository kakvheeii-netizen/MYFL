# AI_CONTEXT.md — Panduan Arsitektur & Skema Gratis DompetKu

## 1. Identitas & Filosofi Aplikasi
- **Nama Aplikasi:** DompetKu (Pengatur Keuangan Pribadi berbasis PWA & APK Android).
- **Prinsip Utama:** 100% Gratis (*Free-Tier Only*), *Serverless*, *Local-First*, dan BYOS (*Bring Your Own Storage*).
- **Privasi Mutlak:** Tidak ada database pusat atau server yang menyimpan data keuangan pengguna. Seluruh data sepenuhnya berada di perangkat dan akun pribadi pengguna.

## 2. Arsitektur Teknis & Skema Penyimpanan
- **Client-Side First:** 90% proses (kalkulasi saldo, grafik arus kas, *parsing* teks/file, analisis lokal, ekspor dokumen) wajib dijalankan langsung di sisi browser pengguna (*vanilla JS/HTML/CSS* dan library *client-side*).
- **Penyimpanan Lokal Utama:** Menggunakan **IndexedDB** agar aplikasi berjalan instan, mendukung Mode Lokal tanpa akun, dan berfungsi penuh saat *offline* (dengan mekanisme antrean sinkronisasi).
- **Sinkronisasi Cloud Pribadi (`appDataFolder`):**
  - Menggunakan Google Drive API pribadi pengguna dengan *scope* `drive.appdata`.
  - Sinkronisasi antar perangkat mengandalkan pengecekan metadata ringan (`modifiedTime` / `md5Checksum`) langsung ke Google Drive API dari browser agar hemat kuota server perantara.
- **Penyimpanan Kolaborasi (`drive.file`):**
  - Menggunakan izin bertahap (*incremental scope*) `drive.file` khusus untuk file bersama di Google Drive reguler dengan mekanisme penggabungan data (*merge*) berbasis ID unik dan waktu ubah (`updatedAt`).
- **Infrastruktur Cloudflare:**
  - **Cloudflare Pages:** Hosting aset statis PWA (*unlimited bandwidth/requests*).
  - **Cloudflare Workers:** Hanya digunakan sebagai *stateless proxy* ringan (tanpa menyimpan data) untuk *auto-refresh* token Google OAuth (`auth`) dan penerus permintaan AI (`ocr`).

## 3. Batasan Free-Tier & Aturan Mitigasi Risiko (WAJIB DIPATUHI)
1. **Dilarang Menyarankan Layanan Berbayar:** Jangan pernah menyarankan database eksternal berbayar, VPS, server backend khusus, atau layanan API berlangganan.
2. **Hemat Kuota Gemini API (RPD/RPM Terbatas):**
   - Selalu utamakan **Parser Lokal (JavaScript / Regex)** sebagai mesin utama pemrosesan teks atau file (0 kuota API).
   - Jadikan AI Gemini hanya sebagai opsi tambahan (*opt-in*), *fallback*, atau dukung opsi *BYOK (Bring Your Own Key)*.
3. **Hemat Kuota Cloudflare Workers (100.000 req/hari) & Durable Objects (13.000 GB-detik/hari):**
   - Minimalkan *request* ke Worker dengan memaksimalkan pemanggilan Google Drive API langsung dari klien.
   - Jika menggunakan WebSocket, wajib aktifkan **WebSocket Hibernation API** dan putuskan koneksi saat tab tidak aktif (`visibilitychange`).
4. **Perlindungan Data Offline & Multi-Akun:**
   - Setiap perpindahan dari Mode Lokal (belum login) ke akun Google wajib dilindungi dialog konfirmasi **Gabungkan Data (*Merge*) vs Timpa** agar data lokal tidak hilang.
5. **Ruang Lingkup Google OAuth:**
   - Pertahankan *scope* seminimal mungkin (`drive.appdata` dan `drive.file` *incremental*) agar aplikasi tetap aman dan mudah lolos verifikasi dasar Google Cloud Console.

## 4. Kebijakan Evaluasi Ide Baru (Guardrail Anti-Bloat & Anti-Limit)
- Setiap kali ada usulan fitur baru lewat *prompt*, audit terlebih dahulu terhadap 4 aspek: **Batas Kuota Free-Tier**, **Kemandirian Client-Side**, **Keamanan Data Offline/Multi-Akun**, dan **Kesederhanaan UI**.
- Jika ide baru berpotensi melanggar prinsip gratis, menghabiskan kuota harian, atau memperumit alur penggunaan tanpa manfaat sepadan, berikan blok peringatan **⚠️ PERINGATAN ARSITEKTUR** beserta **💡 SOLUSI PALING MENGUNTUNGKAN** dan tunggu persetujuan sebelum menulis kode.

## 5. Aturan Penulisan Kode & Audit Pasca-Pembaruan
- Pertahankan integritas logika akuntansi inti (pemisahan arus kas murni, pindah dana, utang/piutang, dan biaya admin/pajak).
- **Eksekusi Langsung Keseluruhan (Hemat Kuota):** Kerjakan seluruh perubahan, perbaikan, atau daftar tugas yang diminta secara langsung dan menyeluruh dalam satu kali respons (tanpa dipecah menjadi beberapa sesi) agar menghemat batas penggunaan AI, sambil memastikan kode tetap utuh dan tidak menimpa fungsi lama.
- **Audit Menyeluruh Pasca-Pembaruan (Wajib):** Setiap kali selesai melakukan pemeliharaan, perbaikan *bug*, atau penambahan fitur, AI wajib mengecek ulang keseluruhan aplikasi terkait potensi celah permasalahan baru dari hal yang paling kecil (mencakup *edge-case bug*, alur UX, batas kuota, hingga penamaan, ejaan, dan konsistensi teks panduan), lalu segera melaporkannya di akhir jawaban.
