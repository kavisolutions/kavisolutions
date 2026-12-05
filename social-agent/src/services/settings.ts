import { config, callbackUrl } from '../config.js';
import { decrypt, encrypt } from '../crypto.js';
import { db } from '../db.js';

const APP_ID_KEY = 'meta_app_id';
const APP_SECRET_KEY = 'meta_app_secret';
const VERIFIED_AT_KEY = 'meta_verified_at';

function read(key: string): string | null {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? null;
}

function write(key: string, value: string): void {
  db.prepare(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  ).run(key, value, Date.now());
}

function decryptOrNull(value: string | null): string | null {
  if (!value) return null;
  try {
    return decrypt(value);
  } catch {
    return null;
  }
}

/** Credentials saved from the admin UI override the .env fallback. */
export function getMetaAppId(): string {
  return read(APP_ID_KEY) ?? config.meta.appId;
}

export function getMetaAppSecret(): string {
  return decryptOrNull(read(APP_SECRET_KEY)) ?? config.meta.appSecret;
}

export type MetaCredentialStatus = {
  appId: string;
  secretSet: boolean;
  verifiedAt: number | null;
  source: 'ui' | 'env' | 'none';
  redirectUri: string;
  scopes: string[];
};

export function metaCredentialStatus(): MetaCredentialStatus {
  const storedSecret = read(APP_SECRET_KEY);
  const appId = getMetaAppId();
  const secretSet = Boolean(getMetaAppSecret());
  const verifiedAtRaw = read(VERIFIED_AT_KEY);
  const verifiedAt = verifiedAtRaw ? Number(verifiedAtRaw) || null : null;

  return {
    appId,
    secretSet,
    verifiedAt,
    source: storedSecret ? 'ui' : appId && secretSet ? 'env' : 'none',
    redirectUri: callbackUrl('meta'),
    scopes: [...config.meta.scopes],
  };
}

export async function verifyMetaCredentials(appId: string, appSecret: string): Promise<void> {
  const url = new URL(`https://graph.facebook.com/${config.meta.graphVersion}/${encodeURIComponent(appId)}`);
  url.searchParams.set('fields', 'id,name');
  url.searchParams.set('access_token', `${appId}|${appSecret}`);

  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  } catch (error) {
    throw new Error(
      `Could not reach Meta: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (!response.ok) {
    const text = await response.text();
    let message = text;
    try {
      const parsed = JSON.parse(text) as { error?: { message?: string } };
      message = parsed.error?.message ?? text;
    } catch {
      // keep raw body
    }
    throw new Error(message.slice(0, 400) || `Meta returned HTTP ${response.status}`);
  }

  const data = (await response.json()) as { id?: string };
  if (data.id && String(data.id) !== String(appId)) {
    throw new Error('Meta returned a different App ID.');
  }
}

export function saveMetaCredentials(appId: string, appSecret?: string): MetaCredentialStatus {
  write(APP_ID_KEY, appId);
  if (appSecret) write(APP_SECRET_KEY, encrypt(appSecret));
  write(VERIFIED_AT_KEY, String(Date.now()));
  return metaCredentialStatus();
}
