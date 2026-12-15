/* Optional environment for the social planner. Kept separate from the main
   app env schema so existing deployments keep working without these values. */
const read = (key: string, fallback = ""): string => process.env[key]?.trim() || fallback;
const readNumber = (key: string, fallback: number): number => {
  const value = Number(process.env[key]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

export const plannerEnv = {
  FEATURE_SOCIAL: read("FEATURE_SOCIAL", "true") !== "false",
  SOCIAL_TIMEZONE: read("SOCIAL_TIMEZONE", read("TZ", "Asia/Kolkata")),
  SOCIAL_ADMIN_TOKEN: read("SOCIAL_ADMIN_TOKEN"),
  SOCIAL_AGENT_URL: read("SOCIAL_AGENT_URL"),
  SOCIAL_AGENT_ADMIN_TOKEN: read("SOCIAL_AGENT_ADMIN_TOKEN"),
  SOCIAL_PUBLIC_URL: read(
    "SOCIAL_PUBLIC_URL",
    read("FRONTEND_URL", "http://localhost:2600"),
  ).replace(/\/$/, ""),

  TELEGRAM_LINKEDIN_BOT_TOKEN: read("TELEGRAM_LINKEDIN_BOT_TOKEN"),
  TELEGRAM_LINKEDIN_CHAT_ID: read("TELEGRAM_LINKEDIN_CHAT_ID"),
  TELEGRAM_LINKEDIN_WEBHOOK_SECRET: read("TELEGRAM_LINKEDIN_WEBHOOK_SECRET"),
  TELEGRAM_VIDEO_BOT_TOKEN: read("TELEGRAM_VIDEO_BOT_TOKEN"),
  TELEGRAM_VIDEO_CHAT_ID: read("TELEGRAM_VIDEO_CHAT_ID"),
  TELEGRAM_VIDEO_WEBHOOK_SECRET: read("TELEGRAM_VIDEO_WEBHOOK_SECRET"),

  SCRIPT_MODEL: read("SCRIPT_MODEL", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"),
  SCRIPT_PRIMARY_URL: read("SCRIPT_PRIMARY_URL"),
  SCRIPT_PRIMARY_KEY: read("SCRIPT_PRIMARY_KEY"),
  SCRIPT_PRIMARY_MODEL: read("SCRIPT_PRIMARY_MODEL", "gpt-4o-mini"),
  SCRIPT_TIMEOUT_MS: readNumber("SCRIPT_TIMEOUT_MS", 30_000),
  CLOUDFLARE_ACCOUNT_ID: read("CLOUDFLARE_ACCOUNT_ID"),
  CLOUDFLARE_API_TOKEN: read("CLOUDFLARE_API_TOKEN"),

  LINKEDIN_ACCESS_TOKEN: read("LINKEDIN_ACCESS_TOKEN"),
  LINKEDIN_AUTHOR_URN: read("LINKEDIN_AUTHOR_URN"),
  LINKEDIN_VERSION: read("LINKEDIN_VERSION", "202501"),
  IG_USER_ID: read("IG_USER_ID"),
  IG_ACCESS_TOKEN: read("IG_ACCESS_TOKEN"),
  META_GRAPH_VERSION: read("META_GRAPH_VERSION", "v21.0"),
  META_PAGE_ID: read("META_PAGE_ID"),
  META_PAGE_TOKEN: read("META_PAGE_TOKEN"),
  GOOGLE_CLIENT_ID: read("GOOGLE_CLIENT_ID"),
  GOOGLE_CLIENT_SECRET: read("GOOGLE_CLIENT_SECRET"),
  YOUTUBE_PRIVACY: read("YOUTUBE_PRIVACY", "unlisted"),
} as const;
