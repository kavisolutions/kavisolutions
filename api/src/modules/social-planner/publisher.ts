import { ConflictException, Injectable } from "@nestjs/common";

import { plannerEnv } from "./planner.env";

export type PublishResult = { externalId: string; url?: string };

@Injectable()
export class SocialPublisher {
  async publish(
    platform: "linkedin" | "instagram" | "facebook" | "youtube",
    caption: string,
    assets: { coverUrl: string | null; videoUrl: string | null },
    options: { title?: string; youtubeRefreshToken?: string | null; connectionIds?: string[] } = {},
  ): Promise<PublishResult> {
    if (platform !== "youtube" && !assets.coverUrl) {
      throw new ConflictException("This item has no generated image yet. Generate assets first.");
    }

    const base = plannerEnv.SOCIAL_AGENT_URL.replace(/\/$/, "");
    const token = plannerEnv.SOCIAL_AGENT_ADMIN_TOKEN;
    if (!base || !token) {
      throw new ConflictException(
        "Social agent is not configured. Set SOCIAL_AGENT_URL and SOCIAL_AGENT_ADMIN_TOKEN.",
      );
    }

    const response = await fetch(`${base}/admin/publish-direct`, {
      method: "POST",
      headers: {
        "x-admin-token": token,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        platform,
        caption,
        imageUrl: assets.coverUrl,
        videoSource: assets.videoUrl,
        connectionIds: options.connectionIds?.length ? options.connectionIds : undefined,
        captions: options.title ? { [platform]: caption } : undefined,
      }),
      signal: AbortSignal.timeout(180_000),
    });
    const data = (await response.json().catch(() => null)) as
      | { ok?: boolean; externalId?: string; error?: string }
      | null;
    if (!response.ok || !data?.ok || !data.externalId) {
      throw new ConflictException(
        data?.error || `Social agent returned HTTP ${response.status}`,
      );
    }
    return { externalId: data.externalId };
  }
}
