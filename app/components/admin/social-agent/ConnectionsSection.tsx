"use client";

import { useState } from "react";
import { CheckCircle2, CircleDashed, ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";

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
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[10px] font-semibold text-white transition-colors hover:bg-indigo-500"
    >
      {label}
      <ExternalLink className="h-3 w-3" />
    </button>
  );
}

function PendingBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-dashed border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
      <CircleDashed className="h-3 w-3" />
      Pending
    </span>
  );
}

function AccountLine({
  account,
  onRemove,
}: {
  account: Account;
  onRemove: (account: Account) => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-md bg-slate-50 px-2 py-1.5 dark:bg-slate-900/60">
      <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-500" />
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
        title="Disconnect"
        aria-label={`Disconnect ${account.accountName || account.accountId}`}
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  );
}

function AccountList({
  accounts,
  onRemove,
}: {
  accounts: Account[];
  onRemove: (account: Account) => void;
}) {
  if (accounts.length === 0) return <PendingBadge />;
  return (
    <div className="space-y-1">
      {accounts.map((account) => (
        <AccountLine key={account.id ?? account.accountId} account={account} onRemove={onRemove} />
      ))}
    </div>
  );
}

function PlatformGroup({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint: string;
  action: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="px-3 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-slate-900 dark:text-white">{title}</p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">{hint}</p>
        </div>
        {action}
      </div>
      <div className="mt-2 space-y-1.5">{children}</div>
    </div>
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
  const [editing, setEditing] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const toggleEdit = (connection: Connection) => {
    setEditing((current) => (current === connection.id ? null : connection.id));
    setNameDraft(connection.name);
    setError("");
    setMessage("");
  };

  const addConnection = async () => {
    const name = await promptDialog({
      title: "Add account",
      description: "Name the client or brand. You can connect its apps after it is created.",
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
      if (data?.id) setEditing(data.id);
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
      setMessage("Name saved.");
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
      if (editing === connection.id) setEditing(null);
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
            One row per client or brand. Click Edit to connect Facebook, Instagram, LinkedIn and YouTube.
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
        {connections.length === 0 && (
          <div className="px-4 py-8 text-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No accounts yet. Click <span className="font-semibold">Add account</span>, name it, then
              click Edit to connect its apps.
            </p>
          </div>
        )}

        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {connections.map((connection) => {
            const connected = appCount(connection);
            const pending = PLATFORMS.length - connected;
            const isEditing = editing === connection.id;
            const id = encodeURIComponent(connection.id);

            return (
              <li key={connection.id}>
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {connection.name}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {connection.accounts.length} platform account
                      {connection.accounts.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-medium">
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" />
                      {connected} connected
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      <CircleDashed className="h-3 w-3" />
                      {pending} pending
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleEdit(connection)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition-colors",
                      isEditing
                        ? "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                        : "border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:text-white",
                    )}
                  >
                    {isEditing ? <X className="h-3 w-3" /> : <Pencil className="h-3 w-3" />}
                    {isEditing ? "Close" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeConnection(connection)}
                    className="shrink-0 text-slate-400 transition-colors hover:text-rose-500"
                    title="Delete account"
                    aria-label={`Delete ${connection.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {isEditing && (
                  <div className="border-t border-slate-200 bg-slate-50/80 px-4 py-4 dark:border-slate-800 dark:bg-slate-900/40">
                    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]">
                      <div className="flex flex-wrap items-end gap-2 border-b border-slate-200 px-3 py-3 dark:border-slate-800">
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

                      <div className="divide-y divide-slate-200 dark:divide-slate-800">
                        <PlatformGroup
                          title="Facebook + Instagram"
                          hint="One Meta login connects the Page and its linked Instagram account."
                          action={
                            <ConnectButton
                              href={`${baseUrl}/auth/meta?connection=${id}`}
                              label={accountsFor(connection, "facebook").length ? "Add another Page" : "Connect Meta"}
                              disabledReason={metaConfigured ? undefined : "Save Meta app credentials first"}
                            />
                          }
                        >
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div>
                              <p className="mb-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                Facebook Page
                              </p>
                              <AccountList
                                accounts={accountsFor(connection, "facebook")}
                                onRemove={disconnectAccount}
                              />
                            </div>
                            <div>
                              <p className="mb-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                Instagram
                              </p>
                              <AccountList
                                accounts={accountsFor(connection, "instagram")}
                                onRemove={disconnectAccount}
                              />
                            </div>
                          </div>
                        </PlatformGroup>

                        <PlatformGroup
                          title="LinkedIn"
                          hint="Each LinkedIn member is stored separately."
                          action={
                            <ConnectButton
                              href={`${baseUrl}/auth/linkedin?connection=${id}`}
                              label={accountsFor(connection, "linkedin").length ? "Add another" : "Connect"}
                              disabledReason={linkedinConfigured ? undefined : "Set LINKEDIN_CLIENT_ID / SECRET"}
                            />
                          }
                        >
                          <AccountList
                            accounts={accountsFor(connection, "linkedin")}
                            onRemove={disconnectAccount}
                          />
                        </PlatformGroup>

                        <PlatformGroup
                          title="YouTube"
                          hint="Video posts only; connect each Google account separately."
                          action={
                            <ConnectButton
                              href={`${baseUrl}/auth/youtube?connection=${id}`}
                              label={accountsFor(connection, "youtube").length ? "Add another" : "Connect"}
                              disabledReason={youtubeConfigured ? undefined : "Set YOUTUBE_CLIENT_ID / SECRET"}
                            />
                          }
                        >
                          <AccountList
                            accounts={accountsFor(connection, "youtube")}
                            onRemove={disconnectAccount}
                          />
                        </PlatformGroup>
                      </div>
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
