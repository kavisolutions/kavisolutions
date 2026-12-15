import { config, publicMediaUrl } from '../config.js';
import { db, getAccounts, type Platform, type StoredAccount } from '../db.js';
import { linkedinPublish } from '../platforms/linkedin.js';
import { facebookPublish, instagramPublish } from '../platforms/meta.js';
import { youtubePublish } from '../platforms/youtube.js';
import { notify } from './telegram.js';

export type PublishOutcome = {
  platform: Platform;
  accountId?: string;
  accountName?: string;
  ok: boolean;
  externalId?: string;
  error?: string;
};

const publishers: Record<
  Platform,
  (account: StoredAccount, caption: string, imageUrl: string | null, videoSource: string | null) => Promise<{ externalId: string }>
> = {
  linkedin: (account, caption, imageUrl) => linkedinPublish(account, caption, imageUrl),
  facebook: (account, caption, imageUrl) => facebookPublish(account, caption, imageUrl),
  instagram: (account, caption, imageUrl) => instagramPublish(account, caption, imageUrl),
  youtube: (account, caption, _imageUrl, videoSource) =>
    youtubePublish(account, caption, videoSource),
};

export async function publishPost(
  postId: number,
  targets: Platform[],
  /* Admin retry: skip accounts that already published in an earlier attempt. */
  retryFailedOnly = false,
): Promise<PublishOutcome[]> {
  const row = db
    .prepare('SELECT caption, captions, image_path FROM posts WHERE id = ?')
    .get(postId) as
    | { caption: string; captions: string; image_path: string | null }
    | undefined;
  if (!row) throw new Error(`Post ${postId} not found`);

  const alreadyPublished = new Set(
    retryFailedOnly
      ? (
          db
            .prepare(
              "SELECT platform, account_id FROM post_results WHERE post_id = ? AND status = 'published'",
            )
            .all(postId) as Array<{ platform: Platform; account_id: string | null }>
        ).map((result) => `${result.platform}:${result.account_id ?? ''}`)
      : [],
  );

  /* Claim atomically so two webhook taps (or a webhook + admin retry) cannot
     publish the same post twice. Failed/partial posts remain retryable. */
  const claim = db
    .prepare(
      "UPDATE posts SET status = 'publishing' WHERE id = ? AND status IN ('pending_approval', 'failed', 'partial')",
    )
    .run(postId);
  if (claim.changes === 0) throw new Error(`Post ${postId} is not available for publishing`);

  const outcomes: PublishOutcome[] = [];
  try {
    const captions = safeCaptions(row.captions);
    const imageUrl = row.image_path ? publicMediaUrl(row.image_path) : null;

    for (const platform of targets) {
      const accounts = getAccounts(platform);
      if (accounts.length === 0) {
        const message = `No ${platform} account is connected`;
        outcomes.push({ platform, ok: false, error: message });
        recordResult(postId, platform, null, 'failed', null, message);
        continue;
      }

      for (const account of accounts) {
        if (retryFailedOnly && alreadyPublished.has(`${platform}:${account.accountId}`)) continue;
        try {
          const caption = captions[platform] ?? row.caption;
          const result = await publishers[platform](
            account,
            caption,
            imageUrl,
            row.image_path,
          );
          outcomes.push({
            platform,
            accountId: account.accountId,
            accountName: account.label ?? account.accountName ?? account.accountId,
            ok: true,
            externalId: result.externalId,
          });
          recordResult(
            postId,
            platform,
            account,
            'published',
            result.externalId,
            null,
          );
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          outcomes.push({
            platform,
            accountId: account.accountId,
            accountName: account.label ?? account.accountName ?? account.accountId,
            ok: false,
            error: message,
          });
          recordResult(postId, platform, account, 'failed', null, message);
        }
      }
    }

    const successCount = outcomes.filter((outcome) => outcome.ok).length;
    const status =
      outcomes.length > 0 && successCount === outcomes.length
        ? 'published'
        : successCount > 0
          ? 'partial'
          : 'failed';
    db.prepare('UPDATE posts SET status = ?, published_at = ? WHERE id = ?').run(
      status,
      successCount > 0 ? Date.now() : null,
      postId,
    );

    db.prepare(
      'UPDATE media_plan SET status = ?, updated_at = ? WHERE post_id = ?',
    ).run(status === 'published' ? 'published' : 'failed', Date.now(), postId);

    const summary = outcomes
      .map(
        (outcome) =>
          `${outcome.platform}${outcome.accountName ? ` (${outcome.accountName})` : ''}: ${
            outcome.ok ? `ok (${outcome.externalId})` : `FAILED - ${outcome.error}`
          }`,
      )
      .join('\n');
    await notify(`Post #${postId} publish result:\n${summary}`).catch(() => undefined);

    return outcomes;
  } catch (error) {
    db.prepare("UPDATE posts SET status = 'failed' WHERE id = ? AND status = 'publishing'").run(postId);
    const message = error instanceof Error ? error.message : String(error);
    await notify(`Post #${postId} publish error: ${message}`).catch(() => undefined);
    return outcomes;
  }
}

