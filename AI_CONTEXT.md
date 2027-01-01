AI_CONTEXT.md — Panduan Arsitektur & Skema Gratis DompetKu


1. Identitas & Filosofi Aplikasi

• Nama Aplikasi: DompetKu (Pengatur Keuangan Pribadi berbasis PWA & APK Android).
• Prinsip Utama: 100% Gratis (Free-Tier Only), Serverless, Local-First, dan BYOS (Bring Your Own Storage).
• Privasi Mutlak: Tidak ada database pusat atau server yang menyimpan data keuangan pengguna. Seluruh data sepenuhnya berada di perangkat dan akun pribadi pengguna.

2. Arsitektur Teknis & Skema Penyimpanan

• Client-Side First: 90% proses (kalkulasi saldo, grafik arus kas, parsing teks/file, analisis lokal, ekspor dokumen) wajib dijalankan langsung di sisi browser pengguna.
• Penyimpanan Lokal Utama: Menggunakan IndexedDB agar aplikasi berjalan instan, mendukung Mode Lokal tanpa akun, dan berfungsi penuh saat offline.
• Sinkronisasi Cloud Pribadi (appDataFolder): Menggunakan Google Drive API pribadi (app_database.json) dengan scope drive.appdata dan pengecekan metadata ringan (modifiedTime / md5Checksum).
• Penyimpanan Kolaborasi (drive.file + Google Picker): Menggunakan izin bertahap drive.file yang dipadukan dengan Google Picker API agar file bersama milik pembuat dapat diakses resmi oleh anggota, dengan penggabungan data (merge) berbasis ID unik, updatedAt, dan penanda hapus (deletedAt).
• Infrastruktur Cloudflare: Cloudflare Pages untuk hosting statis PWA; Cloudflare Workers hanya sebagai stateless proxy ringan (auth dan ocr).

3. Batasan Free-Tier & Aturan Keamanan Data (WAJIB DIPATUHI)

1. Dilarang Menyarankan Layanan Berbayar: Jangan pernah menyarankan database eksternal berbayar, VPS, server backend khusus, atau layanan API berlangganan.
2. Hemat Kuota Gemini API: Selalu utamakan Parser Lokal (JavaScript / Regex) sebagai mesin utama (0 kuota API). Jadikan AI Gemini hanya sebagai opsi tambahan (opt-in), fallback, atau dukung opsi BYOK (Bring Your Own Key).
3. Privasi AI Ketat (Opt-In Eksplisit): Data pengguna (foto nota maupun teks chat) dilarang dikirim ke AI secara otomatis tanpa persetujuan eksplisit (harus melalui tombol pemicu AI atau izin pengguna, dengan mode lokal sebagai bawaan).
4. Larangan Hapus Data Saat Antrean Sync Belum Kosong: Aplikasi dilarang menghapus data lokal (saat logout atau pergantian akun) selama masih ada antrean sinkronisasi (pendingSync) yang belum sukses terunggah ke Google Drive.
5. Wajib Penanda Hapus (deletedAt / Tombstone): Setiap penghapusan item (transaksi, dompet, utang, langganan, maupun kas bersama) wajib meninggalkan penanda deletedAt agar data yang sudah dihapus tidak muncul kembali saat proses penggabungan (merge) lintas perangkat.
6. Perlindungan Offline & Multi-Akun: Perpindahan dari Mode Lokal ke akun Google wajib dilindungi dialog konfirmasi Gabungkan Data (Merge) vs Timpa.

4. Kebijakan Evaluasi Ide Baru & Pengujian Wajib

• Guardrail Anti-Bloat: Setiap usulan fitur baru wajib diaudit terhadap batas kuota Free-Tier, kemandirian client-side, keamanan data, dan kesederhanaan UI. Berikan blok ⚠️ PERINGATAN ARSITEKTUR dan 💡 SOLUSI PALING MENGUNTUNGKAN jika ide berisiko membebani sistem.
• Eksekusi Langsung Keseluruhan: Kerjakan seluruh perbaikan atau daftar tugas secara langsung dan menyeluruh dalam satu kali respons agar hemat kuota penggunaan Gemini.
• Daftar Uji Wajib Pasca-Pembaruan: Setiap perubahan pada logika sinkronisasi atau parser teks/mutasi wajib diuji terhadap kasus tepi (edge cases) dan dilaporkan hasilnya di akhir jawaban.
