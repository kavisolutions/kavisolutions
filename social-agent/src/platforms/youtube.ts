import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { callbackUrl, config } from '../config.js';
import { saveAccount, type StoredAccount } from '../db.js';
import { getYoutubeClientId, getYoutubeClientSecret } from '../services/settings.js';

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API = 'https://www.googleapis.com/youtube/v3';

export function youtubeConfigured(): boolean {
  return Boolean(getYoutubeClientId() && getYoutubeClientSecret());
}

export function youtubeAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: getYoutubeClientId(),
    redirect_uri: callbackUrl('youtube'),
    response_type: 'code',
    access_type: 'offline',
    prompt: 'consent select_account',
    state,
    scope: config.youtube.scopes.join(' '),
  });
  return `${AUTH_URL}?${params.toString()}`;
}

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  error_description?: string;
};

async function exchange(code: string): Promise<TokenResponse> {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: getYoutubeClientId(),
      client_secret: getYoutubeClientSecret(),
      redirect_uri: callbackUrl('youtube'),
      grant_type: 'authorization_code',
    }),
  });
  const data = (await response.json().catch(() => null)) as TokenResponse | null;
  if (!response.ok || !data?.access_token) {
    throw new Error(
      `YouTube token exchange failed: ${data?.error_description ?? response.status}`,
    );
  }
  return data;
}

async function refresh(refreshToken: string): Promise<string> {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: getYoutubeClientId(),
      client_secret: getYoutubeClientSecret(),
      grant_type: 'refresh_token',
    }),
  });
  const data = (await response.json().catch(() => null)) as TokenResponse | null;
  if (!response.ok || !data?.access_token) {
    throw new Error(`YouTube token refresh failed: ${data?.error_description ?? response.status}`);
  }
  return data.access_token;
}

export async function youtubeExchangeCode(code: string, label?: string | null): Promise<number> {
  const token = await exchange(code);
  const response = await fetch(`${API}/channels?part=snippet&mine=true`, {
    headers: { authorization: `Bearer ${token.access_token}` },
  });
  if (!response.ok) {
    throw new Error(`YouTube channel lookup failed: ${response.status} ${await response.text()}`);
  }
  const data = (await response.json()) as {
    items?: Array<{ id: string; snippet?: { title?: string } }>;
  };
  const channels = data.items ?? [];
  if (channels.length === 0) throw new Error('No YouTube channel found for this Google account');

  const cleanLabel = label?.trim() ? label.trim().slice(0, 80) : null;
  for (const channel of channels) {
    const providerName = channel.snippet?.title ?? channel.id;
    saveAccount({
      platform: 'youtube',
      accessToken: token.access_token,
      refreshToken: token.refresh_token ?? null,
      expiresAt: Date.now() + (token.expires_in ?? 3600) * 1000,
      accountId: channel.id,
      accountName: providerName,
      label: cleanLabel
        ? channels.length === 1
          ? cleanLabel
          : `${cleanLabel} · ${providerName}`
        : null,
      extra: {},
    });
  }
  return channels.length;
}

async function videoBuffer(source: string): Promise<{ buffer: Buffer; mime: string }> {
  if (/^https?:\/\//i.test(source)) {
    const response = await fetch(source);
    if (!response.ok) throw new Error(`Video download failed: ${response.status}`);
    return {
      buffer: Buffer.from(await response.arrayBuffer()),
      mime: response.headers.get('content-type') ?? 'video/mp4',
    };
  }
  const local = source.startsWith('/') ? source : join(config.publicMediaDir, source);
  return { buffer: await readFile(local), mime: 'video/mp4' };
}

export async function youtubePublish(
  account: StoredAccount,
  caption: string,
  videoSource: string | null,
): Promise<{ externalId: string }> {
  if (!videoSource) throw new Error('YouTube requires a video asset');
  if (!account.refreshToken) throw new Error('YouTube refresh token missing. Reconnect the channel.');

  const accessToken = await refresh(account.refreshToken);
  const { buffer, mime } = await videoBuffer(videoSource);
  const title = caption.split('\n')[0]?.slice(0, 100) || 'Kavi Solutions';
  const description = caption.slice(0, 5000);

  const init = await fetch(
    `${API}/videos?uploadType=resumable&part=snippet,status`,
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${accessToken}`,
        'content-type': 'application/json',
        'x-upload-content-type': mime,
        'x-upload-content-length': String(buffer.length),
      },
      body: JSON.stringify({
        snippet: { title, description, categoryId: '27' },
        status: {
          privacyStatus: config.youtube.privacy,
          selfDeclaredMadeForKids: false,
        },
      }),
    },
  );
  const uploadUrl = init.headers.get('location');
  if (!init.ok || !uploadUrl) {
    throw new Error(`YouTube upload init failed: ${init.status} ${await init.text()}`);
  }

  const upload = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'content-type': mime, 'content-length': String(buffer.length) },
    body: new Uint8Array(buffer),
  });
  if (!upload.ok) {
    throw new Error(`YouTube upload failed: ${upload.status} ${await upload.text()}`);
  }
  const data = (await upload.json().catch(() => null)) as { id?: string } | null;
  if (!data?.id) throw new Error('YouTube upload returned no video id');
  return { externalId: data.id };
}
