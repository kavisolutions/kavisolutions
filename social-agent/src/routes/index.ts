import { readFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { config, publicMediaUrl } from '../config.js';
import {
  consumeOAuthState,
  createConnection,
  createOAuthState,
  db,
  deleteConnection,
  deleteMediaPlan,
  ensureDefaultConnection,
  getConnection,
  getMediaPlan,
  listAccounts,
  listConnections,
  listMediaPlan,
  MEDIA_PLAN_STATUSES,
  mediaFileInUse,
  mediaPlanCounts,
  removeAccount,
  renameAccount,
  renameConnection,
  updateMediaPlan,
  type MediaPlanStatus,
} from '../db.js';
import { linkedinAuthUrl, linkedinExchangeCode } from '../platforms/linkedin.js';
import { metaAuthUrl, metaExchangeCode } from '../platforms/meta.js';
import { youtubeAuthUrl, youtubeConfigured, youtubeExchangeCode } from '../platforms/youtube.js';
import { addDays, todayInTimeZone } from '../dates.js';
import { createDraft } from '../services/drafter.js';
import { generateImage } from '../services/image.js';
import { driveConfigured } from '../services/drive.js';
import {
  draftMediaPlan,
  getImportJob,
  runDueMedia,
  startDriveImport,
  uploadImage,
} from '../services/media-plan.js';
import { defaultTargets, parseTargets, publishDirect, publishPost } from '../services/publisher.js';
import {
  getMetaAppSecret,
  linkedinCredentialStatus,
  metaCredentialStatus,
  saveLinkedinCredentials,
  saveMetaCredentials,
  saveYoutubeCredentials,
  verifyMetaCredentials,
  youtubeCredentialStatus,
} from '../services/settings.js';
import { notify } from '../services/telegram.js';

type PostRow = {
  id: number;
  topic: string;
  caption: string;
  image_path: string | null;
  targets: string;
  status: string;
  created_at: number;
  published_at: number | null;
};

function requireAdmin(req: FastifyRequest, reply: FastifyReply): boolean {
  const header = req.headers['x-admin-token'];
  if (header !== config.adminToken) {
    reply.code(401).send({ error: 'Unauthorized' });
    return false;
  }
  return true;
}

const OAUTH_STATE_COOKIE = 'kavi_oauth_state';
const OAUTH_CONNECTION_COOKIE = 'kavi_oauth_connection';

/** Optional admin-chosen account name, carried across the OAuth redirect. */
export function normalizeAccountLabel(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, 80);
  return trimmed || null;
}

/** Resolve the named group for a connect request; never create orphans. */
function resolveConnectionId(value: unknown): string {
  const requested = typeof value === 'string' ? getConnection(value) : null;
  return (requested ?? ensureDefaultConnection()).id;
}

function setOauthStateCookie(reply: FastifyReply, state: string, connectionId: string): void {
  const secure = config.publicBaseUrl.startsWith('https://') ? '; Secure' : '';
  const cookies = [
    `${OAUTH_STATE_COOKIE}=${encodeURIComponent(state)}; Path=/auth/; HttpOnly; SameSite=Lax${secure}`,
    `${OAUTH_CONNECTION_COOKIE}=${encodeURIComponent(connectionId)}; Path=/auth/; HttpOnly; SameSite=Lax; Max-Age=600${secure}`,
  ];
  reply.header('Set-Cookie', cookies);
}

function readCookie(req: FastifyRequest, name: string): string | null {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [cookieName, value] = part.trim().split('=');
    if (cookieName === name) {
      try {
        return decodeURIComponent(value ?? '');
      } catch {
        return null;
      }
    }
  }
  return null;
}

function readOauthStateCookie(req: FastifyRequest): string | null {
  return readCookie(req, OAUTH_STATE_COOKIE);
}

function readOauthConnectionCookie(req: FastifyRequest): string | null {
  return readCookie(req, OAUTH_CONNECTION_COOKIE);
}

function clearOauthStateCookie(reply: FastifyReply): void {
  reply.header('Set-Cookie', [
    `${OAUTH_STATE_COOKIE}=; Path=/auth/; HttpOnly; SameSite=Lax; Max-Age=0`,
    `${OAUTH_CONNECTION_COOKIE}=; Path=/auth/; HttpOnly; SameSite=Lax; Max-Age=0`,
  ]);
}