function safeCaptions(raw: string): Partial<Record<Platform, string>> {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Partial<Record<Platform, string>> = {};
    for (const key of ['linkedin', 'facebook', 'instagram', 'youtube'] as Platform[]) {
      const value = parsed[key];
      if (typeof value === 'string') out[key] = value;
    }
    return out;
  } catch {
    return {};
  }
}

function recordResult(
  postId: number,
  platform: Platform,
  account: StoredAccount | null,
  status: string,
  externalId: string | null,
  error: string | null,
): void {
  db.prepare(
    `INSERT INTO post_results
       (post_id, platform, account_id, account_name, status, external_id, error, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    postId,
    platform,
    account?.accountId ?? null,
    account?.accountName ?? null,
    status,
    externalId,
    error,
    Date.now(),
  );
}

export function parseTargets(value: string): Platform[] {
  return value
    .split(',')
    .map((t) => t.trim())
    .filter((t): t is Platform => ['linkedin', 'facebook', 'instagram', 'youtube'].includes(t));
}

export function defaultTargets(): Platform[] {
  return config.scheduler.targets.filter((target) =>
    ['linkedin', 'facebook', 'instagram', 'youtube'].includes(target),
  ) as Platform[];
}

/* Planner publishing path: publish one-off content to every connected account
   for the platform, optionally limited to the selected named accounts. */
export async function publishDirect(input: {
  caption: string;
  platform: Platform;
  imageUrl: string | null;
  videoSource?: string | null;
  captions?: Partial<Record<Platform, string>>;
  connectionIds?: string[];
}): Promise<{
  ok: boolean;
  externalId?: string;
  error?: string;
  results: Array<{ accountId: string; accountName: string; ok: boolean; externalId?: string; error?: string }>;
}> {
  const publisher = publishers[input.platform];
  if (!publisher) {
    return { ok: false, error: `Unsupported platform: ${input.platform}`, results: [] };
  }

  const selected = (input.connectionIds ?? []).filter(Boolean);
  const all = getAccounts(input.platform);
  const accounts = selected.length
    ? all.filter((account) => account.connectionId && selected.includes(account.connectionId))
    : all;
  if (accounts.length === 0) {
    return {
      ok: false,
      error: selected.length
        ? `No ${input.platform} account is connected for the selected account group`
        : `No ${input.platform} account is connected`,
      results: [],
    };
  }

  const caption = input.captions?.[input.platform] ?? input.caption;
  const results = [];
  for (const account of accounts) {
    try {
      const result = await publisher(account, caption, input.imageUrl, input.videoSource ?? null);
      results.push({
        accountId: account.accountId,
        accountName: account.accountName ?? account.accountId,
        ok: true,
        externalId: result.externalId,
      });
    } catch (error) {
      results.push({
        accountId: account.accountId,
        accountName: account.accountName ?? account.accountId,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const ok = results.some((result) => result.ok);
  return {
    ok,
    externalId: results.find((result) => result.ok)?.externalId,
    error: ok ? undefined : results[0]?.error ?? 'Publish failed',
    results,
  };
}
