"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDashed,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { confirmDialog, promptDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { Account, Connection } from "./types";

const PLATFORMS = [
  { key: "facebook", label: "Facebook" },
  { key: "instagram", label: "Instagram" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "youtube", label: "YouTube" },
] as const;

const PLATFORM_LABEL: Record<string, string> = {
  facebook: "Facebook Page",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  youtube: "YouTube",
};

function accountsFor(connection: Connection, platform: string): Account[] {
  return connection.accounts.filter((account) => account.platform === platform);
}

function appCount(connection: Connection): number {
  return PLATFORMS.filter((platform) => accountsFor(connection, platform.key).length > 0).length;
}

function ConnectButton({
  href,
  label,
  disabledReason,
}: {
  href: string;
  label: string;
  disabledReason?: string;
}) {
  if (disabledReason) {
    return <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">{disabledReason}</span>;
  }
  return (
    <button
      type="button"
      onClick={() => window.open(href, "_blank", "noopener,noreferrer")}
      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[10px] font-semibold text-white transition-colors hover:bg-indigo-500"
    >
      {label}
      <ExternalLink className="h-3 w-3" />
    </button>
  );
}

function AccountRow({
  account,
  onRemove,
}: {
  account: Account;
  onRemove: (account: Account) => void;
}) {
  return (
    <li className="flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5 dark:bg-slate-900/60">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-medium text-slate-700 dark:text-slate-200">
          {account.label || account.accountName || account.accountId}
        </p>
        <p className="truncate text-[10px] text-slate-400 dark:text-slate-500">ID {account.accountId}</p>
      </div>
      <button
        type="button"
        onClick={() => onRemove(account)}
        className="shrink-0 text-slate-400 transition-colors hover:text-rose-500"
        title="Disconnect account"
        aria-label={`Disconnect ${account.accountName || account.accountId}`}
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </li>
  );
}

