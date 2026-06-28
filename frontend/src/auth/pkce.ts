// OAuth2 PKCE (Proof Key for Code Exchange) utilities.
// https://www.rfc-editor.org/rfc/rfc7636

export const CLIENT_ID = 'deadbeef-0000-4000-8000-000000000001';

// Use a relative redirect_uri so league/oauth2-server can do an exact-match
// against the registered '/callback' regardless of the current host
// (localhost, CodeSandbox, Codespaces, etc.). The browser resolves the
// relative Location header from the authorize redirect to the correct origin.
export function getRedirectUri(): string {
  return '/callback';
}

const TOKEN_KEY = 'oauth_access_token';
const EXPIRY_KEY = 'oauth_token_expiry';
const REFRESH_KEY = 'oauth_refresh_token';

function base64urlEncode(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

export function generateCodeVerifier(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return base64urlEncode(array.buffer);
}

export async function generateCodeChallenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return base64urlEncode(digest);
}

export async function startLogin(): Promise<void> {
  const verifier = generateCodeVerifier();
  const challenge = await generateCodeChallenge(verifier);
  sessionStorage.setItem('pkce_verifier', verifier);

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: getRedirectUri(),
    scope: 'music_share',
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });
  window.location.assign(`/oauth/authorize?${params.toString()}`);
}

export async function exchangeCodeForToken(code: string): Promise<void> {
  const verifier = sessionStorage.getItem('pkce_verifier');
  if (!verifier) throw new Error('PKCE verifier が見つかりません。ログインをやり直してください。');

  const res = await fetch('/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: CLIENT_ID,
      code,
      redirect_uri: getRedirectUri(),
      code_verifier: verifier,
    }).toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`トークン交換に失敗しました (${res.status}): ${text}`);
  }

  const data = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };

  localStorage.setItem(TOKEN_KEY, data.access_token);
  if (data.refresh_token) {
    localStorage.setItem(REFRESH_KEY, data.refresh_token);
  }
  const expiresIn = data.expires_in ?? 300;
  localStorage.setItem(EXPIRY_KEY, String(Date.now() + expiresIn * 1000));

  sessionStorage.removeItem('pkce_verifier');
}

export function getStoredToken(): string | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const expiry = localStorage.getItem(EXPIRY_KEY);
  if (!token) return null;
  if (expiry && Date.now() > parseInt(expiry, 10)) {
    clearTokens();
    return null;
  }
  return token;
}

export function isLoggedIn(): boolean {
  return getStoredToken() !== null;
}

export function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EXPIRY_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export async function revokeToken(): Promise<void> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return;
  await fetch('/oauth/revoke', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      token,
      token_type_hint: 'access_token',
      client_id: CLIENT_ID,
    }).toString(),
  }).catch(() => {});
  clearTokens();
}
