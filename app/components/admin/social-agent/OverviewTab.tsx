"use client";

import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Settings2, X } from "lucide-react";

import { cn } from "@/lib/utils";

import { ConnectionsSection } from "./ConnectionsSection";
import type { AgentState } from "./types";

type StepStatus = "done" | "action" | "optional" | "manual";

type SetupStep = {
  key: string;
  title: string;
  description: string;
  bullets?: readonly string[];
  warning?: string;
  link?: string;
  linkLabel?: string;
  code?: string;
};

function checklistStatus(key: string, state: AgentState): StepStatus {
  const { settings, setup } = state;
  if (key === "meta-app") return settings.appId && settings.secretSet ? "done" : "action";
  if (key === "credentials") return settings.secretSet ? "done" : "action";
  if (key === "redirect") return settings.redirectUri ? "done" : "action";
  if (key === "domains") return "manual";
  if (key === "permissions") return "manual";
  if (key === "instagram") return setup.pageLinked ? "done" : "action";
  if (key === "connect") return setup.facebook && setup.instagram ? "done" : "action";
  if (key === "verify") return setup.facebook && setup.instagram ? "done" : "action";
  if (key === "review") return "manual";
  if (key === "drive") return setup.drive ? "done" : "optional";
  if (key === "media") return state.stats.totalMedia > 0 ? "done" : "action";
  if (key === "scheduler") return setup.schedulerEnabled ? "done" : "action";
  if (key === "telegram") return setup.telegram ? "done" : "optional";
  return "manual";
}

export function OverviewTab({ state, refresh }: { state: AgentState; refresh: () => Promise<void> }) {
  const { settings, setup } = state;
  const [guideOpen, setGuideOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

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
  const appDashboard = settings.appId
    ? `https://developers.facebook.com/apps/${encodeURIComponent(settings.appId)}`
    : "https://developers.facebook.com/apps/";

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
        "Open an account → Edit and paste the Meta App ID and App Secret in the Facebook + Instagram block, then click Save. The secret is stored encrypted on the social agent.",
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
        "Open the client row → Edit → Connect Meta, sign in with the Facebook account that manages the Page, and approve every Page and Instagram account.",
    },
    {
      key: "verify",
      title: "Verify the accounts",
      description: "The account row should show 2 connected and the remaining platforms pending.",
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

  return (
    <div className="space-y-4">
      <ConnectionsSection
        connections={state.connections}
        baseUrl={baseUrl}
        metaAppId={settings.appId}
        metaSecretSet={settings.secretSet}
        linkedinClientId={state.linkedinSettings.clientId}
        linkedinSecretSet={state.linkedinSettings.secretSet}
        youtubeClientId={state.youtubeSettings.clientId}
        youtubeSecretSet={state.youtubeSettings.secretSet}
        onOpenGuide={() => setGuideOpen(true)}
        refresh={refresh}
      />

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
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-400">
                  <Settings2 className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Setup guide</h2>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Done and Action needed are detected automatically. Manual steps must be confirmed in
                    Meta.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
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
                      {step.code && (
                        <div className="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700/80 dark:bg-[#0B101B]">
                          <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap text-[11px] text-indigo-700 dark:text-indigo-300">
                            {step.code}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(step.code!);
                              setCopiedCode(step.key);
                              window.setTimeout(() => setCopiedCode(null), 1800);
                            }}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                          >
                            {copiedCode === step.key ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-500" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>
                      )}
                      {step.link && (
                        <a
                          href={step.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-300 dark:hover:text-indigo-200"
                        >
                          {step.linkLabel ?? "Open"}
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
    </div>
  );
}