export function ConnectionsSection({
  connections,
  baseUrl,
  metaConfigured,
  linkedinConfigured,
  youtubeConfigured,
  refresh,
}: {
  connections: Connection[];
  baseUrl: string;
  metaConfigured: boolean;
  linkedinConfigured: boolean;
  youtubeConfigured: boolean;
  refresh: () => Promise<void>;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const openConnection = (connection: Connection) => {
    setExpanded((current) => (current === connection.id ? null : connection.id));
    setNameDraft(connection.name);
  };

  const addConnection = async () => {
    const name = await promptDialog({
      title: "Add account",
      description:
        "Name this account profile first (for example the client or brand). You can connect Facebook, Instagram, LinkedIn and YouTube after it is created.",
      label: "Account name",
      placeholder: "e.g. Arkasodhara",
      confirmLabel: "Create account",
    });
    if (name === null) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Account name is required.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/social/connections", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = (await response.json().catch(() => null)) as
        | { id?: string; error?: string }
        | null;
      if (!response.ok) throw new Error(data?.error || "Could not create the account");
      if (data?.id) setExpanded(data.id);
      setNameDraft(trimmed);
      setMessage(`“${trimmed}” created. Connect its apps below.`);
      await refresh();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : String(createError));
    } finally {
      setBusy(false);
    }
  };

  const renameConnection = async (connectionId: string) => {
    const trimmed = nameDraft.trim();
    if (!trimmed) {
      setError("Account name is required.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(
        `/api/admin/social/connections/${encodeURIComponent(connectionId)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: trimmed }),
        },
      );
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "Could not rename the account");
      setMessage("Account renamed.");
      await refresh();
    } catch (renameError) {
      setError(renameError instanceof Error ? renameError.message : String(renameError));
    } finally {
      setBusy(false);
    }
  };

  const removeConnection = async (connection: Connection) => {
    const confirmed = await confirmDialog({
      title: `Delete “${connection.name}”?`,
      description:
        "This disconnects every platform account connected under it. Scheduled posts will stop publishing to those accounts.",
      confirmLabel: "Delete account",
      tone: "danger",
    });
    if (!confirmed) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(
        `/api/admin/social/connections/${encodeURIComponent(connection.id)}`,
        { method: "DELETE", credentials: "include" },
      );
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "Could not delete the account");
      if (expanded === connection.id) setExpanded(null);
      setMessage("Account deleted.");
      await refresh();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : String(removeError));
    } finally {
      setBusy(false);
    }
  };

  const disconnectAccount = async (account: Account) => {
    if (!account.id) return;
    const confirmed = await confirmDialog({
      title: "Disconnect platform account?",
      description: `Disconnect ${account.label || account.accountName || account.accountId}? Scheduled posts will stop publishing to it.`,
      confirmLabel: "Disconnect",
      tone: "danger",
    });
    if (!confirmed) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(
        `/api/admin/social/accounts/${encodeURIComponent(account.id)}`,
        { method: "DELETE", credentials: "include" },
      );
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "Could not disconnect the account");
      setMessage("Account disconnected.");
      await refresh();
    } catch (disconnectError) {
      setError(disconnectError instanceof Error ? disconnectError.message : String(disconnectError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Accounts</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            One row per client or brand. Name it first, then connect Facebook, Instagram, LinkedIn and
            YouTube underneath.
          </p>
        </div>
        <Button type="button" size="sm" onClick={addConnection} disabled={busy}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Add account
        </Button>
      </div>

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {message}
        </p>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
        <div className="hidden grid-cols-[1.2fr_1.4fr_auto] gap-3 border-b border-slate-200 px-4 py-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:grid">
          <span>Name</span>
          <span>Apps connected</span>
          <span className="text-right">Status</span>
        </div>

        {connections.length === 0 && (
          <div className="px-4 py-8 text-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No accounts yet. Click <span className="font-semibold">Add account</span>, name it, then
              connect its apps.
            </p>
          </div>
        )}

        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {connections.map((connection) => {
            const connected = appCount(connection);
            const isOpen = expanded === connection.id;
            const metaUrl = `${baseUrl}/auth/meta?connection=${encodeURIComponent(connection.id)}`;
            const linkedinUrl = `${baseUrl}/auth/linkedin?connection=${encodeURIComponent(connection.id)}`;
            const youtubeUrl = `${baseUrl}/auth/youtube?connection=${encodeURIComponent(connection.id)}`;

            return (
              <li key={connection.id}>
                <div className="px-4 py-3 sm:grid sm:grid-cols-[1.2fr_1.4fr_auto] sm:items-center sm:gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {connection.name}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {connection.accounts.length} platform account
                      {connection.accounts.length === 1 ? "" : "s"}
                    </p>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5 sm:mt-0">
                    {PLATFORMS.map((platform) => {
                      const count = accountsFor(connection, platform.key).length;
                      return (
                        <span
                          key={platform.key}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                            count > 0
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                              : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
                          )}
                          title={count > 0 ? `${count} connected` : "Pending"}
                        >
                          {count > 0 ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <CircleDashed className="h-3 w-3" />
                          )}
                          {platform.label}
                          {count > 1 ? ` (${count})` : ""}
                        </span>
                      );
                    })}
                  </div>

                  <div className="mt-2 flex items-center gap-2 sm:mt-0 sm:justify-end">
                    <span
                      className={cn(
                        "text-[10px] font-medium",
                        connected === PLATFORMS.length
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400",
                      )}
                    >
                      {connected}/{PLATFORMS.length} connected
                    </span>
                    <button
                      type="button"
                      onClick={() => openConnection(connection)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:text-white"
                    >
                      {isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                      Manage
                    </button>
                    <button
                      type="button"
                      onClick={() => removeConnection(connection)}
                      className="text-slate-400 transition-colors hover:text-rose-500"
                      title="Delete account"
                      aria-label={`Delete ${connection.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-4 dark:border-slate-800 dark:bg-slate-900/40">
                    <div className="flex flex-wrap items-end gap-2">
                      <label className="min-w-[200px] flex-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                          Account name
                        </span>
                        <Input
                          value={nameDraft}
                          onChange={(event) => setNameDraft(event.target.value)}
                          maxLength={80}
                          className="mt-1 h-8 text-xs"
                        />
                      </label>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => renameConnection(connection.id)}
                        disabled={busy || !nameDraft.trim()}
                      >
                        <Pencil className="mr-1.5 h-3 w-3" />
                        Save name
                      </Button>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111726]">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">
                              Facebook + Instagram
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              One Meta login connects the Page and its linked Instagram account.
                            </p>
                          </div>
                          <ConnectButton
                            href={metaUrl}
                            label={accountsFor(connection, "facebook").length ? "Add another Page" : "Connect Meta"}
                            disabledReason={
                              metaConfigured ? undefined : "Save Meta app credentials first"
                            }
                          />
                        </div>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {PLATFORMS.slice(0, 2).map((platform) => {
                            const accounts = accountsFor(connection, platform.key);
                            return (
                              <div key={platform.key}>
                                <p className="mb-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                  {PLATFORM_LABEL[platform.key]}
                                </p>
                                {accounts.length > 0 ? (
                                  <ul className="space-y-1">
                                    {accounts.map((account) => (
                                      <AccountRow
                                        key={account.id ?? account.accountId}
                                        account={account}
                                        onRemove={disconnectAccount}
                                      />
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="rounded-lg border border-dashed border-amber-300 bg-amber-50 px-2 py-1.5 text-[10px] text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
                                    Pending
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {(
                        [
                          {
                            key: "linkedin",
                            href: linkedinUrl,
                            ready: linkedinConfigured,
                            missing: "Set LINKEDIN_CLIENT_ID / SECRET",
                            hint: "Each LinkedIn member is stored separately.",
                          },
                          {
                            key: "youtube",
                            href: youtubeUrl,
                            ready: youtubeConfigured,
                            missing: "Set YOUTUBE_CLIENT_ID / SECRET",
                            hint: "Video posts only; connect each Google account separately.",
                          },
                        ] as const
                      ).map((platform) => {
                        const accounts = accountsFor(connection, platform.key);
                        return (
                          <div
                            key={platform.key}
                            className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111726]"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                  {PLATFORM_LABEL[platform.key]}
                                </p>
                                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                  {platform.hint}
                                </p>
                              </div>
                              <ConnectButton
                                href={platform.href}
                                label={accounts.length ? "Add another" : "Connect"}
                                disabledReason={platform.ready ? undefined : platform.missing}
                              />
                            </div>
                            {accounts.length > 0 ? (
                              <ul className="mt-3 space-y-1">
                                {accounts.map((account) => (
                                  <AccountRow
                                    key={account.id ?? account.accountId}
                                    account={account}
                                    onRemove={disconnectAccount}
                                  />
                                ))}
                              </ul>
                            ) : (
                              <p className="mt-2 rounded-lg border border-dashed border-amber-300 bg-amber-50 px-2 py-1.5 text-[10px] text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
                                Pending
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
