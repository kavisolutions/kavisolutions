"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CircleDashed, ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { confirmDialog, promptDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";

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

function ConnectButton({
  href,
  label,
  disabledReason,
  connected,
}: {
  href: string;
  label: string;
  disabledReason?: string;
  connected: boolean;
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
      {connected ? "Add another" : label}
      <ExternalLink className="h-3 w-3" />
    </button>
  );
}

function CredentialForm({
  idLabel,
  clientId,
  secretSet,
  endpoint,
  bodyKey,
  onSaved,
}: {
  idLabel: string;
  clientId: string;
  secretSet: boolean;
  endpoint: string;
  bodyKey: "meta" | "client";
  onSaved: () => Promise<void>;
}) {
  const [id, setId] = useState(clientId);
  const [secret, setSecret] = useState("");
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNote("");
    try {
      const body =
        bodyKey === "meta"
          ? { appId: id.trim(), appSecret: secret.trim() || undefined }
          : { clientId: id.trim(), clientSecret: secret.trim() || undefined };
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "Could not save credentials");
      setSecret("");
      setNote("Saved.");
      await onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="mt-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-700 dark:bg-slate-900/40">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        App credentials — shared by every account on this platform
      </p>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="block">
          <span className="text-[10px] text-slate-500 dark:text-slate-400">{idLabel}</span>
          <Input
            value={id}
            onChange={(event) => setId(event.target.value)}
            className="mt-1 h-8 text-xs"
            required
          />
        </label>
        <label className="block">
          <span className="text-[10px] text-slate-500 dark:text-slate-400">Secret</span>
          <Input
            type="password"
            value={secret}
            onChange={(event) => setSecret(event.target.value)}
            placeholder={secretSet ? "Leave blank to keep current" : "Paste secret"}
            className="mt-1 h-8 text-xs"
          />
        </label>
        <Button type="submit" size="sm" variant="outline" disabled={saving || !id.trim()}>
          {saving ? "Saving..." : "Save"}
        </Button>
      </div>
      {note && <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400">{note}</p>}
      {error && <p className="mt-1.5 text-[10px] text-rose-600 dark:text-rose-400">{error}</p>}
    </form>
  );
}

