// Sign-in with Warcraft Logs using OAuth PKCE. No client secret is involved.
import { CLIENT_ID, SITE } from './config.js';

const TOKEN = 'fla.token';
const PENDING = 'fla.pending';

const base64url = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const random = n => base64url(crypto.getRandomValues(new Uint8Array(n)));

// This exact address must be listed as a redirect URL on your client.
export const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, '');

export function getToken() {
  try {
    const t = JSON.parse(localStorage.getItem(TOKEN));
    return t && t.expires > Date.now() ? t.value : null;
  } catch { return null; }
}
export const signOut = () => localStorage.removeItem(TOKEN);

export async function signIn() {
  const verifier = random(64);
  const state = random(16);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  // Remember the page address, so a shared link still opens after sign-in.
  sessionStorage.setItem(PENDING, JSON.stringify({ verifier, state, back: location.search }));
  location.assign(`${SITE}/oauth/authorize?` + new URLSearchParams({
    client_id: CLIENT_ID, code_challenge: base64url(hash), code_challenge_method: 'S256',
    state, redirect_uri: redirectUri(), response_type: 'code',
  }));
}

// Runs on every page load. Does nothing unless we just came back from sign-in.
export async function finishSignIn() {
  const q = new URLSearchParams(location.search);
  if (!q.has('state') || !(q.has('code') || q.has('error'))) return;
  let pending = null;
  try { pending = JSON.parse(sessionStorage.getItem(PENDING)); } catch { /* handled below */ }
  sessionStorage.removeItem(PENDING);
  history.replaceState(null, '', location.pathname + (pending?.back || ''));
  if (q.has('error')) throw new Error('Warcraft Logs sign-in was cancelled or refused.');
  if (!pending || pending.state !== q.get('state')) throw new Error('Sign-in did not match this browser tab. Please sign in again.');
  const res = await fetch(`${SITE}/oauth/token`, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: CLIENT_ID, code_verifier: pending.verifier, redirect_uri: redirectUri(),
      grant_type: 'authorization_code', code: q.get('code'),
    }),
  });
  if (!res.ok) throw new Error(`Sign-in failed (${res.status}). Check the client ID in src/config.js, and that "Public Client" is ticked.`);
  const t = await res.json();
  localStorage.setItem(TOKEN, JSON.stringify({ value: t.access_token, expires: Date.now() + (t.expires_in - 60) * 1000 }));
}
