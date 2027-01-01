# AI_CONTEXT.md — Panduan Arsitektur Inti DompetKu (v3.0.6)

## 1. Identitas & Filosofi Aplikasi
- **Nama Aplikasi:** DompetKu (Pengatur Keuangan Pribadi berbasis PWA & APK Android).
- **Prinsip Utama:** 100% Gratis (*Free-Tier Only*), *Serverless*, *Local-First*, dan BYOS (*Bring Your Own Storage*).
- **Privasi Mutlak:** Tidak ada database pusat atau server yang menyimpan data keuangan pengguna. Seluruh data milik pengguna sepenuhnya.

## 2. Arsitektur Teknis, Penyimpanan & Sinkronisasi
- **Client-Side First:** 90% proses (kalkulasi saldo, grafik arus kas, *parsing* teks/CSV/Excel, analisis rasio dasar, ekspor PDF) wajib dijalankan langsung di browser pengguna (*vanilla JS/HTML/CSS* dan library *client-side*).
- **Penyimpanan Lokal:** Menggunakan **IndexedDB** sebagai penyimpanan utama agar aplikasi berjalan cepat, mendukung Mode Lokal tanpa akun, dan 100% *offline* (dengan antrean `dompetku_pending_sync`).
- **Sinkronisasi Cloud Pribadi (`appDataFolder`):**
  - Menggunakan Google Drive API (`app_database.json`) dengan *scope* `drive.appdata`.
  - Sinkronisasi *realtime* antar perangkat (PC ↔ APK Android) menggunakan *polling* metadata ringan (`fields=modifiedTime,md5Checksum`) setiap 8 detik saat tab aktif + *event* `focus`/`visibilitychange` (0 beban kuota Cloudflare).
- **Sinkronisasi Dompet Bersama (`drive.file`):**
  - Menggunakan izin bertahap (*incremental scope*) `drive.file` khusus saat fitur kolaborasi dipakai untuk mengelola file reguler `DompetKu_Kas_Bersama.json` yang dibagikan antar anggota.
  - Menggunakan penggabungan data (*merge*) berbasis ID unik transaksi dan `updatedAt` untuk mencegah bentrok data.
- **Infrastruktur Cloudflare:**
  - **Cloudflare Pages:** Hosting aset statis PWA (`myfl.dompetkuu.workers.dev`).
  - **Cloudflare Workers:** Hanya sebagai *stateless proxy* untuk *auto-refresh* token Google OAuth (`auth.dompetkuu.workers.dev`) dan AI Vision / saran anonim (`ocr.dompetkuu.workers.dev`).

## 3. Daftar Fitur Inti yang Sudah Aktif (WAJIB DIJAGA / JANGAN DIRUSAK)
Setiap pembaruan kode dilarang menghapus atau merusak fungsi-fungsi berikut yang sudah berjalan di v3.0.6:
1. **Logika Akuntansi Inti:** Pemisahan tegas antara **Arus Kas Murni**, **Pindah Dana**, **Utang/Piutang** (beserta skema cicilan & bunga), dan kartu **Akumulasi Biaya Admin & Pajak**.
2. **Alur Auth, Floating Modal & Anti-Timpa:** Kartu profil Google (`about?fields=user`), *Floating Modal* saat *logout* (pilihan masuk kembali atau Mode Lokal IndexedDB), serta dialog konfirmasi **Gabungkan Data (*Merge*) vs Timpa** saat login ulang.
3. **Smart Paste (0 Kuota API):** *Parser* lokal untuk banyak baris/deret catatan bebas (mendukung format koma desimal 2 digit, `rb`/`jt`, dan penanda warna kuning sebelum simpan).
4. **Impor e-Statement Lokal:** Pembaca file mutasi `.csv` dan `.xlsx` (termasuk konversi serial tanggal Excel) lengkap dengan deteksi duplikat otomatis.
5. **Dompet Bersama (`#tab-shared`):** Halaman penuh untuk kas bersama, edit nama dompet bersama, setoran/pengeluaran anggota, porsi kontribusi, anggaran bersama, serta opsi tautkan/putuskan tautan lokal.
6. **Langganan & Free Trial:** 6 siklus tagihan rutin dengan opsi *Masa Percobaan (Free Trial)*, tanggal berakhir wajib, pengingat H-2 di banner Ringkasan, dan penguncian tombol *✓ Sudah Dicatat*.
7. **Scan Nota AI & Backup Multi-Format:** Kamera langsung + AI Vision Gemini Flash (*fallback* OCR lokal), serta ekspor/pulihkan backup presisi format `.json`, `.xlsx`, dan `.pdf`.
8. **Asisten Analisis AI (*Opt-in*):** Evaluasi rasio keuangan lokal instan (0 kuota) dengan opsi saran ringkas Gemini Flash yang hanya mengirim angka rasio anonim.

## 4. Batasan Free-Tier & Aturan Mitigasi Risiko
1. **Dilarang Menyarankan Layanan Berbayar:** Jangan pernah menyarankan database eksternal berbayar, VPS, server backend khusus, atau API berlangganan.
2. **Hemat Kuota Gemini API:** Selalu utamakan *Parser Lokal (JS/Regex)* sebagai mesin utama (0 kuota API). Jadikan AI Gemini hanya sebagai fitur *opt-in* atau *fallback*.
3. **Hemat Kuota Cloudflare Workers (100.000 req/hari):** Minimalkan panggilan ke Worker; maksimalkan API Google Drive langsung dari sisi klien.

## 5. Kebijakan Evaluasi Ide Baru (Anti-Bloat & Anti-Limit)
- Setiap kali ada usulan fitur baru, audit terlebih dahulu terhadap 4 aspek: **Batas Kuota Free-Tier**, **Kemandirian Client-Side**, **Keamanan Data Offline/Multi-Akun**, dan **Kesederhanaan UI**.
- Jika ide baru berpotensi membebani kuota gratis atau memperumit alur penggunaan tanpa manfaat sepadan, berikan blok peringatan **⚠️ PERINGATAN ARSITEKTUR** beserta **💡 SOLUSI PALING MENGUNTUNGKAN** sebelum menulis kode.
