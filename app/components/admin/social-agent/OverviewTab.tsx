"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Pencil,
  Save,
  Trash2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { confirmDialog, promptDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { Account, AgentState } from "./types";
import { ConnectionCard, formatDate, StatCard } from "./ui";

type StepStatus = "done" | "action" | "optional" | "manual";

type SetupStep = {
  key: string;
  title: string;
  description: string;
  bullets?: readonly string[];
  warning?: string;
  code?: string;
  link?: string;
  linkLabel?: string;
};

function checklistStatus(key: string, state: AgentState): StepStatus {
  const { settings, setup, stats } = state;
  if (key === "credentials") {
    return settings.appId &&
      settings.secretSet &&
      (settings.verifiedAt || (setup.facebook && setup.instagram))
      ? "done"
      : "action";
  }
  if (key === "instagram") return setup.instagram && setup.pageLinked ? "done" : "action";
  if (key === "connect") return setup.facebook && setup.instagram ? "done" : "action";
  if (key === "verify") {
    return setup.facebook && setup.instagram && setup.pageLinked ? "done" : "action";
  }
  if (key === "drive") return setup.drive ? "done" : "optional";
  if (key === "media") return stats.totalMedia > 0 ? "done" : "action";
  if (key === "scheduler") return setup.schedulerEnabled ? "done" : "action";
  if (key === "telegram") return setup.telegram ? "done" : "optional";
  return "manual";
}

function MultiConnectionCard({
  label,
  accounts,
  detail,
  action,
  onRemove,
  onRename,
}: {
  label: string;
  accounts: Account[];
  detail?: string;
  action?: React.ReactNode;
  onRemove?: (account: Account) => void;
  onRename?: (account: Account) => void;
}) {
  const connected = accounts.length > 0;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#111726]">
      <div className="flex items-start gap-2.5">
        <span
          className={cn(
            "mt-1.5 h-2 w-2 shrink-0 rounded-full",
            connected ? "bg-emerald-500" : "bg-rose-500",
          )}
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-900 dark:text-white">{label}</p>
          <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
            {connected ? `${accounts.length} account${accounts.length === 1 ? "" : "s"} connected` : "Not connected"}
          </p>
          {connected && (
            <ul className="mt-1.5 space-y-1.5">
              {accounts.map((account) => {
                const displayName = account.label || account.accountName || account.accountId;
                const providerName =
                  account.accountName && account.accountName !== displayName ? account.accountName : null;
                return (
                  <li
                    key={account.id ?? `${account.platform}:${account.accountId}`}
                    className="flex items-center gap-1.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-medium text-slate-700 dark:text-slate-200">
                        {displayName}
                      </p>
                      <p className="truncate text-[10px] text-slate-400 dark:text-slate-500">
                        {providerName ? `${providerName} · ` : ""}
                        ID {account.accountId}
                      </p>
                    </div>
                    {onRename && (
                      <button
                        type="button"
                        onClick={() => onRename(account)}
                        className="shrink-0 text-slate-400 transition-colors hover:text-indigo-500"
                        title="Rename account"
                        aria-label={`Rename ${displayName}`}
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    )}
                    {onRemove && (
                      <button
                        type="button"
                        onClick={() => onRemove(account)}
                        className="shrink-0 text-slate-400 transition-colors hover:text-rose-500"
                        title="Remove account"
                        aria-label={`Remove ${displayName}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {detail && <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-500">{detail}</p>}
          {action && <div className="mt-2">{action}</div>}
        </div>
      </div>
    </div>
  );
}

function AppCredentialCard({
  title,
  description,
  settings,
  endpoint,
  refresh,
}: {
  title: string;
  description: string;
  settings: { clientId: string; secretSet: boolean; source: "ui" | "env" | "none"; redirectUri: string };
  endpoint: string;
  refresh: () => Promise<void>;
}) {
  const [clientIdDraft, setClientIdDraft] = useState<string | null>(null);
  const clientId = clientIdDraft ?? settings.clientId ?? "";
  const [clientSecret, setClientSecret] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clientId, clientSecret: clientSecret || undefined }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "Could not save credentials");
      setClientSecret("");
      setClientIdDraft(null);
      setMessage("Saved.");
      await refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError));
    } finally {
      setSaving(false);
    }
  };

  const copyRedirect = async () => {
    try {
      await navigator.clipboard.writeText(settings.redirectUri);
      setMessage("Redirect URI copied.");
    } catch {
      setError("Could not copy the redirect URI");
    }
  };

  return (
    <Card className="rounded-2xl border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
      <CardHeader className="border-b border-slate-200 pb-3 dark:border-slate-800/80">
        <CardTitle className="text-sm font-semibold text-slate-900 dark:text-white">{title}</CardTitle>
        <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        <form onSubmit={save} className="space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
              Client ID
            </span>
            <Input value={clientId} onChange={(event) => setClientIdDraft(event.target.value)} autoComplete="off" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
              Client Secret
            </span>
            <Input
              value={clientSecret}
              onChange={(event) => setClientSecret(event.target.value)}
              type="password"
              autoComplete="off"
              placeholder={settings.secretSet ? "Leave blank to keep current" : "Paste client secret"}
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" disabled={saving || !clientId}>
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void copyRedirect()}>
              <Copy className="h-3.5 w-3.5" /> Redirect URI
            </Button>
            <span className="text-[10px] text-slate-500">
              {settings.secretSet
                ? `Secret ${settings.source === "ui" ? "saved in admin" : "from env"}`
                : "Secret not set"}
            </span>
          </div>
        </form>
        <code className="block truncate rounded-lg bg-slate-50 px-2 py-1 text-[10px] text-slate-500 dark:bg-[#0B101B] dark:text-slate-400">
          {settings.redirectUri}
        </code>
        {message && <p className="text-[11px] text-emerald-600 dark:text-emerald-400">{message}</p>}
        {error && <p className="text-[11px] text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}

function ConnectAction({
  href,
  connected,
  ready,
  missingLabel,
  platformLabel,
}: {
  href: string;
  connected: boolean;
  ready: boolean;
  missingLabel: string;
  platformLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  if (!ready) {
    return <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">{missingLabel}</span>;
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[10px] font-semibold text-white transition-colors hover:bg-indigo-500"
      >
        {connected ? "Add another account" : "Connect"}
        <ExternalLink className="h-3 w-3" />
      </button>
    );
  }

  const start = (event: React.FormEvent) => {
    event.preventDefault();
    const url = new URL(href);
    if (name.trim()) url.searchParams.set("label", name.trim());
    window.open(url.toString(), "_blank", "noopener,noreferrer");
    setOpen(false);
    setName("");
  };

  return (
    <form onSubmit={start} className="space-y-2">
      <label className="block">
        <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">
          Account name
        </span>
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={`e.g. Kavi Solutions – ${platformLabel}`}
          maxLength={80}
          autoFocus
          className="mt-1 h-8 text-xs"
        />
      </label>
      <p className="text-[10px] text-slate-500 dark:text-slate-400">
        Shown in the admin so several {platformLabel} accounts stay distinguishable. Leave blank to
        use the name returned by the provider.
      </p>
      <div className="flex items-center gap-2">
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[10px] font-semibold text-white transition-colors hover:bg-indigo-500"
        >
          Continue to {platformLabel}
          <ExternalLink className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setName("");
          }}
          className="text-[10px] font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export function OverviewTab({
  state,
  refresh,
  onOpenQueue,
}: {
  state: AgentState;
  refresh: () => Promise<void>;
  onOpenQueue: () => void;
}) {
  const { settings, setup } = state;
  const [appIdDraft, setAppIdDraft] = useState<string | null>(null);
  const [appSecret, setAppSecret] = useState("");
  const appId = appIdDraft ?? settings.appId ?? "";
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (!guideOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setGuideOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [guideOpen]);

  const baseUrl = (state.baseUrl || "https://kavisolutions.in").replace(/\/$/, "");
  const connectUrl = `${baseUrl}/auth/meta`;
  const linkedinConnectUrl = `${baseUrl}/auth/linkedin`;
  const metaConfigured = Boolean(settings.appId && settings.secretSet);
  const linkedinConfigured = Boolean(setup.linkedinClient);
  const appDashboard = settings.appId
    ? `https://developers.facebook.com/apps/${encodeURIComponent(settings.appId)}`
    : "https://developers.facebook.com/apps/";

  const accounts = useMemo(
    () => ({
      facebook: state.accounts.filter((account) => account.platform === "facebook"),
      instagram: state.accounts.filter((account) => account.platform === "instagram"),
      linkedin: state.accounts.filter((account) => account.platform === "linkedin"),
      youtube: state.accounts.filter((account) => account.platform === "youtube"),
    }),
    [state.accounts],
  );

  const steps: SetupStep[] = [
    {
      key: "meta-app",
      title: "Create a Business app with the Page and Instagram use cases",
      description:
        "The Meta app must be a Business app. Consumer, None-type and Instagram-login-only apps cannot request the permissions this connector needs.",
      bullets: [
        "App type: Business. Add both use cases: “Manage everything on your Page” and “Manage messaging and content on Instagram”.",
        "For Instagram choose “API setup with Facebook login”. Do not choose “API setup with Instagram login” — it uses a different permission set and Facebook Connect will fail.",
        "Open each use case → Edit → Permissions and add all six permissions listed in step 5.",
      ],
      warning:
        "If Meta shows “Invalid Scopes: pages_manage_posts, pages_read_engagement, instagram_basic, instagram_content_publish”, the use cases or permissions above are missing. This is an app-configuration error, not a code or redirect-URI error.",
      link: `${appDashboard}/use_cases/`,
      linkLabel: "Open use cases",
    },
    {
      key: "credentials",
      title: "Save App ID and App Secret",
      description:
        "Copy them from App settings → Basic, paste them in the form, and click Save & verify. The secret is stored encrypted on the social agent.",
    },
    {
      key: "redirect",
      title: "Add the exact redirect URI",
      description:
        "In Facebook Login for Business → Settings → Client OAuth Settings → Valid OAuth Redirect URIs, add this exact URL:",
      warning:
        "Use https, no trailing slash and no query string. Add it under Facebook Login for Business, not under “API setup with Instagram login”.",
      code: settings.redirectUri,
      link: `${appDashboard}/fb-login-business/settings/`,
      linkLabel: "Open login settings",
    },
    {
      key: "domains",
      title: "Set the app domain, legal URLs and Live mode",
      description: "In App settings → Basic, set all of the following before going Live:",
      bullets: [
        "App domains: kavisolutions.in",
        "Privacy Policy URL: https://kavisolutions.in/privacy",
        "Terms of Service URL: https://kavisolutions.in/terms",
        "App mode: Live before anyone outside the app's Admin / Developer / Tester roles connects.",
      ],
      link: `${appDashboard}/settings/basic/`,
      linkLabel: "Open app settings",
    },
    {
      key: "permissions",
      title: "Enable exactly these six permissions",
      description:
        "Add every permission below to the use cases from step 1. Missing any of the last four causes the “Invalid Scopes” screen at login.",
      bullets: [
        "pages_show_list",
        "pages_read_engagement",
        "pages_manage_posts",
        "instagram_basic",
        "instagram_content_publish",
        "business_management",
      ],
      warning:
        "App Admins, Developers and Testers can use Standard Access without App Review. App Review is only needed for clients who do not have a role on the app (see the App Review step).",
      link: `${appDashboard}/use_cases/`,
      linkLabel: "Open use cases",
    },
    {
      key: "instagram",
      title: "Prepare the Facebook Page and Instagram account",
      description:
        "The Instagram account must be a Business or Creator account linked to the Facebook Page. Personal Instagram accounts are not supported.",
      bullets: [
        "Create or open the Facebook Page that will publish the posts.",
        "Link the Instagram professional account from Page settings → Linked accounts → Instagram.",
        "Make sure the connecting Facebook user has full control of the Page (or at least the Content task).",
      ],
      link: "https://www.facebook.com/pages/create",
      linkLabel: "Create a Page",
    },
    {
      key: "connect",
      title: "Connect Facebook and Instagram",
      description:
        "Click Connect Facebook + Instagram, sign in with the Facebook account that manages the Page, and approve every Page and Instagram account.",
    },
    {
      key: "verify",
      title: "Verify the accounts",
      description: "The cards above should show the Facebook Page and the Instagram username.",
    },
    {
      key: "drive",
      title: "Connect Google Drive (optional)",
      description:
        "Share a folder of photos with the Google service account, then import that folder from the Queue tab. Drive is read once at import time; publishing does not depend on it.",
    },
    {
      key: "media",
      title: "Add images to the calendar",
      description:
        "Import a Drive folder or upload images directly. One image is planned per day and the scheduler drafts the image whose date has arrived.",
    },
    {
      key: "scheduler",
      title: "Turn on the media scheduler",
      description: `Set ENABLE_MEDIA_SCHEDULER=true on the social agent. Current schedule: ${setup.postSchedule || "not configured"} (${setup.timezone}).`,
    },
    {
      key: "review",
      title: "App Review for clients without an app role",
      description:
        "App Review is not needed while the app Admin, Developers or Testers connect. It is required before clients who have no role on the Meta app can connect.",
      link: `${appDashboard}/app-review/`,
      linkLabel: "Open App Review",
    },
    {
      key: "telegram",
      title: "Telegram approval (optional)",
      description:
        "Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID on the social agent to receive drafts with Approve / Reject buttons.",
    },
  ];

  const saveCredentials = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/social/settings/meta", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ appId, appSecret }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "Could not save credentials");
      setAppSecret("");
      setAppIdDraft(null);
      setMessage("Saved and verified with Meta.");
      await refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError));
    } finally {
      setSaving(false);
    }
  };

  const copyRedirect = async () => {
    if (!settings.redirectUri) return;
    try {
      await navigator.clipboard.writeText(settings.redirectUri);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy the redirect URI");
    }
  };

  const removeAccount = async (account: Account) => {
    if (!account.id) return;
    const confirmed = await confirmDialog({
      title: "Remove connected account?",
      description: `Remove ${account.label || account.accountName || account.accountId}? Scheduled posts will stop publishing to it.`,
      confirmLabel: "Remove account",
      tone: "danger",
    });
    if (!confirmed) return;
    setError("");
    setMessage("");
    try {
      const response = await fetch(
        `/api/admin/social/accounts/${encodeURIComponent(account.id)}`,
        { method: "DELETE", credentials: "include" },
      );
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "Could not remove the account");
      setMessage("Account removed.");
      await refresh();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : String(removeError));
    }
  };

  const renameAccount = async (account: Account) => {
    if (!account.id) return;
    const value = await promptDialog({
      title: "Rename connected account",
      description:
        "This name appears in the admin. Leave it blank to fall back to the name returned by the provider.",
      label: "Account name",
      placeholder: account.accountName || account.accountId,
      defaultValue: account.label ?? "",
      confirmLabel: "Save name",
    });
    if (value === null) return;
    setError("");
    setMessage("");
    try {
      const response = await fetch(
        `/api/admin/social/accounts/${encodeURIComponent(account.id)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ label: value.trim() || null }),
        },
      );
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "Could not rename the account");
      setMessage("Account renamed.");
      await refresh();
    } catch (renameError) {
      setError(renameError instanceof Error ? renameError.message : String(renameError));
    }
  };

  const ready = Boolean(settings.appId && settings.secretSet);
  const doneCount = steps.filter((step) => checklistStatus(step.key, state) === "done").length;
  const actionCount = steps.filter((step) => checklistStatus(step.key, state) === "action").length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Connectors</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Connect the accounts the social agent can publish to. Facebook and Instagram share the Meta app.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <ConnectionCard
          label="Meta app"
          account={
            settings.appId
              ? { platform: "meta", accountId: settings.appId, accountName: settings.appId, expiresAt: 0 }
              : null
          }
          detail={
            settings.secretSet
              ? `Secret ${settings.source === "ui" ? "saved in admin" : "from env"}`
              : "Secret not set"
          }
        />
        <MultiConnectionCard
          label="Facebook Page"
          accounts={accounts.facebook}
          detail={accounts.facebook.length ? "" : "Page required"}
          action={
            <ConnectAction
              href={connectUrl}
              connected={accounts.facebook.length > 0}
              ready={metaConfigured}
              missingLabel="Save Meta app credentials first"
              platformLabel="Facebook Page"
            />
          }
          onRemove={removeAccount}
          onRename={renameAccount}
        />
        <MultiConnectionCard
          label="Instagram"
          accounts={accounts.instagram}
          detail={accounts.instagram.length ? "" : "Professional account required"}
          action={
            <ConnectAction
              href={connectUrl}
              connected={accounts.instagram.length > 0}
              ready={metaConfigured}
              missingLabel="Save Meta app credentials first"
              platformLabel="Instagram"
            />
          }
          onRemove={removeAccount}
          onRename={renameAccount}
        />
        <MultiConnectionCard
          label="LinkedIn"
          accounts={accounts.linkedin}
          detail={linkedinConfigured ? "Optional" : "Client credentials missing"}
          action={
            <ConnectAction
              href={linkedinConnectUrl}
              connected={accounts.linkedin.length > 0}
              ready={linkedinConfigured}
              missingLabel="Set LINKEDIN_CLIENT_ID / SECRET"
              platformLabel="LinkedIn"
            />
          }
          onRemove={removeAccount}
          onRename={renameAccount}
        />
        <MultiConnectionCard
          label="YouTube"
          accounts={accounts.youtube}
          detail={setup.youtubeClient ? "Video posts only" : "YOUTUBE_CLIENT_ID / SECRET missing"}
          action={
            <ConnectAction
              href={`${baseUrl}/auth/youtube`}
              connected={accounts.youtube.length > 0}
              ready={Boolean(setup.youtubeClient)}
              missingLabel="Set YOUTUBE_CLIENT_ID / SECRET"
              platformLabel="YouTube"
            />
          }
          onRemove={removeAccount}
          onRename={renameAccount}
        />
        <ConnectionCard
          label="Telegram approval"
          account={setup.telegram ? { platform: "telegram", accountId: "", accountName: "Configured", expiresAt: 0 } : null}
          detail={setup.telegram ? "Approve / reject in chat" : "Optional"}
          optional
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Scheduled images" value={state.stats.planned} hint="Waiting for their day" />
        <StatCard label="Pending drafts" value={state.stats.pending} hint="Waiting for approval" />
        <StatCard label="Published" value={state.stats.published} hint="All time" />
        <StatCard label="Failed" value={state.stats.failed} hint="Needs attention" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <Card className="rounded-2xl border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
          <CardHeader className="border-b border-slate-200 pb-3 dark:border-slate-800/80">
            <CardTitle className="text-sm font-semibold text-slate-900 dark:text-white">
              Meta app credentials
            </CardTitle>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Saving tests the App ID and App Secret against Meta before storing them encrypted on the
              social agent.
            </p>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={saveCredentials} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    App ID
                  </span>
                  <Input
                    value={appId}
                    onChange={(event) => setAppIdDraft(event.target.value)}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="123456789012345"
                    className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-[#0B101B] dark:text-white dark:placeholder:text-slate-600"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    App Secret
                  </span>
                  <Input
                    value={appSecret}
                    onChange={(event) => setAppSecret(event.target.value)}
                    type="password"
                    autoComplete="off"
                    placeholder={settings.secretSet ? "Leave blank to keep current" : "Paste App Secret"}
                    className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-[#0B101B] dark:text-white dark:placeholder:text-slate-600"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="submit"
                  disabled={saving || !appId}
                  className="rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  {saving ? "Testing with Meta..." : "Save & verify"}
                </Button>
                {message && <span className="text-xs text-emerald-600 dark:text-emerald-300">{message}</span>}
                {error && <span className="text-xs text-rose-600 dark:text-rose-300">{error}</span>}
              </div>
            </form>

            <div className="my-5 h-px bg-slate-200 dark:bg-slate-800" />

            <div>
              <p className="mb-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Redirect URI — add this in Meta
              </p>
              <div className="flex gap-2">
                <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[11px] text-indigo-700 dark:border-slate-700 dark:bg-[#0B101B] dark:text-indigo-300">
                  {settings.redirectUri || "—"}
                </code>
                <button
                  type="button"
                  onClick={() => void copyRedirect()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href={connectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all",
                  ready
                    ? "bg-indigo-600 text-white hover:bg-indigo-500"
                    : "pointer-events-none border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-600",
                )}
              >
                Connect Facebook + Instagram
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <span className="text-[11px] text-slate-500 dark:text-slate-500">
                {ready
                  ? setup.facebook && setup.instagram
                    ? "Connected. Reconnect only if you change accounts."
                    : "Opens Meta OAuth in a new tab. Return here and refresh."
                  : "Save and verify credentials first."}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between rounded-2xl border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
          <div>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-slate-900 dark:text-white">
                Setup guide
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Step-by-step Meta app, Page, Instagram and calendar setup.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Open the guide to see what is done, what needs action, and what must be checked manually
                in Meta.
              </p>
              <div className="flex flex-wrap gap-2">
                {doneCount > 0 && (
                  <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                    {doneCount} done
                  </span>
                )}
                {actionCount > 0 && (
                  <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                    {actionCount} action
                  </span>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setGuideOpen(true)}
                className="w-full rounded-xl border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open setup guide
              </Button>
              <Button
                type="button"
                onClick={onOpenQueue}
                className="w-full rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Go to the queue
              </Button>
            </CardContent>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AppCredentialCard
          title="LinkedIn app credentials"
          description="Used by the Connect button for every LinkedIn member. Stored encrypted on the sidecar."
          settings={state.linkedinSettings}
          endpoint="/api/admin/social/settings/linkedin"
          refresh={refresh}
        />
        <AppCredentialCard
          title="YouTube app credentials"
          description="Google OAuth client used to connect YouTube channels. Stored encrypted on the sidecar."
          settings={state.youtubeSettings}
          endpoint="/api/admin/social/settings/youtube"
          refresh={refresh}
        />
      </div>

      <Card className="rounded-2xl border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
        <CardHeader className="border-b border-slate-200 pb-3 dark:border-slate-800/80">
          <CardTitle className="text-sm font-semibold text-slate-900 dark:text-white">
            Permissions requested
          </CardTitle>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            These scopes are sent when Connect is clicked. All six must be enabled on the app&apos;s
            use cases; otherwise Meta shows &ldquo;Invalid Scopes&rdquo;.
          </p>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 pt-4">
          {(settings.scopes || []).map((scope) => (
            <code
              key={scope}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] text-slate-600 dark:border-slate-700 dark:bg-[#0B101B] dark:text-slate-300"
            >
              {scope}
            </code>
          ))}
        </CardContent>
      </Card>

      {guideOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setGuideOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Setup guide"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111726]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur dark:border-slate-800 dark:bg-[#111726]/95">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Setup guide</h2>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Done and Action needed are detected automatically. Manual steps must be confirmed in
                  Meta.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Close setup guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mx-5 mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-500/30 dark:bg-amber-500/10">
              <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                Getting “Invalid Scopes” after clicking Connect?
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-amber-700 dark:text-amber-200/90">
                The Meta app is missing the Page / Instagram use cases or the six permissions in
                step 5. Use a <strong>Business</strong> app with{" "}
                <strong>API setup with Facebook login</strong> — not Instagram login. This is an app
                configuration issue; the redirect URI and code are already correct.
              </p>
            </div>
            <ol className="space-y-0 px-5 py-2">
              {steps.map((step, index) => {
                const status = checklistStatus(step.key, state);
                return (
                  <li
                    key={step.key}
                    className="flex gap-3 border-b border-dashed border-slate-200 py-3 last:border-0 dark:border-slate-800/70"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold",
                        status === "done"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                          : status === "action"
                            ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
                            : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400",
                      )}
                    >
                      {status === "done" ? <Check className="h-3 w-3" /> : index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">{step.title}</p>
                        {status === "done" ? (
                          <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                            Done
                          </span>
                        ) : status === "action" ? (
                          <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                            Action needed
                          </span>
                        ) : status === "optional" ? (
                          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
                            Optional
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200">
                            Manual
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {step.description}
                      </p>
                      {step.bullets && (
                        <ul className="mt-2 space-y-1">
                          {step.bullets.map((bullet) => (
                            <li
                              key={bullet}
                              className="flex gap-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400"
                            >
                              <span aria-hidden className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {step.warning && (
                        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[10px] leading-relaxed text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                          {step.warning}
                        </p>
                      )}
                      {"code" in step && step.code && (
                        <code className="mt-2 block overflow-x-auto whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[10px] text-indigo-700 dark:border-slate-700 dark:bg-[#0B101B] dark:text-indigo-300">
                          {step.code}
                        </code>
                      )}
                      {"link" in step && step.link && (
                        <a
                          href={step.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-300 dark:hover:text-indigo-200"
                        >
                          {"linkLabel" in step ? step.linkLabel : "Open"}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}

      {settings.verifiedAt && (
        <p className="text-[11px] text-slate-500 dark:text-slate-500">
          Meta credentials last verified {formatDate(settings.verifiedAt)}.
        </p>
      )}
    </div>
  );
}