export async function registerRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async () => ({ ok: true }));

  app.get('/auth/linkedin', async (req, reply) => {
    const connectionId = resolveConnectionId((req.query as { connection?: string }).connection);
    const state = createOAuthState('linkedin');
    setOauthStateCookie(reply, state, connectionId);
    return reply.redirect(linkedinAuthUrl(state));
  });

  app.get('/auth/linkedin/callback', async (req, reply) => {
    const query = req.query as { code?: string; state?: string; error?: string };
    const browserState = readOauthStateCookie(req);
    const connectionId = readOauthConnectionCookie(req) ?? ensureDefaultConnection().id;
    clearOauthStateCookie(reply);
    if (query.error) return reply.code(400).send({ error: query.error });
    if (
      !query.code ||
      !query.state ||
      browserState !== query.state ||
      !consumeOAuthState(query.state, 'linkedin')
    ) {
      return reply.code(400).send({ error: 'Invalid OAuth state or code' });
    }
    const account = await linkedinExchangeCode(query.code, connectionId);
    const connectionName = getConnection(connectionId)?.name ?? 'account';
    await notify(`LinkedIn connected to ${connectionName} as ${account.accountName ?? account.accountId}`);
    return reply.type('text/html').send(successPage('LinkedIn connected'));
  });

  app.get('/auth/meta', async (req, reply) => {
    const connectionId = resolveConnectionId((req.query as { connection?: string }).connection);
    const state = createOAuthState('facebook');
    setOauthStateCookie(reply, state, connectionId);
    return reply.redirect(metaAuthUrl(state));
  });

  app.get('/auth/meta/callback', async (req, reply) => {
    const query = req.query as { code?: string; state?: string; error?: string };
    const browserState = readOauthStateCookie(req);
    const connectionId = readOauthConnectionCookie(req) ?? ensureDefaultConnection().id;
    clearOauthStateCookie(reply);
    if (query.error) return reply.code(400).send({ error: query.error });
    if (
      !query.code ||
      !query.state ||
      browserState !== query.state ||
      !consumeOAuthState(query.state, 'facebook')
    ) {
      return reply.code(400).send({ error: 'Invalid OAuth state or code' });
    }
    await metaExchangeCode(query.code, connectionId);
    const connectionName = getConnection(connectionId)?.name ?? 'account';
    await notify(`Meta connected to ${connectionName}: Facebook Page (+Instagram if linked)`);
    return reply.type('text/html').send(successPage('Facebook/Instagram connected'));
  });

  app.get('/auth/youtube', async (req, reply) => {
    if (!youtubeConfigured()) {
      return reply.code(503).send({ error: 'YouTube OAuth is not configured' });
    }
    const connectionId = resolveConnectionId((req.query as { connection?: string }).connection);
    const state = createOAuthState('youtube');
    setOauthStateCookie(reply, state, connectionId);
    return reply.redirect(youtubeAuthUrl(state));
  });

  app.get('/auth/youtube/callback', async (req, reply) => {
    const query = req.query as { code?: string; state?: string; error?: string };
    const browserState = readOauthStateCookie(req);
    const connectionId = readOauthConnectionCookie(req) ?? ensureDefaultConnection().id;
    clearOauthStateCookie(reply);
    if (query.error) return reply.code(400).send({ error: query.error });
    if (
      !query.code ||
      !query.state ||
      browserState !== query.state ||
      !consumeOAuthState(query.state, 'youtube')
    ) {
      return reply.code(400).send({ error: 'Invalid OAuth state or code' });
    }
    const channels = await youtubeExchangeCode(query.code, connectionId);
    await notify(`YouTube connected: ${channels} channel${channels === 1 ? '' : 's'}`);
    return reply.type('text/html').send(successPage('YouTube connected'));
  });

  app.get('/admin/connections', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    return listConnections();
  });

  app.post('/admin/connections', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const { name } = (req.body ?? {}) as { name?: string };
    return createConnection(typeof name === 'string' ? name : '');
  });

  app.patch('/admin/connections/:id', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const { id } = req.params as { id: string };
    const { name } = (req.body ?? {}) as { name?: string };
    if (typeof name !== 'string' || !name.trim()) {
      return reply.code(400).send({ error: 'Name is required' });
    }
    if (!renameConnection(decodeURIComponent(id), name)) {
      return reply.code(404).send({ error: 'Account not found' });
    }
    return { ok: true };
  });

  app.delete('/admin/connections/:id', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const { id } = req.params as { id: string };
    return { ok: deleteConnection(decodeURIComponent(id)) };
  });

  app.get('/admin/accounts', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    return listAccounts();
  });

  app.delete('/admin/accounts/:id', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const { id } = req.params as { id: string };
    return { ok: removeAccount(decodeURIComponent(id)) };
  });

  app.patch('/admin/accounts/:id', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const { id } = req.params as { id: string };
    const { label } = (req.body ?? {}) as { label?: string | null };
    const ok = renameAccount(decodeURIComponent(id), normalizeAccountLabel(label));
    if (!ok) return reply.code(404).send({ error: 'Account not found' });
    return { ok };
  });

  app.get('/admin/settings/meta', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    return metaCredentialStatus();
  });

  app.post('/admin/settings/meta', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const body = req.body as { appId?: string; appSecret?: string } | undefined;
    const appId = body?.appId?.trim() ?? '';
    const appSecret = body?.appSecret?.trim() ?? '';
    if (!appId) return reply.code(400).send({ error: 'App ID is required' });

    const secret = appSecret || getMetaAppSecret();
    if (!secret) return reply.code(400).send({ error: 'App Secret is required' });

    try {
      await verifyMetaCredentials(appId, secret);
    } catch (error) {
      return reply
        .code(400)
        .send({ error: error instanceof Error ? error.message : String(error) });
    }

    return saveMetaCredentials(appId, appSecret || undefined);
  });

  app.get('/admin/settings/linkedin', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    return linkedinCredentialStatus();
  });

  app.post('/admin/settings/linkedin', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const body = req.body as { clientId?: string; clientSecret?: string } | undefined;
    const clientId = body?.clientId?.trim() ?? '';
    if (!clientId) return reply.code(400).send({ error: 'Client ID is required' });
    return saveLinkedinCredentials(clientId, body?.clientSecret?.trim() || undefined);
  });

  app.get('/admin/settings/youtube', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    return youtubeCredentialStatus();
  });

  app.post('/admin/settings/youtube', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const body = req.body as { clientId?: string; clientSecret?: string } | undefined;
    const clientId = body?.clientId?.trim() ?? '';
    if (!clientId) return reply.code(400).send({ error: 'Client ID is required' });
    return saveYoutubeCredentials(clientId, body?.clientSecret?.trim() || undefined);
  });

  /* One request for the admin SPA: settings, accounts, calendar and posts. */
  app.get('/admin/ui/state', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;

    const accounts = listAccounts();
    const facebook = accounts.find((account) => account.platform === 'facebook');
    const instagram = accounts.find((account) => account.platform === 'instagram');
    const linkedin = accounts.find((account) => account.platform === 'linkedin');
    const meta = metaCredentialStatus();
    const linkedinSettings = linkedinCredentialStatus();
    const youtubeSettings = youtubeCredentialStatus();

    const today = todayInTimeZone(config.timezone);
    const media = listMediaPlan({
      from: addDays(today, -31),
      to: addDays(today, 120),
    });

    const pending = db
      .prepare(
        "SELECT id, topic, caption, image_path, targets, status, created_at, published_at FROM posts WHERE status = 'pending_approval' ORDER BY id DESC LIMIT 100",
      )
      .all() as PostRow[];
    const history = db
      .prepare(
        "SELECT id, topic, caption, image_path, targets, status, created_at, published_at FROM posts WHERE status IN ('published', 'failed', 'partial', 'rejected') ORDER BY id DESC LIMIT 100",
      )
      .all() as PostRow[];
    const results = db
      .prepare(
        'SELECT id, post_id, platform, account_id, account_name, status, external_id, url, error, created_at FROM post_results ORDER BY id DESC LIMIT 400',
      )
      .all();

    const counts = mediaPlanCounts();

    return {
      settings: meta,
      linkedinSettings,
      youtubeSettings,
      accounts,
      connections: listConnections(),
      setup: {
        metaAppId: Boolean(meta.appId),
        metaSecret: meta.secretSet,
        metaVerified: Boolean(meta.verifiedAt),
        facebook: Boolean(facebook),
        instagram: Boolean(instagram),
        pageLinked: Boolean(instagram?.extra?.pageId),
        linkedin: Boolean(linkedin),
        linkedinClient: Boolean(linkedinSettings.clientId && linkedinSettings.secretSet),
        youtube: accounts.some((account) => account.platform === 'youtube'),
        youtubeClient: Boolean(youtubeSettings.clientId && youtubeSettings.secretSet),
        telegram: Boolean(config.telegram.botToken && config.telegram.chatId),
        schedulerEnabled: config.media.schedulerEnabled,
        seriesEnabled: false,
        publishTargets: [...config.scheduler.targets],
        seriesTargets: [] as string[],
        postSchedule: config.media.schedule,
        timezone: config.timezone,
        autoPublish: config.media.autoPublish,
        drive: driveConfigured(),
        visionProvider: config.media.visionProvider,
      },
      media: { items: media, counts },
      posts: { pending, history, results },
      stats: {
        pending: pending.length,
        published: history.filter((post) => post.status === 'published').length,
        failed: history.filter((post) => post.status === 'failed' || post.status === 'partial').length,
        drafted: counts.drafted ?? 0,
        queued: counts.planned ?? 0,
        planned: counts.planned ?? 0,
        totalMedia: Object.values(counts).reduce((total, value) => total + value, 0),
      },
      baseUrl: config.publicBaseUrl,
      mediaBaseUrl: config.publicMediaBaseUrl || `${config.publicBaseUrl}/media`,
    };
  });

  /* One-off image generation for the admin social planner. Returns a public
     media URL the planner publisher can hand to LinkedIn/Meta. */
  app.post('/admin/generate-image', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const body = req.body as { prompt?: string } | undefined;
    const prompt = body?.prompt?.trim();
    if (!prompt) return reply.code(400).send({ error: 'prompt is required' });
    const filename = await generateImage(prompt.slice(0, 500));
    if (!filename) return reply.code(503).send({ error: 'Image provider is not configured' });
    return { path: filename, url: publicMediaUrl(filename) };
  });

  /* Publish one-off planner content through the connected accounts without
     creating a row in the legacy media-plan/posts tables. */
  app.post('/admin/publish-direct', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const body = req.body as
      | {
          caption?: string;
          platform?: string;
          imageUrl?: string | null;
          videoSource?: string | null;
          captions?: Record<string, string>;
          connectionIds?: string[];
        }
      | undefined;
    const platform = body?.platform as 'linkedin' | 'facebook' | 'instagram' | 'youtube' | undefined;
    if (!platform || !['linkedin', 'facebook', 'instagram', 'youtube'].includes(platform)) {
      return reply
        .code(400)
        .send({ error: 'platform must be linkedin, facebook, instagram or youtube' });
    }
    if (!body?.caption?.trim()) return reply.code(400).send({ error: 'caption is required' });
    const result = await publishDirect({
      platform,
      caption: body.caption.trim(),
      imageUrl: body.imageUrl?.trim() || null,
      videoSource: body.videoSource?.trim() || null,
      captions: body.captions,
      connectionIds: Array.isArray(body.connectionIds)
        ? body.connectionIds.filter((id): id is string => typeof id === 'string' && id.length > 0).slice(0, 50)
        : undefined,
    });
    if (!result.ok) return reply.code(502).send({ error: result.error || 'Publish failed' });
    return result;
  });

  /* --- media plan ------------------------------------------------------- */

  app.get('/admin/status', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    return {
      ok: true,
      timezone: config.timezone,
      media: {
        counts: mediaPlanCounts(),
        schedulerEnabled: config.media.schedulerEnabled,
        schedule: config.media.schedule,
        autoPublish: config.media.autoPublish,
        catchupDays: config.media.catchupDays,
        visionProvider: config.media.visionProvider,
        aspect: config.media.aspect,
      },
      drive: { configured: driveConfigured() },
      telegram: Boolean(config.telegram.botToken && config.telegram.chatId),
      accounts: listAccounts(),
    };
  });

  app.get('/admin/media', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const query = req.query as { from?: string; to?: string; status?: string };
    return { items: listMediaPlan(query), counts: mediaPlanCounts() };
  });

  app.post('/admin/media/import/drive', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const body = req.body as {
      folderUrl?: string;
      startDate?: string;
      topicHint?: string;
    };
    if (!body?.folderUrl?.trim()) {
      return reply.code(400).send({ error: 'folderUrl required' });
    }
    try {
      const job = startDriveImport({
        folderUrl: body.folderUrl.trim(),
        startDate: body.startDate,
        topicHint: body.topicHint,
      });
      return reply.code(202).send({ job });
    } catch (error) {
      return reply.code(409).send({
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.get('/admin/media/import/:jobId', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const job = getImportJob((req.params as { jobId: string }).jobId);
    if (!job) return reply.code(404).send({ error: 'job not found' });
    return { job };
  });

  app.post('/admin/media/upload', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const body = req.body as {
      fileName?: string;
      date?: string;
      topicHint?: string;
      dataBase64?: string;
    };
    if (!body?.fileName || !body.date || !body.dataBase64) {
      return reply.code(400).send({ error: 'fileName, date and dataBase64 are required' });
    }

    const base64 = body.dataBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.byteLength === 0) {
      return reply.code(400).send({ error: 'Empty image' });
    }
    if (buffer.byteLength > 15 * 1024 * 1024) {
      return reply.code(413).send({ error: 'Image larger than 15MB' });
    }

    try {
      const result = await uploadImage({
        fileName: body.fileName,
        buffer,
        date: body.date,
        topicHint: body.topicHint,
      });
      return result;
    } catch (error) {
      return reply.code(400).send({
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.post('/admin/media/run-due', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    return runDueMedia();
  });

  app.patch('/admin/media/:id', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const id = Number((req.params as { id: string }).id);
    if (!Number.isInteger(id)) return reply.code(400).send({ error: 'bad id' });

    const body = req.body as {
      scheduledDate?: string;
      topicHint?: string;
      status?: string;
    };

    if (body.status && !MEDIA_PLAN_STATUSES.includes(body.status as MediaPlanStatus)) {
      return reply.code(400).send({ error: 'bad status' });
    }

    try {
      const updated = updateMediaPlan(id, {
        scheduledDate: body.scheduledDate,
        topicHint: body.topicHint,
        status: body.status as MediaPlanStatus | undefined,
      });
      if (!updated) return reply.code(404).send({ error: 'media plan not found' });
      return updated;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return reply
        .code(message.includes('UNIQUE') ? 409 : 400)
        .send({ error: message.includes('UNIQUE') ? 'That date already has an image' : message });
    }
  });

  app.delete('/admin/media/:id', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const id = Number((req.params as { id: string }).id);
    if (!Number.isInteger(id)) return reply.code(400).send({ error: 'bad id' });

    const removed = deleteMediaPlan(id);
    if (!removed) return reply.code(404).send({ error: 'media plan not found' });
    if (!mediaFileInUse(removed.localFile)) {
      await unlink(join(config.publicMediaDir, removed.localFile)).catch(() => undefined);
    }
    return { ok: true };
  });

  app.post('/admin/media/:id/draft', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const id = Number((req.params as { id: string }).id);
    if (!Number.isInteger(id)) return reply.code(400).send({ error: 'bad id' });

    const plan = getMediaPlan(id);
    if (!plan) return reply.code(404).send({ error: 'media plan not found' });

    const body = (req.body ?? {}) as { force?: boolean };
    try {
      return await draftMediaPlan(plan, { force: body.force === true });
    } catch (error) {
      return reply.code(500).send({
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.get('/admin/media/:id/image', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const id = Number((req.params as { id: string }).id);
    if (!Number.isInteger(id)) return reply.code(400).send({ error: 'bad id' });

    const plan = getMediaPlan(id);
    if (!plan) return reply.code(404).send({ error: 'media plan not found' });

    try {
      const buffer = await readFile(join(config.publicMediaDir, plan.localFile));
      return reply
        .type(plan.mimeType ?? 'image/jpeg')
        .header('Cache-Control', 'private, max-age=300')
        .send(buffer);
    } catch {
      return reply.code(404).send({ error: 'image file missing' });
    }
  });

  app.post('/admin/draft', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const body = req.body as {
      topic?: string;
      targets?: string;
      image?: boolean;
      caption?: string;
      instructions?: string;
      imagePrompt?: string;
      card?: {
        heading?: string;
        subheading?: string;
        theme?: 'gold-maroon' | 'gold-navy';
        style?: 'script' | 'serif';
        backgroundPrompt?: string;
      };
    };
    if (!body?.topic) return reply.code(400).send({ error: 'topic required' });
    const targets = body.targets ? parseTargets(body.targets) : defaultTargets();
    if (targets.length === 0) return reply.code(400).send({ error: 'no valid targets' });
    const postId = await createDraft(body.topic, targets, body.image ?? true, {
      caption: body.caption,
      instructions: body.instructions,
      imagePrompt: body.imagePrompt,
      card: body.card?.heading
        ? {
            heading: body.card.heading,
            subheading: body.card.subheading,
            theme: body.card.theme,
            style: body.card.style,
            backgroundPrompt: body.card.backgroundPrompt,
          }
        : undefined,
    });
    return { postId, targets };
  });

  app.post('/admin/reject/:id', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const id = Number((req.params as { id: string }).id);
    if (!Number.isInteger(id)) return reply.code(400).send({ error: 'bad id' });
    const row = db.prepare('SELECT status FROM posts WHERE id = ?').get(id) as
      | { status: string }
      | undefined;
    if (!row) return reply.code(404).send({ error: 'post not found' });
    if (row.status !== 'pending_approval') {
      return reply.code(409).send({ error: `post is ${row.status}` });
    }
    db.prepare("UPDATE posts SET status = 'rejected' WHERE id = ?").run(id);
    db.prepare(
      "UPDATE media_plan SET status = 'skipped', updated_at = ? WHERE post_id = ?",
    ).run(Date.now(), id);
    return { ok: true };
  });

  app.delete('/admin/posts/:id', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const id = Number((req.params as { id: string }).id);
    if (!Number.isInteger(id)) return reply.code(400).send({ error: 'bad id' });
    const row = db.prepare('SELECT status FROM posts WHERE id = ?').get(id) as
      | { status: string }
      | undefined;
    if (!row) return reply.code(404).send({ error: 'post not found' });
    if (row.status === 'published') {
      return reply.code(409).send({ error: 'published posts cannot be deleted' });
    }
    db.prepare(
      "UPDATE media_plan SET post_id = NULL, status = 'planned', updated_at = ? WHERE post_id = ?",
    ).run(Date.now(), id);
    db.prepare('DELETE FROM posts WHERE id = ?').run(id);
    return { ok: true, id };
  });

  app.post('/admin/publish/:id', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const id = Number((req.params as { id: string }).id);
    if (!Number.isInteger(id)) return reply.code(400).send({ error: 'bad id' });
    const row = db.prepare('SELECT targets FROM posts WHERE id = ?').get(id) as
      | { targets: string }
      | undefined;
    if (!row) return reply.code(404).send({ error: 'post not found' });
    // Retry only platforms that never succeeded, so a partial publish does
    // not duplicate posts on the platforms that already went live.
    const outcomes = await publishPost(id, parseTargets(row.targets), true);
    return { outcomes };
  });

  app.get('/admin/posts', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const posts = db
      .prepare(
        'SELECT id, topic, caption, image_path, targets, status, created_at, published_at FROM posts ORDER BY id DESC LIMIT 50',
      )
      .all();
    const results = db.prepare('SELECT * FROM post_results ORDER BY id DESC LIMIT 200').all();
    return { posts, results };
  });
}

function successPage(message: string): string {
  return `<!doctype html><html><body style="font-family:system-ui;padding:40px;text-align:center">
  <h2>${message}</h2><p>You can close this tab.</p></body></html>`;
}
