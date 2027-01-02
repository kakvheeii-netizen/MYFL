# DompetKu (v3.3.1)

Aplikasi pencatat keuangan pribadi **100% Free-Tier**, **Local-First (`IndexedDB`)**, dan **BYOS Google Drive** (`appDataFolder` + `drive.file` untuk Dompet Bersama).

## Domain & Worker Aktif
- **Web App (PWA):** `https://myfl.dompetkuu.workers.dev`
- **Auth Worker (Persistent OAuth):** `https://auth.dompetkuu.workers.dev`
- **AI Vision & Chat Anonim Worker (Opt-in):** `https://ocr.dompetkuu.workers.dev`

## Struktur File Utama
- `index.html` — Seluruh UI, kalkulasi saldo, parser lokal Smart Paste, Impor e-Statement, OCR lokal (Tesseract), sinkronisasi Google Drive, Dompet Bersama, Asisten Hybrid, Panduan, dan Changelog (file tunggal).
- `sw.js` — Service Worker offline (`dompetku-offline-v3`) termasuk cache `theme-config.json` dan library eksternal.
- `manifest.json` — Konfigurasi PWA (`orientation: any` untuk HP & PC).
- `theme-config.json` — Konfigurasi tema musiman / event (`default`, `ramadan`, `imlek`, `natal`, `kemerdekaan`).
- `worker-auth.js` — Cloudflare Worker proxy OAuth persisten (`refresh_token` terenkripsi AES-256-GCM).
- `worker-ocr.js` — Cloudflare Worker proxy opsional AI Vision (`items[]`) & konsultasi rasio anonim (`mode: chat`) dengan dukungan BYOK (`X-User-Gemini-Key`).

## Catatan Arsip
File lama seperti `auth.js`, `sync-manager.js`, dan `dompetku.html` sudah menyatu ke dalam `index.html` dan dapat dihapus/diarsipkan dari repositori.
