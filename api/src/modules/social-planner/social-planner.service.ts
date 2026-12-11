import { Inject, Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConflictException, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { sql, type SQL } from 'drizzle-orm';
import { DATABASE } from '@/db/drizzle/drizzle.module';
import type { Database } from '@/db/drizzle/drizzle.client';
import { ScriptGenerator, type VideoScript } from './script.generator';
import { SocialPublisher } from './publisher';
import { plannerEnv } from './planner.env';

export type SocialBot = 'linkedin' | 'video';

export interface SeriesInput {
  topic: string;
  audience?: string;
  language?: string;
  totalDays: number;
  startDate: string;
  videoLengthSeconds?: number;
  voice?: string;
  outline?: string[];
  connectionIds?: string[];
}

export interface FestivalInput {
  date: string;
  name: string;
  region?: string;
  greeting?: string;
  theme?: string;
  hashtags?: string[];
  connectionIds?: string[];
}

interface SeriesRow {
  id: string;
  topic: string;
  audience: string;
  language: string;
  total_days: number;
  start_date: string;
  video_length_seconds: number;
  voice: string;
  status: string;
  connection_ids: string[];
}

interface DayRow {
  id: string;
  day_index: number;
  title: string;
  voiceover: string;
  on_screen: unknown;
  storyboard: unknown;
  linkedin_caption: string;
  social_caption: string;
  status: string;
}

interface CalendarRow {
  id: string;
  kind: string;
  title: string;
  platforms: string[];
  required_bots: SocialBot[];
  connection_ids: string[];
  series_day_id: string | null;
  publish_date: string;
  publish_time: string;
  can_push: boolean;
  asset_kind: string;
  asset_path: string | null;
  cover_path: string | null;
  status: string;
}

const BASE_OUTLINE = [
  'What is {topic}?',
  'Why {topic} matters',
  'Core concepts',
  'Your first example',
  'Common mistakes',
  'Best practices',
  'Hands-on practice',
  'Real-world use case',
  'Tools and workflow',
  'Recap and next steps',
];

@Injectable()
export class SocialService implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  private ticking = false;
  private readonly publishing = new Set<string>();
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly scripts: ScriptGenerator,
    private readonly publisher: SocialPublisher,
  ) {}

  onModuleInit(): void {
    if (!plannerEnv.FEATURE_SOCIAL) return;
    this.timer = setInterval(() => {
      void this.publishDue().catch((error) => {
        console.warn('[social] auto-publish failed', error instanceof Error ? error.message : error);
      });
    }, 60_000);
    this.timer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async publishDue(): Promise<void> {
    if (this.ticking) return;
    this.ticking = true;
    try {
      await this.publishDueInner();
    } finally {
      this.ticking = false;
    }
  }

  private async publishDueInner(): Promise<void> {
    const rows = await this.rows<{ id: string }>(sql`
      select c.id
        from social_calendar c
       where c.status = 'approved'
         and ((c.publish_date + c.publish_time) at time zone ${plannerEnv.SOCIAL_TIMEZONE}) <= now()
         and not exists (select 1 from social_publish_results r where r.calendar_id = c.id)
       order by c.publish_date, c.publish_time
       limit 5
    `);
    for (const row of rows) {
      if (this.publishing.has(row.id)) continue;
      try {
        await this.publishCalendar(row.id);
        await this.markPublishedMessages(row.id);
        await this.notifyPublished(row.id);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'publish failed';
        console.warn('[social] publish failed', row.id, message);
        await this.notifyFailure(row.id, message);
      }
    }
  }

  private async syncMessages(id: string): Promise<void> {
    const rows = await this.rows<{
      bot: SocialBot;
      chat_id: string | null;
      message_id: number | null;
      status: string;
    }>(sql`
      select bot, chat_id, message_id, status from social_approvals where calendar_id = ${id}
    `);
    const calendarRows = await this.rows<{ status: string }>(sql`
      select status from social_calendar where id = ${id}
    `);
    const status = calendarRows[0]?.status ?? '';
    for (const row of rows) {
      const token = this.botToken(row.bot);
      if (!token || !row.chat_id || !row.message_id) continue;
      let keyboard: Array<Array<{ text: string; callback_data: string }>>;
      if (status === 'published') {
        keyboard = [[{ text: 'Published', callback_data: 'noop' }]];
      } else if (status === 'rejected') {
        keyboard = [[{ text: 'Rejected', callback_data: 'noop' }]];
      } else if (status === 'approved') {
        keyboard = [[{ text: 'Publish now', callback_data: `publish:${id}` }, { text: 'Approved', callback_data: 'noop' }]];
      } else if (row.status === 'approved') {
        keyboard = [[{ text: 'Approved', callback_data: 'noop' }]];
      } else {
        keyboard = [[
          { text: 'Approve', callback_data: `approve:${id}` },
          { text: 'Publish', callback_data: `publish:${id}` },
          { text: 'Reject', callback_data: `reject:${id}` },
        ]];
      }
      await fetch(`https://api.telegram.org/bot${token}/editMessageReplyMarkup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: Number(row.chat_id), message_id: row.message_id, reply_markup: { inline_keyboard: keyboard } }),
      }).catch(() => undefined);
    }
  }

  private async markPublishedMessages(id: string): Promise<void> {
    const rows = await this.rows<{
      bot: SocialBot;
      chat_id: string | null;
      message_id: number | null;
    }>(sql`
      select bot, chat_id, message_id from social_approvals where calendar_id = ${id}
    `);
    for (const row of rows) {
      const token = this.botToken(row.bot);
      if (!token || !row.chat_id || !row.message_id) continue;
      await fetch(`https://api.telegram.org/bot${token}/editMessageReplyMarkup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chat_id: Number(row.chat_id),
          message_id: row.message_id,
          reply_markup: { inline_keyboard: [[{ text: 'Published', callback_data: 'noop' }]] },
        }),
      }).catch(() => undefined);
    }
  }

  private async notifyFailure(id: string, message: string): Promise<void> {
    const token = plannerEnv.TELEGRAM_VIDEO_BOT_TOKEN;
    const chatId = plannerEnv.TELEGRAM_VIDEO_CHAT_ID;
    if (!token || !chatId) return;
    const rows = await this.rows<{ title: string }>(sql`
      select title from social_calendar where id = ${id}
    `);
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: `Publish failed: ${rows[0]?.title ?? id}\n${message.slice(0, 500)}`,
      }),
    }).catch(() => undefined);
  }

  private async notifyPublished(id: string): Promise<void> {
    const token = plannerEnv.TELEGRAM_VIDEO_BOT_TOKEN;
    const chatId = plannerEnv.TELEGRAM_VIDEO_CHAT_ID;
    if (!token || !chatId) return;
    const rows = await this.rows<{ title: string }>(sql`
      select title from social_calendar where id = ${id}
    `);
    const results = await this.rows<{ platform: string; url: string | null }>(sql`
      select platform, url from social_publish_results where calendar_id = ${id}
    `);
    if (!rows[0]) return;
    const lines = results.map((r) => `${r.platform}: ${r.url ?? 'published'}`);
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: `Published: ${rows[0].title}\n${lines.join('\n')}`,
      }),
    }).catch(() => undefined);
  }

  assertAdminToken(token: string | undefined): void {
    if (!plannerEnv.FEATURE_SOCIAL) throw new ForbiddenException('Social planner is disabled');
    if (!plannerEnv.SOCIAL_ADMIN_TOKEN) {
      throw new ForbiddenException('SOCIAL_ADMIN_TOKEN is not configured');
    }
    if (!token || token !== plannerEnv.SOCIAL_ADMIN_TOKEN) {
      throw new UnauthorizedException('Invalid social admin token');
    }
  }

  assertWebhook(bot: SocialBot, secret: string): void {
    const expected =
      bot === 'linkedin'
        ? plannerEnv.TELEGRAM_LINKEDIN_WEBHOOK_SECRET
        : plannerEnv.TELEGRAM_VIDEO_WEBHOOK_SECRET;
    if (!expected || secret !== expected) {
      throw new UnauthorizedException('Invalid Telegram webhook secret');
    }
  }

  private async rows<T>(query: SQL): Promise<T[]> {
    const result = await this.db.execute(query);
    return (result as unknown as { rows: T[] }).rows;
  }

  async overview(): Promise<unknown> {
    const [statusRows, seriesRows, next, bots] = await Promise.all([
      this.rows<{ status: string; count: string }>(sql`
        select status, count(*)::text as count
          from social_calendar
         group by status
      `),
      this.rows<{ count: string }>(sql`select count(*)::text as count from social_series`),
      this.rows(sql`
        select id, publish_date as "publishDate", to_char(publish_time, 'HH24:MI') as "publishTime",
               kind, title, platforms, status
          from social_calendar
         where publish_date >= current_date
           and status not in ('superseded')
         order by publish_date, publish_time
         limit 8
      `),
      Promise.resolve(this.botStatus()),
    ]);

    const counts: Record<string, number> = {};
    for (const row of statusRows) counts[row.status] = Number(row.count);

    return {
      enabled: plannerEnv.FEATURE_SOCIAL,
      timezone: plannerEnv.SOCIAL_TIMEZONE,
      bots,
      counts,
      seriesCount: Number(seriesRows[0]?.count ?? 0),
      next,
    };
  }

  botStatus(): unknown {
    return {
      linkedin: {
        configured: Boolean(
          plannerEnv.TELEGRAM_LINKEDIN_BOT_TOKEN && plannerEnv.TELEGRAM_LINKEDIN_CHAT_ID,
        ),
        webhookSecret: Boolean(plannerEnv.TELEGRAM_LINKEDIN_WEBHOOK_SECRET),
      },
      video: {
        configured: Boolean(plannerEnv.TELEGRAM_VIDEO_BOT_TOKEN && plannerEnv.TELEGRAM_VIDEO_CHAT_ID),
        webhookSecret: Boolean(plannerEnv.TELEGRAM_VIDEO_WEBHOOK_SECRET),
      },
    };
  }

  async listCalendar(from?: string, to?: string): Promise<unknown[]> {
    const fromDate = from || '1970-01-01';
    const toDate = to || '2999-12-31';
    return this.rows(sql`
      select c.id,
             c.publish_date as "publishDate",
             to_char(c.publish_time, 'HH24:MI') as "publishTime",
             c.kind,
             c.title,
             c.platforms,
             c.required_bots as "requiredBots",
             c.connection_ids as "connectionIds",
             c.asset_kind as "assetKind",
             c.asset_path as "assetPath",
             c.cover_path as "coverPath",
             c.captions,
             c.storyboard,
             c.status,
             c.series_id as "seriesId",
             c.series_day_id as "seriesDayId",
             c.festival_id as "festivalId",
             c.created_at as "createdAt",
             c.generation_started_at as "generationStartedAt",
             ((c.publish_date + c.publish_time) at time zone ${plannerEnv.SOCIAL_TIMEZONE}) as "publishAt",
             ((c.publish_date + c.publish_time) at time zone ${plannerEnv.SOCIAL_TIMEZONE}) <= now() as "canPush",
             coalesce((
               select json_agg(json_build_object('bot', a.bot, 'status', a.status) order by a.bot)
                 from social_approvals a
                where a.calendar_id = c.id
             ), '[]'::json) as approvals
        from social_calendar c
       where c.publish_date between ${fromDate}::date and ${toDate}::date
       order by c.publish_date, c.publish_time
    `);
  }

  async createSeries(input: SeriesInput): Promise<unknown> {
    const totalDays = Math.max(1, Math.min(365, Math.trunc(input.totalDays)));
    const startDate = input.startDate;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      throw new ConflictException('startDate must be YYYY-MM-DD');
    }
    const outline = input.outline?.length
      ? input.outline.filter(Boolean).slice(0, totalDays)
      : this.buildOutline(input.topic, totalDays);

    while (outline.length < totalDays) {
      outline.push(`${input.topic}: deep dive ${outline.length + 1}`);
    }

    const seriesRows = await this.rows<SeriesRow>(sql`
      insert into social_series
        (topic, audience, language, total_days, start_date, video_length_seconds, voice, connection_ids)
      values
        (${input.topic}, ${input.audience ?? 'beginners'}, ${input.language ?? 'en'},
         ${totalDays}, ${startDate}::date, ${input.videoLengthSeconds ?? 60},
         ${input.voice ?? 'en_US-amy-medium'}, ${sql.param(input.connectionIds ?? [])}::text[])
      returning id, topic, audience, language, total_days, start_date, video_length_seconds, voice, status, connection_ids
    `);
    const series = seriesRows[0]!;

    for (let i = 0; i < totalDays; i += 1) {
      const title = outline[i]!;
      const nextTitle = outline[i + 1] ?? null;
      const content = this.buildDayContent(
        input.topic,
        input.audience ?? 'beginners',
        i + 1,
        totalDays,
        title,
        nextTitle,
      );
      await this.db.execute(sql`
        insert into social_series_days
          (series_id, day_index, title, voiceover, on_screen, storyboard, linkedin_caption, social_caption)
        values
          (${series.id}, ${i + 1}, ${title}, ${content.voiceover},
           ${JSON.stringify(content.onScreen)}::jsonb,
           ${JSON.stringify(content.storyboard)}::jsonb,
           ${content.linkedinCaption}, ${content.socialCaption})
      `);
    }

    return this.getSeries(series.id);
  }

  async listSeries(): Promise<unknown[]> {
    return this.rows(sql`
      select s.id, s.topic, s.audience, s.language, s.total_days as "totalDays",
             s.start_date as "startDate", s.video_length_seconds as "videoLengthSeconds",
             s.voice, s.status, s.created_at as "createdAt",
             count(d.id)::int as "dayCount",
             count(d.id) filter (where d.status = 'scheduled')::int as "scheduledCount",
             count(d.id) filter (where d.status = 'published')::int as "publishedCount"
        from social_series s
        left join social_series_days d on d.series_id = s.id
       group by s.id
       order by s.created_at desc
    `);
  }

  async getSeries(id: string): Promise<unknown> {
    const series = await this.rows(sql`
      select id, topic, audience, language, total_days as "totalDays",
             start_date as "startDate", video_length_seconds as "videoLengthSeconds",
             voice, status, created_at as "createdAt"
        from social_series
       where id = ${id}
    `);
    if (!series[0]) throw new NotFoundException('Series not found');
    const days = await this.rows(sql`
      select id, day_index as "dayIndex", title, voiceover, on_screen as "onScreen",
             storyboard, linkedin_caption as "linkedinCaption",
             social_caption as "socialCaption", status
        from social_series_days
       where series_id = ${id}
       order by day_index
    `);
    return { series: series[0], days };
  }

  async activateSeries(id: string): Promise<unknown> {
    const series = (await this.rows<SeriesRow>(sql`
      select id, topic, audience, language, total_days, start_date, video_length_seconds, voice, status, connection_ids
        from social_series where id = ${id}
    `))[0];
    if (!series) throw new NotFoundException('Series not found');

    const days = await this.rows<DayRow>(sql`
      select id, day_index, title, voiceover, on_screen, storyboard,
             linkedin_caption, social_caption, status
        from social_series_days
       where series_id = ${id}
       order by day_index
    `);

    let created = 0;
    let skipped = 0;
    for (const day of days) {
      const existing = await this.rows<{ id: string }>(sql`
        select id from social_calendar where series_day_id = ${day.id} limit 1
      `);
      if (existing.length) {
        skipped += 1;
        continue;
      }

      const festival = await this.rows<{ id: string }>(sql`
        select id from social_festivals
         where festival_date = (${series.start_date}::date + ${day.day_index - 1}::int)
           and enabled = true
         limit 1
      `);
      if (festival.length) {
        await this.db.execute(sql`
          update social_series_days set status = 'skipped', updated_at = now() where id = ${day.id}
        `);
        skipped += 1;
        continue;
      }

      const captions = {
        default: day.social_caption,
        linkedin: day.linkedin_caption,
        instagram: day.social_caption,
        facebook: day.social_caption,
      };

      const inserted = await this.rows<{ id: string }>(sql`
        insert into social_calendar
          (publish_date, publish_time, kind, title, series_id, series_day_id,
           platforms, required_bots, connection_ids, asset_kind, captions, storyboard, status)
        values
          (${series.start_date}::date + ${day.day_index - 1}::int, '09:00'::time, 'series',
           ${day.title}, ${series.id}, ${day.id},
           '{linkedin,instagram,facebook}'::text[], '{linkedin,video}'::text[],
           ${sql.param(series.connection_ids ?? [])}::text[],
           'image', ${JSON.stringify(captions)}::jsonb,
           ${JSON.stringify(day.storyboard)}::jsonb, 'planned')
        returning id
      `);
      await this.db.execute(sql`
        insert into social_jobs (calendar_id, type, run_at)
        values (
          ${inserted[0]!.id}, 'generate',
          ((${series.start_date}::date + ${day.day_index - 1}::int - 3) + time '07:00')
            at time zone ${plannerEnv.SOCIAL_TIMEZONE}
        )
        on conflict (calendar_id, type) do nothing
      `);
      await this.db.execute(sql`
        update social_series_days set status = 'scheduled', updated_at = now() where id = ${day.id}
      `);
      created += 1;
    }

    await this.db.execute(sql`
      update social_series set status = 'active', updated_at = now() where id = ${id}
    `);
    return { seriesId: id, created, skipped };
  }

  async listFestivals(): Promise<unknown[]> {
    return this.rows(sql`
      select id, festival_date as "date", name, region, greeting, theme, hashtags, enabled,
             connection_ids as "connectionIds", created_at as "createdAt"
        from social_festivals
       order by festival_date, name
    `);
  }

  async createManualItem(input: {
    date: string;
    time?: string;
    title: string;
    platforms: Array<'linkedin' | 'instagram' | 'facebook' | 'youtube'>;
    caption: string;
    coverPath?: string;
    assetPath?: string;
    assetKind?: 'image' | 'video';
    captions?: Partial<Record<'linkedin' | 'instagram' | 'facebook' | 'youtube', string>>;
    day?: number;
    connectionIds?: string[];
  }): Promise<unknown> {
    const platforms = input.platforms.filter((platform) =>
      ['linkedin', 'instagram', 'facebook', 'youtube'].includes(platform),
    );
    if (!platforms.length) throw new ConflictException('At least one platform is required');
    const requiredBots: SocialBot[] = [];
    if (platforms.includes('linkedin')) requiredBots.push('linkedin');
    if (platforms.includes('instagram') || platforms.includes('facebook') || platforms.includes('youtube')) requiredBots.push('video');
    const captions = {
      default: input.caption,
      linkedin: input.captions?.linkedin ?? input.caption,
      instagram: input.captions?.instagram ?? input.caption,
      facebook: input.captions?.facebook ?? input.caption,
    };
    const rows = await this.rows<{ id: string }>(sql`
      insert into social_calendar
        (publish_date, publish_time, kind, title, platforms, required_bots,
         connection_ids, asset_kind, asset_path, cover_path, captions, storyboard, status)
      values
        (${input.date}::date, ${input.time ?? '09:00'}::time, 'manual', ${input.title},
         ${sql.param(platforms)}::text[], ${sql.param(requiredBots)}::text[],
         ${sql.param(input.connectionIds ?? [])}::text[],
         ${input.assetKind ?? 'image'}, ${input.assetPath ?? null}, ${input.coverPath ?? null},
         ${JSON.stringify(captions)}::jsonb,
         ${JSON.stringify({ template: 'manual', title: input.title, ...(input.day ? { day: input.day } : {}) })}::jsonb,
         'planned')
      returning id
    `);
    return { calendarId: rows[0]!.id };
  }

  async createFestival(input: FestivalInput): Promise<unknown> {
    const rows = await this.rows(sql`
      insert into social_festivals (festival_date, name, region, greeting, theme, hashtags, connection_ids)
      values (${input.date}::date, ${input.name}, ${input.region ?? 'India'},
              ${input.greeting ?? `Happy ${input.name}!`}, ${input.theme ?? 'festival'},
              ${sql.param(input.hashtags ?? [])}::text[],
              ${sql.param(input.connectionIds ?? [])}::text[])
      on conflict (festival_date, name) do update
        set greeting = excluded.greeting, theme = excluded.theme,
            hashtags = excluded.hashtags, enabled = true
      returning id, festival_date as "date", name, region, greeting, theme, hashtags, enabled
    `);
    return rows[0];
  }

  async scheduleFestival(id: string): Promise<unknown> {
    const festival = (await this.rows<{
      id: string;
      date: string;
      name: string;
      greeting: string;
      hashtags: string[];
      connectionIds: string[];
    }>(sql`
      select id, festival_date as date, name, greeting, hashtags, connection_ids as "connectionIds"
        from social_festivals where id = ${id}
    `))[0];
    if (!festival) throw new NotFoundException('Festival not found');

    const existing = await this.rows<{ id: string }>(sql`
      select id from social_calendar where festival_id = ${id} limit 1
    `);
    if (existing.length) return { calendarId: existing[0]!.id, created: false };

    // Festival replaces the normal series post for that date.
    await this.db.execute(sql`
      update social_calendar
         set status = 'superseded', updated_at = now()
       where publish_date = ${festival.date}::date
         and kind = 'series'
         and status in ('planned', 'script_ready', 'video_ready', 'pending_approval')
    `);

    const tags = (festival.hashtags ?? []).map((tag) => (tag.startsWith('#') ? tag : `#${tag}`));
    const caption = `${festival.greeting}\n\nWishing you joy and success from all of us at Kavi Solutions.\n\n${tags.join(' ')}`.trim();
    const captions = {
      default: caption,
      linkedin: caption,
      instagram: caption,
      facebook: caption,
    };

    const rows = await this.rows<{ id: string }>(sql`
      insert into social_calendar
        (publish_date, publish_time, kind, title, festival_id,
         platforms, required_bots, connection_ids, asset_kind, captions, storyboard, status)
      values
        (${festival.date}::date, '09:00'::time, 'festival', ${festival.name}, ${festival.id},
         '{linkedin,instagram,facebook}'::text[], '{linkedin,video}'::text[],
         ${sql.param(festival.connectionIds ?? [])}::text[],
         'image', ${JSON.stringify(captions)}::jsonb,
         ${JSON.stringify({ template: 'festival', name: festival.name, greeting: festival.greeting })}::jsonb,
         'planned')
      returning id
    `);
    await this.db.execute(sql`
      insert into social_jobs (calendar_id, type, run_at)
      values (
        ${rows[0]!.id}, 'generate',
        ((${festival.date}::date - 7) + time '07:00') at time zone ${plannerEnv.SOCIAL_TIMEZONE}
      )
      on conflict (calendar_id, type) do nothing
    `);

    return { calendarId: rows[0]!.id, created: true };
  }

  async approveCalendar(id: string): Promise<unknown> {
    const calendar = await this.getCalendarRow(id);
    for (const bot of calendar.required_bots) {
      await this.upsertApproval(id, bot, 'approved', 'admin');
    }
    await this.db.execute(sql`
      update social_calendar set status = 'approved', updated_at = now() where id = ${id}
    `);
    if (calendar.can_push) {
      const published = (await this.publishCalendar(id)) as { results?: unknown[] };
      await this.syncMessages(id);
      return { calendarId: id, status: 'published', results: published.results };
    }
    await this.syncMessages(id);
    return { calendarId: id, status: 'approved' };
  }

  async rejectCalendar(id: string): Promise<unknown> {
    await this.getCalendarRow(id);
    await this.db.execute(sql`
      update social_approvals set status = 'rejected', acted_at = now() where calendar_id = ${id}
    `);
    await this.db.execute(sql`
      update social_calendar set status = 'rejected', updated_at = now() where id = ${id}
    `);
    await this.syncMessages(id);
    return { calendarId: id, status: 'rejected' };
  }

  async publishCalendar(id: string, options: { force?: boolean } = {}): Promise<unknown> {
    if (this.publishing.has(id)) {
      throw new ConflictException('Publish already in progress for this item');
    }
    this.publishing.add(id);
    try {
      return await this.publishCalendarInner(id, options);
    } finally {
      this.publishing.delete(id);
    }
  }

  private async publishCalendarInner(id: string, options: { force?: boolean } = {}): Promise<unknown> {
    const calendar = await this.getCalendarRow(id);
    if (calendar.status !== 'approved') {
      throw new ConflictException(`Calendar item is ${calendar.status}, not approved`);
    }
    if (!calendar.can_push && !options.force) {
      throw new ConflictException(
        `Publishing opens on ${calendar.publish_date} at ${calendar.publish_time}`,
      );
    }

    const captionRows = await this.rows<{ captions: Record<string, string> }>(sql`
      select captions from social_calendar where id = ${id}
    `);
    const captions = captionRows[0]?.captions ?? {};

    const results = [];
    const coverUrl = await this.ensureCover(calendar, captions);
    for (const platform of calendar.platforms as Array<'linkedin' | 'instagram' | 'facebook' | 'youtube'>) {
      const caption = captions[platform] ?? captions.default ?? calendar.title;
      try {
        const published = await this.publisher.publish(platform, caption, {
          coverUrl,
          videoUrl: calendar.asset_path,
        }, {
          title: calendar.title,
          youtubeRefreshToken: platform === 'youtube' ? await this.getSetting('youtube_refresh_token') : null,
          connectionIds: calendar.connection_ids ?? [],
        });
        const rows = await this.rows(sql`
          insert into social_publish_results (calendar_id, platform, status, external_id, url)
          values (${id}, ${platform}, 'published', ${published.externalId}, ${published.url ?? null})
          returning id, platform, status, external_id as "externalId", url, created_at as "createdAt"
        `);
        results.push(rows[0]);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'publish failed';
        await this.db.execute(sql`
          insert into social_publish_results (calendar_id, platform, status, error)
          values (${id}, ${platform}, 'failed', ${message.slice(0, 500)})
        `);
        throw new ConflictException(`${platform}: ${message}`);
      }
    }

    await this.db.execute(sql`
      update social_calendar set status = 'published', updated_at = now() where id = ${id}
    `);
    if (calendar.series_day_id) {
      await this.db.execute(sql`
        update social_series_days set status = 'published', updated_at = now()
         where id = ${calendar.series_day_id}
      `);
    }
    await this.syncMessages(id);
    return { calendarId: id, status: 'published', results };
  }

  async updateCaptions(
    id: string,
    captions: Partial<Record<'linkedin' | 'instagram' | 'facebook' | 'youtube', string>>,
  ): Promise<unknown> {
    const exists = await this.rows(sql`select id from social_calendar where id = ${id}`);
    if (!exists[0]) throw new NotFoundException('Calendar item not found');
    await this.db.execute(sql`
      update social_calendar
         set captions = captions || ${JSON.stringify(captions)}::jsonb,
             updated_at = now()
       where id = ${id}
    `);
    return { calendarId: id };
  }

  async updateAssets(
    id: string,
    input: { coverPath?: string | null; assetPath?: string | null; assetKind?: 'image' | 'video' },
  ): Promise<unknown> {
    const exists = await this.rows(sql`select id from social_calendar where id = ${id}`);
    if (!exists[0]) throw new NotFoundException('Calendar item not found');
    await this.db.execute(sql`
      update social_calendar
         set cover_path = coalesce(${input.coverPath ?? null}::text, cover_path),
             asset_path = coalesce(${input.assetPath ?? null}::text, asset_path),
             asset_kind = coalesce(${input.assetKind ?? null}::text, asset_kind),
             status = case when ${input.assetPath ?? null}::text is not null
                           then 'video_ready' else status end,
             updated_at = now()
       where id = ${id}
    `);
    return { calendarId: id };
  }

  async regenerateAssets(id: string): Promise<unknown> {
    const exists = await this.rows(sql`select id from social_calendar where id = ${id}`);
    if (!exists[0]) throw new NotFoundException('Calendar item not found');
    const approvals = await this.rows<{ bot: SocialBot; chat_id: string | null; message_id: number | null }>(sql`
      select bot, chat_id, message_id from social_approvals where calendar_id = ${id}
    `);
    for (const row of approvals) {
      const token = this.botToken(row.bot);
      if (!token || !row.chat_id || !row.message_id) continue;
      await fetch(`https://api.telegram.org/bot${token}/editMessageReplyMarkup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chat_id: Number(row.chat_id),
          message_id: row.message_id,
          reply_markup: { inline_keyboard: [[{ text: 'Regenerating', callback_data: 'noop' }]] },
        }),
      }).catch(() => undefined);
    }
    await this.db.execute(sql`
      update social_calendar
         set cover_path = null,
             asset_path = null,
             status = 'script_ready',
             generation_started_at = now(),
             updated_at = now()
       where id = ${id}
    `);
    await this.db.execute(sql`delete from social_approvals where calendar_id = ${id}`);
    return { calendarId: id, status: 'script_ready' };
  }

  async saveScript(id: string, script: VideoScript, day?: number): Promise<unknown> {
    const exists = await this.rows(sql`select id from social_calendar where id = ${id}`);
    if (!exists[0]) throw new NotFoundException('Calendar item not found');

    const patch: Record<string, unknown> = {
      script,
      scriptModel: 'manual',
      scriptGeneratedAt: new Date().toISOString(),
    };
    if (day !== undefined) patch.day = day;
    await this.db.execute(sql`
      update social_calendar
         set storyboard = storyboard || ${JSON.stringify(patch)}::jsonb,
             status = case when status = 'planned' then 'script_ready' else status end,
             updated_at = now()
       where id = ${id}
    `);
    await this.db.execute(sql`
      update social_jobs set status = 'done', updated_at = now()
       where calendar_id = ${id} and type = 'generate' and status in ('pending', 'running')
    `);
    return { calendarId: id, scenes: script.scenes.length, script };
  }

  async generateScript(id: string): Promise<unknown> {
    const rows = await this.rows<{
      id: string;
      title: string;
      kind: string;
      storyboard: Record<string, unknown>;
      topic: string | null;
      audience: string | null;
      language: string | null;
      total_days: number | null;
    }>(sql`
      select c.id, c.title, c.kind, c.storyboard,
             s.topic, s.audience, s.language, s.total_days
        from social_calendar c
        left join social_series s on s.id = c.series_id
       where c.id = ${id}
    `);
    const row = rows[0];
    if (!row) throw new NotFoundException('Calendar item not found');

    const storyboard = (row.storyboard ?? {}) as Record<string, unknown>;
    const script = await this.scripts.generate({
      title: row.title,
      day: typeof storyboard.day === 'number' ? storyboard.day : undefined,
      totalDays: row.total_days ?? (typeof storyboard.totalDays === 'number' ? storyboard.totalDays : undefined),
      topic: row.topic ?? undefined,
      audience: row.audience ?? undefined,
      language: row.language ?? undefined,
      notes: Array.isArray(storyboard.points)
        ? (storyboard.points as string[]).join('; ')
        : undefined,
    });

    const patch = {
      script,
      scriptModel: this.scripts.model,
      scriptGeneratedAt: new Date().toISOString(),
    };
    await this.db.execute(sql`
      update social_calendar
         set storyboard = storyboard || ${JSON.stringify(patch)}::jsonb,
             status = case when status = 'planned' then 'script_ready' else status end,
             generation_started_at = coalesce(generation_started_at, now()),
             updated_at = now()
       where id = ${id}
    `);
    await this.db.execute(sql`
      update social_jobs set status = 'done', updated_at = now()
       where calendar_id = ${id} and type = 'generate' and status in ('pending', 'running')
    `);

    return {
      calendarId: id,
      model: this.scripts.model,
      scenes: script.scenes.length,
      script,
    };
  }

  private async getSetting(key: string): Promise<string | null> {
    const rows = await this.rows<{ value: string }>(sql`
      select value from social_settings where key = ${key}
    `);
    return rows[0]?.value ?? null;
  }

  private async setSetting(key: string, value: string): Promise<void> {
    await this.db.execute(sql`
      insert into social_settings (key, value, updated_at)
      values (${key}, ${value}, now())
      on conflict (key) do update set value = excluded.value, updated_at = now()
    `);
  }

  async youtubeAuthUrl(): Promise<string> {
    if (!plannerEnv.GOOGLE_CLIENT_ID || !plannerEnv.SOCIAL_ADMIN_TOKEN) {
      throw new ConflictException('Google OAuth client or admin token is not configured');
    }
    const redirect = `${plannerEnv.SOCIAL_PUBLIC_URL.replace(/\/$/, '')}/api/admin/social/youtube/callback`;
    const state = randomUUID();
    await this.setSetting('youtube_oauth_state', `${state}:${Date.now()}`);
    const params = new URLSearchParams({
      client_id: plannerEnv.GOOGLE_CLIENT_ID,
      redirect_uri: redirect,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly',
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
      state,
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async handleYoutubeCallback(code: string, state: string): Promise<unknown> {
    const stored = await this.getSetting('youtube_oauth_state');
    const [expected, stamp] = (stored ?? '').split(':');
    const fresh = stamp ? Date.now() - Number(stamp) < 15 * 60 * 1000 : false;
    if (!expected || state !== expected || !fresh) {
      throw new ForbiddenException('Invalid or expired OAuth state');
    }
    await this.db.execute(sql`delete from social_settings where key = 'youtube_oauth_state'`);
    if (!plannerEnv.GOOGLE_CLIENT_ID || !plannerEnv.GOOGLE_CLIENT_SECRET) {
      throw new ConflictException('Google OAuth client is not configured');
    }
    const redirect = `${plannerEnv.SOCIAL_PUBLIC_URL.replace(/\/$/, '')}/api/admin/social/youtube/callback`;
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: plannerEnv.GOOGLE_CLIENT_ID,
        client_secret: plannerEnv.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirect,
        grant_type: 'authorization_code',
      }),
    });
    const data = (await response.json().catch(() => null)) as
      | { refresh_token?: string; access_token?: string; error_description?: string }
      | null;
    if (!response.ok || !data?.refresh_token) {
      throw new ConflictException(`YouTube token exchange failed: ${data?.error_description ?? response.status}`);
    }
    await this.setSetting('youtube_refresh_token', data.refresh_token);

    let channel: string | null = null;
    try {
      const info = await fetch(
        'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
        { headers: { authorization: `Bearer ${data.access_token}` } },
      );
      const body = (await info.json()) as { items?: Array<{ snippet?: { title?: string } }> };
      channel = body.items?.[0]?.snippet?.title ?? null;
    } catch {
      channel = null;
    }
    if (channel) await this.setSetting('youtube_channel', channel);
    return { ok: true, channel };
  }

  private async ensureCover(
    calendar: CalendarRow,
    captions: Record<string, string>,
  ): Promise<string | null> {
    if (calendar.cover_path) return calendar.cover_path;
    if (calendar.asset_path && /^https?:\/\//i.test(calendar.asset_path)) {
      return calendar.asset_path;
    }

    const base = plannerEnv.SOCIAL_AGENT_URL.replace(/\/$/, "");
    const token = plannerEnv.SOCIAL_AGENT_ADMIN_TOKEN;
    if (!base || !token) return null;

    const caption = captions.default || captions.instagram || calendar.title;
    const prompt = `${calendar.title}. ${caption.slice(0, 280)}`;
    try {
      const response = await fetch(`${base}/admin/generate-image`, {
        method: "POST",
        headers: {
          "x-admin-token": token,
          "content-type": "application/json",
        },
        body: JSON.stringify({ prompt }),
        signal: AbortSignal.timeout(120_000),
      });
      const data = (await response.json().catch(() => null)) as
        | { url?: string; error?: string }
        | null;
      if (!response.ok || !data?.url) return null;
      await this.db.execute(sql`
        update social_calendar set cover_path = ${data.url}, updated_at = now() where id = ${calendar.id}
      `);
      calendar.cover_path = data.url;
      return data.url;
    } catch {
      return null;
    }
  }

  async notifyCalendar(id: string): Promise<unknown> {
    const calendar = await this.getCalendarRow(id);
    const captionRows = await this.rows<{ captions: Record<string, string> }>(sql`
      select captions from social_calendar where id = ${id}
    `);
    const captions = captionRows[0]?.captions ?? {};
    const sent = [];
    const coverUrl = await this.ensureCover(calendar, captions);

    for (const bot of calendar.required_bots) {
      const token =
        bot === 'linkedin'
          ? plannerEnv.TELEGRAM_LINKEDIN_BOT_TOKEN
          : plannerEnv.TELEGRAM_VIDEO_BOT_TOKEN;
      const chatId =
        bot === 'linkedin'
          ? plannerEnv.TELEGRAM_LINKEDIN_CHAT_ID
          : plannerEnv.TELEGRAM_VIDEO_CHAT_ID;
      if (!token || !chatId) {
        throw new ForbiddenException(`Telegram ${bot} bot is not configured`);
      }

      const caption =
        bot === 'linkedin'
          ? captions.linkedin || captions.default || calendar.title
          : captions.instagram || captions.default || calendar.title;
      const text = [
        `${calendar.title}`,
        '',
        caption,
        '',
        bot === 'linkedin' ? 'Approve for LinkedIn?' : 'Approve for Instagram + Facebook?',
      ].join('\n');

      const replyMarkup = {
        inline_keyboard: [
          [
            { text: 'Approve', callback_data: `approve:${id}` },
            { text: 'Reject', callback_data: `reject:${id}` },
          ],
        ],
      };
      const imageUrl =
        coverUrl || calendar.cover_path || (calendar.asset_kind === 'image' ? calendar.asset_path : null);
      const videoUrl = calendar.asset_kind === 'video' ? calendar.asset_path : null;
      const mediaUrl = videoUrl || imageUrl;
      const method = mediaUrl
        ? videoUrl
          ? 'sendVideo'
          : 'sendPhoto'
        : 'sendMessage';
      const payload = mediaUrl
        ? {
            chat_id: chatId,
            [videoUrl ? 'video' : 'photo']: mediaUrl,
            caption: text.slice(0, 1024),
            reply_markup: replyMarkup,
          }
        : {
            chat_id: chatId,
            text: text.slice(0, 4096),
            reply_markup: replyMarkup,
          };
      const mediaTail = mediaUrl && mediaUrl.includes('/media/') ? mediaUrl.split('/media/')[1] : undefined;
      const mediaName = mediaTail ? mediaTail.split('?')[0] : undefined;
      const localPath = mediaName ? `/media/${mediaName}` : null;
      let response: Response;
      if (method === 'sendPhoto' && localPath && existsSync(localPath)) {
        const form = new (globalThis as any).FormData();
        form.append('chat_id', String(chatId));
        form.append('caption', text.slice(0, 1024));
        form.append('reply_markup', JSON.stringify(replyMarkup));
        form.append(
          'photo',
          new (globalThis as any).Blob([readFileSync(localPath)], { type: 'image/jpeg' }),
          basename(localPath),
        );
        response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
          method: 'POST',
          body: form,
        });
      } else {
        response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; result?: { message_id?: number }; description?: string }
        | null;
      if (!response.ok || !data?.ok) {
        throw new ForbiddenException(`Telegram ${bot} send failed: ${data?.description ?? response.status}`);
      }

      await this.db.execute(sql`
        insert into social_approvals (calendar_id, bot, chat_id, message_id, status)
        values (${id}, ${bot}, ${String(chatId)}, ${data.result?.message_id ?? null}, 'pending')
        on conflict (calendar_id, bot) do update
          set status = 'pending', chat_id = excluded.chat_id,
              message_id = excluded.message_id, acted_by = null, acted_at = null
      `);
      sent.push({ bot, messageId: data.result?.message_id ?? null });
    }

    await this.db.execute(sql`
      update social_calendar set status = 'pending_approval', updated_at = now() where id = ${id}
    `);
    return { calendarId: id, sent, status: 'pending_approval' };
  }

  async listJobs(limit = 100): Promise<unknown[]> {
    return this.rows(sql`
      select j.id, j.calendar_id as "calendarId", j.type, j.run_at as "runAt",
             j.status, j.attempts, j.last_error as "lastError",
             c.title, c.publish_date as "publishDate", c.status as "calendarStatus"
        from social_jobs j
        join social_calendar c on c.id = j.calendar_id
       order by j.run_at desc
       limit ${limit}
    `);
  }

  private botToken(bot: SocialBot): string | undefined {
    return bot === 'linkedin'
      ? plannerEnv.TELEGRAM_LINKEDIN_BOT_TOKEN
      : plannerEnv.TELEGRAM_VIDEO_BOT_TOKEN;
  }

  private async ackCallback(bot: SocialBot, callbackId: string | undefined, text: string): Promise<void> {
    const token = this.botToken(bot);
    if (!token || !callbackId) return;
    await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ callback_query_id: callbackId, text, show_alert: false }),
    }).catch(() => undefined);
  }

  private async clearButtons(
    bot: SocialBot,
    chatId: number | undefined,
    messageId: number | undefined,
    label: string,
  ): Promise<void> {
    const token = this.botToken(bot);
    if (!token || !chatId || !messageId) return;
    await fetch(`https://api.telegram.org/bot${token}/editMessageReplyMarkup`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        reply_markup: {
          inline_keyboard: [[{ text: label, callback_data: 'noop' }]],
        },
      }),
    }).catch(() => undefined);
  }

  async processTelegram(
    bot: SocialBot,
    update: {
      callback_query?: {
        id?: string;
        data?: string;
        message?: { message_id?: number; chat?: { id?: number } };
      };
    },
  ): Promise<unknown> {
    const data = update.callback_query?.data;
    if (!data) return { ok: true, ignored: true };
    const [action, rawId] = data.split(':');
    if (!rawId || !['approve', 'reject', 'publish'].includes(action ?? '')) {
      return { ok: true, ignored: true };
    }

    const calendar = await this.getCalendarRow(rawId);
    if (!calendar.required_bots.includes(bot)) {
      return { ok: true, ignored: true, reason: `bot ${bot} not required` };
    }

    if (action === 'publish') {
      if (calendar.status !== 'approved') {
        await this.ackCallback(bot, update.callback_query?.id, 'Approve with both bots first');
        return { ok: true, action, calendarId: rawId, status: calendar.status };
      }
      try {
        const published = (await this.publishCalendar(rawId, { force: true })) as { results?: unknown[] };
        await this.ackCallback(bot, update.callback_query?.id, 'Published');
        await this.markPublishedMessages(rawId);
        return { ok: true, action, calendarId: rawId, status: 'published', results: published.results };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'publish failed';
        await this.ackCallback(bot, update.callback_query?.id, message.slice(0, 180));
        return { ok: false, action, calendarId: rawId, error: message };
      }
    }

    const status = action === 'approve' ? 'approved' : 'rejected';
    await this.upsertApproval(
      rawId,
      bot,
      status,
      `telegram:${update.callback_query?.message?.chat?.id ?? 'unknown'}`,
      update.callback_query?.message?.message_id,
      update.callback_query?.message?.chat?.id,
    );

    if (status === 'rejected') {
      await this.db.execute(sql`
        update social_calendar set status = 'rejected', updated_at = now() where id = ${rawId}
      `);
      await this.ackCallback(bot, update.callback_query?.id, 'Rejected');
      await this.clearButtons(
        bot,
        update.callback_query?.message?.chat?.id,
        update.callback_query?.message?.message_id,
        'Rejected',
      );
      return { ok: true, action, calendarId: rawId, status: 'rejected' };
    }

    const approvals = await this.rows<{ bot: string; status: string }>(sql`
      select bot, status from social_approvals where calendar_id = ${rawId}
    `);
    const approved = new Set(approvals.filter((a) => a.status === 'approved').map((a) => a.bot));
    const allApproved = calendar.required_bots.every((required) => approved.has(required));
    const nextStatus = allApproved ? 'approved' : 'pending_approval';
    await this.db.execute(sql`
      update social_calendar set status = ${nextStatus}, updated_at = now() where id = ${rawId}
    `);

    const due = allApproved && calendar.can_push;
    if (due) {
      try {
        const published = (await this.publishCalendar(rawId)) as { results?: unknown[] };
        await this.ackCallback(bot, update.callback_query?.id, 'Approved and published');
        await this.markPublishedMessages(rawId);
        return { ok: true, action, calendarId: rawId, status: 'published', results: published.results };
      } catch (error) {
        console.warn('[social] immediate publish failed', error instanceof Error ? error.message : error);
      }
    }

    await this.ackCallback(bot, update.callback_query?.id, 'Approved');
    await this.clearButtons(
      bot,
      update.callback_query?.message?.chat?.id,
      update.callback_query?.message?.message_id,
      allApproved ? 'Approved · scheduled' : 'Approved',
    );
    return { ok: true, action, calendarId: rawId, status: nextStatus };
  }

  private async getCalendarRow(id: string): Promise<CalendarRow> {
    const rows = await this.rows<CalendarRow>(sql`
      select id, kind, title, platforms, required_bots, connection_ids, series_day_id,
             publish_date, publish_time, asset_kind, asset_path, cover_path,
             ((publish_date + publish_time) at time zone ${plannerEnv.SOCIAL_TIMEZONE}) <= now() as can_push,
             status
        from social_calendar where id = ${id}
    `);
    if (!rows[0]) throw new NotFoundException('Calendar item not found');
    return rows[0];
  }

  private async upsertApproval(
    calendarId: string,
    bot: SocialBot,
    status: 'approved' | 'rejected',
    actedBy: string,
    messageId?: number,
    chatId?: number,
  ): Promise<void> {
    await this.db.execute(sql`
      insert into social_approvals (calendar_id, bot, chat_id, message_id, status, acted_by, acted_at)
      values (${calendarId}, ${bot}, ${chatId ? String(chatId) : null}, ${messageId ?? null},
              ${status}, ${actedBy}, now())
      on conflict (calendar_id, bot) do update
        set status = excluded.status, acted_by = excluded.acted_by,
            acted_at = now(), message_id = excluded.message_id, chat_id = excluded.chat_id
    `);
  }

  private buildOutline(topic: string, days: number): string[] {
    return Array.from({ length: days }, (_, index) => {
      const base = BASE_OUTLINE[index % BASE_OUTLINE.length]!;
      const round = Math.floor(index / BASE_OUTLINE.length);
      const title = base.replaceAll('{topic}', topic);
      return round === 0 ? title : `${title} — part ${round + 1}`;
    });
  }

  private buildDayContent(
    topic: string,
    audience: string,
    day: number,
    totalDays: number,
    title: string,
    nextTitle: string | null,
  ): {
    voiceover: string;
    onScreen: string[];
    storyboard: unknown;
    linkedinCaption: string;
    socialCaption: string;
  } {
    const next = nextTitle ? `Tomorrow: ${nextTitle}.` : `That completes ${topic}.`;
    const voiceover = [
      `Day ${day} of ${totalDays}. Today: ${title}.`,
      `Start with the smallest useful example. Change one thing. See what happens.`,
      `The goal is not to memorise every detail. The goal is to understand the one idea, see it working, and know when to use it.`,
      `If you can explain it in one sentence, you understand it.`,
      next,
    ].join(' ');

    const onScreen = [title, `Day ${day} / ${totalDays}`, `For ${audience}`];
    const linkedinCaption = [
      title,
      '',
      `Day ${day}/${totalDays} of ${topic}.`,
      '',
      `Start with the smallest useful example. Change one thing. See what happens.`,
      '',
      `Follow for daily ${topic} lessons.`,
      '',
      `#${topic.replace(/[^a-zA-Z0-9]+/g, '')} #SoftwareEngineering #Learning`,
    ]
      .join('\n')
      .trim();
    const socialCaption = [
      title,
      '',
      `Day ${day}/${totalDays} of ${topic}.`,
      '',
      `One idea. One example. One minute.`,
      '',
      `#${topic.replace(/[^a-zA-Z0-9]+/g, '')} #Shorts #Learning`,
    ]
      .join('\n')
      .trim();

    return {
      voiceover,
      onScreen,
      storyboard: {
        template: 'concept',
        title,
        day,
        totalDays,
        audience,
        points: [
          'Start with the smallest useful example',
          'Change one thing',
          'Explain it in one sentence',
        ],
      },
      linkedinCaption,
      socialCaption,
    };
  }
}
