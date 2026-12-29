# DompetKu — Paket PWA & Google Drive (BYOS)

## Struktur Folder
```text
dompetku-pwa/
├── manifest.json          # Konfigurasi PWA (instalasi di PC & Mobile)
├── sw.js                  # Service Worker (cache App Shell & offline)
├── icons/                 # Letakkan icon-192.png & icon-512.png di sini
└── js/
    ├── pwa.js             # Deteksi mode Browser vs Standalone (PWA) & prompt install
    ├── storage-idb.js     # Penyimpanan lokal IndexedDB
    ├── auth.js            # Google Identity Services (OAuth 2.0)
    ├── drive-storage.js   # CRUD appDataFolder + deteksi 403 storageQuotaExceeded
    └── sync-manager.js    # Logika Kondisi A/B/C, debounce 2.5s & last_updated
```

## Setup Google Cloud Console (5 Langkah Singkat)
1. Buka **Google Cloud Console** → buat project baru (mis. `DompetKu`).
2. Masuk **APIs & Services → Library** → cari dan aktifkan **Google Drive API**.
3. Masuk **OAuth consent screen**:
   - Pilih **External** → isi nama aplikasi, email dukungan, dan email developer.
   - Di bagian **Scopes**, tambahkan **`https://www.googleapis.com/auth/drive.appdata`** (bukan `https://googleapis.com`).
   - Tambahkan akun Google Anda di **Test users** (selama status masih *Testing*).
4. Masuk **Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized JavaScript origins**: tambahkan origin tempat web app di-host (mis. `http://localhost:5500` saat uji coba dan `https://domainmu.github.io` saat produksi).
5. Salin **Client ID** ke fungsi `initGoogleAuth({ clientId: '...' })` dan muat script GIS di `index.html`:
   ```html
   <script src="https://accounts.google.com/gsi/client" async defer></script>
   ```
