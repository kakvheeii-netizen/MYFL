// Operasi CRUD ke Google Drive API (folder tersembunyi appDataFolder)
const DB_FILENAME = 'app_database.json';
const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';

export class DriveQuotaExceededError extends Error {
  constructor(message = 'Penyimpanan Google Drive Anda penuh.') {
    super(message);
    this.name = 'DriveQuotaExceededError';
    this.code = 'storageQuotaExceeded';
  }
}

async function handleDriveError(res) {
  let payload = null;
  try { payload = await res.json(); } catch (_) {}
  const reasons = payload?.error?.errors?.map((e) => e.reason) || [];
  if (res.status === 403 && reasons.includes('storageQuotaExceeded')) {
    throw new DriveQuotaExceededError();
  }
  const msg = payload?.error?.message || `Google Drive API Error (HTTP ${res.status})`;
  throw new Error(msg);
}

export async function findDatabaseFileId(accessToken) {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name = '${DB_FILENAME}' and trashed = false`,
    fields: 'files(id, name, modifiedTime)',
    pageSize: '1'
  });
  const res = await fetch(`${DRIVE_API}/files?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) await handleDriveError(res);
  const data = await res.json();
  return data.files?.[0]?.id || null;
}

export async function readFromDrive(accessToken) {
  const fileId = await findDatabaseFileId(accessToken);
  if (!fileId) return { fileId: null, data: null };

  const res = await fetch(`${DRIVE_API}/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) await handleDriveError(res);
  const data = await res.json();
  return { fileId, data };
}

export async function writeToDrive(accessToken, payloadData, existingFileId = null) {
  const fileId = existingFileId || (await findDatabaseFileId(accessToken));
  const metadata = fileId
    ? { name: DB_FILENAME, mimeType: 'application/json' }
    : { name: DB_FILENAME, mimeType: 'application/json', parents: ['appDataFolder'] };

  const boundary = 'dompetku_boundary_' + Date.now();
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${JSON.stringify(payloadData)}\r\n` +
    `--${boundary}--`;

  const url = fileId
    ? `${DRIVE_UPLOAD_API}/files/${fileId}?uploadType=multipart&fields=id,modifiedTime`
    : `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,modifiedTime`;

  const res = await fetch(url, {
    method: fileId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`
    },
    body
  });
  if (!res.ok) await handleDriveError(res);
  return res.json();
}
