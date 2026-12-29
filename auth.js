// Autentikasi Google Identity Services (OAuth 2.0) untuk Google Drive appDataFolder
// PENTING: Gunakan scope lengkap di bawah ini (bukan https://googleapis.com)
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';

let tokenClient = null;
let accessToken = null;
let tokenExpiresAt = 0;

export function initGoogleAuth({ clientId, onAuthChange }) {
  if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
    console.warn('Script Google Identity Services belum dimuat.');
    return;
  }
  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: DRIVE_SCOPE,
    callback: (resp) => {
      if (resp.error) {
        console.error('OAuth Error:', resp);
        if (onAuthChange) onAuthChange({ signedIn: false, error: resp.error });
        return;
      }
      accessToken = resp.access_token;
      tokenExpiresAt = Date.now() + (Number(resp.expires_in || 3600) * 1000) - 60000;
      if (onAuthChange) onAuthChange({ signedIn: true, accessToken });
    }
  });
}

export function signInGoogle(promptType = 'consent') {
  if (!tokenClient) throw new Error('Google Auth belum diinisialisasi.');
  tokenClient.requestAccessToken({ prompt: promptType });
}

export function signOutGoogle(onSignedOut) {
  if (accessToken && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(accessToken, () => {
      accessToken = null;
      tokenExpiresAt = 0;
      if (onSignedOut) onSignedOut();
    });
  } else {
    accessToken = null;
    tokenExpiresAt = 0;
    if (onSignedOut) onSignedOut();
  }
}

export function isSignedIn() {
  return Boolean(accessToken && Date.now() < tokenExpiresAt);
}

export function getAccessToken() {
  return isSignedIn() ? accessToken : null;
}
