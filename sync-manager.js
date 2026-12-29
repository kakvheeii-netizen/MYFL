// Sync Manager: Mengatur Kondisi A, B, C + Debounce 2.5 detik + Resolusi Konflik last_updated
import { isInstalledPWA } from './pwa.js';
import { isSignedIn, getAccessToken } from './auth.js';
import { idbLoad, idbSave } from './storage-idb.js';
import { readFromDrive, writeToDrive, DriveQuotaExceededError } from './drive-storage.js';

const DEBOUNCE_MS = 2500;

export class SyncManager {
  constructor({ onStatus, onQuotaFull, onConflictResolved, onMigrationPrompt, onWarning }) {
    this.onStatus = onStatus || (() => {});
    this.onQuotaFull = onQuotaFull || (() => {});
    this.onConflictResolved = onConflictResolved || (() => {});
    this.onMigrationPrompt = onMigrationPrompt || (() => {});
    this.onWarning = onWarning || (() => {});
    this.driveFileId = null;
    this.debounceTimer = null;
    this.pendingSync = false;

    window.addEventListener('online', () => this.handleOnline());
    window.addEventListener('offline', () => this.updateOfflineStatus());
  }

  updateOfflineStatus() {
    if (isInstalledPWA()) {
      this.onStatus('Tersimpan di Perangkat (Offline)', 'offline');
    } else if (!isSignedIn()) {
      this.onStatus('Tidak Tersimpan Permanen (Belum Login & Offline)', 'warning');
      this.onWarning('Koneksi terputus dan Anda belum login. Perubahan di browser tidak tersimpan permanen.');
    } else {
      this.onStatus('Menunggu Koneksi Internet...', 'offline');
    }
  }

  async handleOnline() {
    if (isSignedIn() && this.pendingSync) {
      const local = await idbLoad();
      if (local) await this.pushToDrive(local);
    }
  }

  // Dipanggil saat aplikasi pertama dibuka atau setelah login Google berhasil
  async initializeOnLoad() {
    const local = await idbLoad();
    const pwa = isInstalledPWA();
    const loggedIn = isSignedIn();

    // Kondisi C: Browser biasa & belum login
    if (!loggedIn && !pwa) {
      this.onStatus('Mode Sementara — Login Google / Instal Aplikasi', 'warning');
      this.onWarning('Di mode browser tanpa login, perubahan tidak tersimpan permanen. Silakan login Google atau instal aplikasi (PWA).');
      return null;
    }

    // Kondisi B: App PWA & belum login
    if (!loggedIn && pwa) {
      this.onStatus('Tersimpan di Perangkat (Offline)', 'local');
      return local;
    }

    // Kondisi A: Login Google (Web & App)
    if (!navigator.onLine) {
      this.updateOfflineStatus();
      return local;
    }

    this.onStatus('Menyinkronkan dengan Drive...', 'syncing');
    const { fileId, data: remote } = await readFromDrive(getAccessToken());
    this.driveFileId = fileId;

    // Jika lokal ada data namun Drive kosong → tawarkan migrasi (Kondisi B → A)
    if (local && !remote) {
      this.onMigrationPrompt(local);
      return local;
    }

    // Bandingkan stempel waktu last_updated agar data terbaru tidak tertimpa data lama
    if (local && remote) {
      const localTime = Date.parse(local.last_updated || 0);
      const remoteTime = Date.parse(remote.last_updated || 0);
      if (remoteTime > localTime) {
        if (pwa) await idbSave(remote);
        this.onConflictResolved('remote', remote);
        this.onStatus('Tersimpan di Drive', 'synced');
        return remote;
      } else if (localTime > remoteTime) {
        await this.pushToDrive(local);
        return local;
      }
      this.onStatus('Tersimpan di Drive', 'synced');
      return remote;
    }

    if (remote) {
      if (pwa) await idbSave(remote);
      this.onStatus('Tersimpan di Drive', 'synced');
      return remote;
    }

    this.onStatus('Siap Sinkron ke Drive', 'synced');
    return null;
  }

  // Dipanggil setiap user selesai mengubah data
  async save(state) {
    const stamped = { ...state, last_updated: new Date().toISOString() };
    const pwa = isInstalledPWA();
    const loggedIn = isSignedIn();

    // Kondisi C: Tidak login di Browser biasa
    if (!loggedIn && !pwa) {
      this.onStatus('Tidak Tersimpan Permanen (Login Diperlukan)', 'warning');
      this.onWarning('Perubahan tidak tersimpan permanen. Login Google atau instal aplikasi (PWA).');
      return stamped;
    }

    // Simpan ke IndexedDB untuk mode App PWA (Kondisi A & B)
    if (pwa) {
      await idbSave(stamped);
    }

    // Kondisi B: Tidak login di App PWA → berhenti di IndexedDB
    if (!loggedIn) {
      this.onStatus('Tersimpan di Perangkat (Offline)', 'local');
      return stamped;
    }

    // Kondisi A: Login Google → simpan dengan debounce 2.5 detik
    this.pendingSync = true;
    this.onStatus('Menyimpan...', 'syncing');

    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(async () => {
      if (!navigator.onLine) {
        this.updateOfflineStatus();
        return;
      }
      await this.pushToDrive(stamped);
    }, DEBOUNCE_MS);

    return stamped;
  }

  async pushToDrive(stampedData) {
    try {
      const result = await writeToDrive(getAccessToken(), stampedData, this.driveFileId);
      this.driveFileId = result.id || this.driveFileId;
      this.pendingSync = false;
      this.onStatus('Tersimpan di Drive', 'synced');
    } catch (err) {
      if (err instanceof DriveQuotaExceededError) {
        this.pendingSync = false;
        this.onStatus('Drive Penuh — Gagal Menyimpan', 'error');
        this.onQuotaFull(err.message);
      } else {
        this.onStatus('Gagal Sinkron ke Drive', 'error');
        console.error('Sync Drive gagal:', err);
      }
    }
  }
}
