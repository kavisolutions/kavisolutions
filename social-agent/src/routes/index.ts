import { readFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { config } from '../config.js';
import {
  consumeOAuthState,
  createOAuthState,
  db,
  deleteMediaPlan,
  getMediaPlan,
  listAccounts,
  listMediaPlan,
  MEDIA_PLAN_STATUSES,
  mediaFileInUse,
  mediaPlanCounts,
  updateMediaPlan,
  type MediaPlanStatus,
} from '../db.js';
import { linkedinAuthUrl, linkedinExchangeCode } from '../platforms/linkedin.js';
import { metaAuthUrl, metaExchangeCode } from '../platforms/meta.js';
import { addDays, todayInTimeZone } from '../dates.js';
import { createDraft } from '../services/drafter.js';
import { driveConfigured } from '../services/drive.js';
import {
  draftMediaPlan,
  getImportJob,
  runDueMedia,
  startDriveImport,
  uploadImage,
} from '../services/media-plan.js';
import { defaultTargets, parseTargets, publishPost } from '../services/publisher.js';
import {
  getMetaAppSecret,
  metaCredentialStatus,
  saveMetaCredentials,
  verifyMetaCredentials,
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

function setOauthStateCookie(reply: FastifyReply, state: string): void {
  const secure = config.publicBaseUrl.startsWith('https://') ? '; Secure' : '';
  reply.header(
    'Set-Cookie',
    `${OAUTH_STATE_COOKIE}=${encodeURIComponent(state)}; Path=/auth/; HttpOnly; SameSite=Lax${secure}`,
  );
}

function readOauthStateCookie(req: FastifyRequest): string | null {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [name, value] = part.trim().split('=');
    if (name === OAUTH_STATE_COOKIE) {
      try {
        return decodeURIComponent(value ?? '');
      } catch {
        return null;
      }
    }
  }
  return null;
}

function clearOauthStateCookie(reply: FastifyReply): void {
  reply.header('Set-Cookie', `${OAUTH_STATE_COOKIE}=; Path=/auth/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

export async function registerRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async () => ({ ok: true }));

  app.get('/auth/linkedin', async (_req, reply) => {
    const state = createOAuthState('linkedin');
    setOauthStateCookie(reply, state);
    return reply.redirect(linkedinAuthUrl(state));
  });

  app.get('/auth/linkedin/callback', async (req, reply) => {
    const query = req.query as { code?: string; state?: string; error?: string };
    const browserState = readOauthStateCookie(req);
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
    const account = await linkedinExchangeCode(query.code);
    await notify(`LinkedIn connected as ${account.accountName ?? account.accountId}`);
    return reply.type('text/html').send(successPage('LinkedIn connected'));
  });

  app.get('/auth/meta', async (_req, reply) => {
    const state = createOAuthState('facebook');
    setOauthStateCookie(reply, state);
    return reply.redirect(metaAuthUrl(state));
  });

  app.get('/auth/meta/callback', async (req, reply) => {
    const query = req.query as { code?: string; state?: string; error?: string };
    const browserState = readOauthStateCookie(req);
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
    await metaExchangeCode(query.code);
    await notify('Meta connected: Facebook Page (+Instagram if linked)');
    return reply.type('text/html').send(successPage('Facebook/Instagram connected'));
  });

  app.get('/admin/accounts', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    return listAccounts();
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

  /* One request for the admin SPA: settings, accounts, calendar and posts. */
  app.get('/admin/ui/state', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;

    const accounts = listAccounts();
    const facebook = accounts.find((account) => account.platform === 'facebook');
    const instagram = accounts.find((account) => account.platform === 'instagram');
    const linkedin = accounts.find((account) => account.platform === 'linkedin');
    const meta = metaCredentialStatus();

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
        'SELECT id, post_id, platform, status, external_id, url, error, created_at FROM post_results ORDER BY id DESC LIMIT 400',
      )
      .all();

    const counts = mediaPlanCounts();

    return {
      settings: meta,
      accounts,
      setup: {
        metaAppId: Boolean(meta.appId),
        metaSecret: meta.secretSet,
        metaVerified: Boolean(meta.verifiedAt),
        facebook: Boolean(facebook),
        instagram: Boolean(instagram),
        pageLinked: Boolean(instagram?.extra?.pageId),
        linkedin: Boolean(linkedin),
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