function EditDialog({
  connection,
  baseUrl,
  metaAppId,
  metaSecretSet,
  linkedinClientId,
  linkedinSecretSet,
  youtubeClientId,
  youtubeSecretSet,
  onClose,
  onRename,
  onDisconnect,
  refresh,
}: {
  connection: Connection;
  baseUrl: string;
  metaAppId: string;
  metaSecretSet: boolean;
  linkedinClientId: string;
  linkedinSecretSet: boolean;
  youtubeClientId: string;
  youtubeSecretSet: boolean;
  onClose: () => void;
  onRename: (name: string) => Promise<void>;
  onDisconnect: (account: Account) => void;
  refresh: () => Promise<void>;
}) {
  const [name, setName] = useState(connection.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const id = encodeURIComponent(connection.id);

  const saveName = async () => {
    if (!name.trim()) {
      setError("Account name is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onRename(name.trim());
    } catch (renameError) {
      setError(renameError instanceof Error ? renameError.message : String(renameError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Edit ${connection.name}`}
        className="my-6 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111726]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Edit account</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Name the client, save its app credentials, then connect each platform.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-4 py-4">
          <div className="flex flex-wrap items-end gap-2">
            <label className="min-w-[200px] flex-1">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Client name
              </span>
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                className="mt-1 h-8 text-xs"
              />
            </label>
            <Button type="button" size="sm" onClick={saveName} disabled={saving || !name.trim()}>
              <Pencil className="mr-1.5 h-3 w-3" />
              Save name
            </Button>
          </div>
          {error && <p className="text-[10px] text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="space-y-3">
            <section className="rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 px-3 py-2.5 dark:border-slate-800">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">Facebook + Instagram</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    One Meta login connects the Page and its linked Instagram account.
                  </p>
                </div>
                <ConnectButton
                  href={`${baseUrl}/auth/meta?connection=${id}`}
                  label="Connect Meta"
                  connected={accountsFor(connection, "facebook").length > 0}
                  disabledReason={
                    metaAppId && metaSecretSet ? undefined : "Save Meta app credentials below"
                  }
                />
              </div>
              <div className="space-y-2 px-3 py-2.5">
                <CredentialForm
                  key={`meta-${metaAppId}-${metaSecretSet}`}
                  idLabel="App ID"
                  clientId={metaAppId}
                  secretSet={metaSecretSet}
                  endpoint="/api/admin/social/settings/meta"
                  bodyKey="meta"
                  onSaved={refresh}
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <p className="mb-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      Facebook Page
                    </p>
                    <AccountList
                      accounts={accountsFor(connection, "facebook")}
                      onRemove={onDisconnect}
                    />
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      Instagram
                    </p>
                    <AccountList
                      accounts={accountsFor(connection, "instagram")}
                      onRemove={onDisconnect}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 px-3 py-2.5 dark:border-slate-800">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">LinkedIn</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Each LinkedIn member is stored separately.
                  </p>
                </div>
                <ConnectButton
                  href={`${baseUrl}/auth/linkedin?connection=${id}`}
                  label="Connect LinkedIn"
                  connected={accountsFor(connection, "linkedin").length > 0}
                  disabledReason={
                    linkedinClientId && linkedinSecretSet
                      ? undefined
                      : "Save LinkedIn credentials below"
                  }
                />
              </div>
              <div className="space-y-2 px-3 py-2.5">
                <CredentialForm
                  key={`linkedin-${linkedinClientId}-${linkedinSecretSet}`}
                  idLabel="Client ID"
                  clientId={linkedinClientId}
                  secretSet={linkedinSecretSet}
                  endpoint="/api/admin/social/settings/linkedin"
                  bodyKey="client"
                  onSaved={refresh}
                />
                <AccountList accounts={accountsFor(connection, "linkedin")} onRemove={onDisconnect} />
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 px-3 py-2.5 dark:border-slate-800">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">YouTube</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Video posts only; connect each Google account separately.
                  </p>
                </div>
                <ConnectButton
                  href={`${baseUrl}/auth/youtube?connection=${id}`}
                  label="Connect YouTube"
                  connected={accountsFor(connection, "youtube").length > 0}
                  disabledReason={
                    youtubeClientId && youtubeSecretSet
                      ? undefined
                      : "Save YouTube credentials below"
                  }
                />
              </div>
              <div className="space-y-2 px-3 py-2.5">
                <CredentialForm
                  key={`youtube-${youtubeClientId}-${youtubeSecretSet}`}
                  idLabel="Client ID"
                  clientId={youtubeClientId}
                  secretSet={youtubeSecretSet}
                  endpoint="/api/admin/social/settings/youtube"
                  bodyKey="client"
                  onSaved={refresh}
                />
                <AccountList accounts={accountsFor(connection, "youtube")} onRemove={onDisconnect} />
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ConnectionsSection({
  connections,
  baseUrl,
  metaAppId,
  metaSecretSet,
  linkedinClientId,
  linkedinSecretSet,
  youtubeClientId,
  youtubeSecretSet,
  onOpenGuide,
  refresh,
}: {
  connections: Connection[];
  baseUrl: string;
  metaAppId: string;
  metaSecretSet: boolean;
  linkedinClientId: string;
  linkedinSecretSet: boolean;
  youtubeClientId: string;
  youtubeSecretSet: boolean;
  onOpenGuide: () => void;
  refresh: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const editing = connections.find((connection) => connection.id === editingId) ?? null;

  const addConnection = async () => {
    const name = await promptDialog({
      title: "Add account",
      description: "Enter the client name. You can add app credentials and connect platforms next.",
      label: "Client name",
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
      if (data?.id) setEditingId(data.id);
      await refresh();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : String(createError));
    } finally {
      setBusy(false);
    }
  };

  const renameConnection = async (name: string) => {
    if (!editing) return;
    setError("");
    const response = await fetch(
      `/api/admin/social/connections/${encodeURIComponent(editing.id)}`,
      {
        method: "PATCH",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      },
    );
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) throw new Error(data?.error || "Could not rename the account");
    setMessage("Name saved.");
    await refresh();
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
      if (editingId === connection.id) setEditingId(null);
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
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Accounts</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Name each client, then connect its apps. Connected and pending are shown per row.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={onOpenGuide}>
            Setup guide
          </Button>
          <Button type="button" size="sm" onClick={addConnection} disabled={busy}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add account
          </Button>
        </div>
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
              No accounts yet. Click <span className="font-semibold">Add account</span> and enter the
              client name.
            </p>
          </div>
        )}

        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {connections.map((connection) => {
            const connected = appCount(connection);
            const pending = PLATFORMS.length - connected;

            return (
              <li key={connection.id} className="flex items-center gap-3 px-4 py-3">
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
                  onClick={() => setEditingId(connection.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:text-white"
                >
                  <Pencil className="h-3 w-3" />
                  Edit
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
              </li>
            );
          })}
        </ul>
      </div>

      {editing && (
        <EditDialog
          connection={editing}
          baseUrl={baseUrl}
          metaAppId={metaAppId}
          metaSecretSet={metaSecretSet}
          linkedinClientId={linkedinClientId}
          linkedinSecretSet={linkedinSecretSet}
          youtubeClientId={youtubeClientId}
          youtubeSecretSet={youtubeSecretSet}
          onClose={() => setEditingId(null)}
          onRename={renameConnection}
          onDisconnect={disconnectAccount}
          refresh={refresh}
        />
      )}
    </section>
  );
}
