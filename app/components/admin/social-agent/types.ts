export type Account = {
  id?: string;
  platform: string;
  accountId: string;
  accountName?: string | null;
  label?: string | null;
  connectionId?: string | null;
  expiresAt: number;
  extra?: Record<string, string>;
};

export type Connection = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  accounts: Account[];
};

export type MediaItem = {
  id: number;
  scheduledDate: string;
  source: string;
  fileName: string;
  localFile: string;
  mimeType: string | null;
  size: number | null;
  width: number | null;
  height: number | null;
  description: string | null;
  topicHint: string | null;
  status: string;
  postId: number | null;
  error: string | null;
  updatedAt: number;
};

export type ImportJob = {
  id: string;
  status: "listing" | "downloading" | "done" | "failed";
  total: number;
  processed: number;
  imported: number;
  updated: number;
  failed: number;
  errors: string[];
  message: string;
};

export type PostRow = {
  id: number;
  topic: string;
  caption: string;
  image_path: string | null;
  targets: string;
  status: string;
  created_at: number;
  published_at: number | null;
};

export type PostResult = {
  id: number;
  post_id: number;
  platform: string;
  account_id: string | null;
  account_name: string | null;
  status: string;
  external_id: string | null;
  url: string | null;
  error: string | null;
  created_at: number;
};

export type MetaSettings = {
  appId: string;
  secretSet: boolean;
  verifiedAt: number | null;
  source: "ui" | "env" | "none";
  redirectUri: string;
  scopes: string[];
};

export type ClientCredentialStatus = {
  clientId: string;
  secretSet: boolean;
  source: "ui" | "env" | "none";
  redirectUri: string;
  scopes: string[];
};

export type AgentSetup = {
  metaAppId: boolean;
  metaSecret: boolean;
  metaVerified: boolean;
  facebook: boolean;
  instagram: boolean;
  pageLinked: boolean;
  linkedin: boolean;
  linkedinClient: boolean;
  youtube: boolean;
  youtubeClient: boolean;
  telegram: boolean;
  schedulerEnabled: boolean;
  seriesEnabled: boolean;
  publishTargets: string[];
  seriesTargets: string[];
  postSchedule: string;
  timezone: string;
  autoPublish: boolean;
  drive: boolean;
  visionProvider: string;
};

export type AgentState = {
  settings: MetaSettings;
  linkedinSettings: ClientCredentialStatus;
  youtubeSettings: ClientCredentialStatus;
  accounts: Account[];
  connections: Connection[];
  setup: AgentSetup;
  media: { items: MediaItem[]; counts: Record<string, number> };
  posts: { pending: PostRow[]; history: PostRow[]; results: PostResult[] };
  stats: {
    pending: number;
    published: number;
    failed: number;
    drafted: number;
    queued: number;
    planned: number;
    totalMedia: number;
  };
  baseUrl: string;
  mediaBaseUrl: string;
};

export type TabKey =
  | "overview"
  | "queue"
  | "posted"
  | "facebook"
  | "instagram"
  | "linkedin"
  | "youtube";
