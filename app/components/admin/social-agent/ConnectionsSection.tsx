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
    <form onSubmit={save} className="mt-2 space-y-2">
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
      {note && <p className="text-[10px] text-emerald-600 dark:text-emerald-400">{note}</p>}
      {error && <p className="text-[10px] text-rose-600 dark:text-rose-400">{error}</p>}
    </form>
  );
}

function PlatformCard({
  title,
  hint,
  accounts,
  onRemove,
  connectHref,
  connectLabel,
  connectDisabledReason,
  credentialForm,
}: {
  title: string;
  hint: string;
  accounts: Account[];
  onRemove: (account: Account) => void;
  connectHref: string;
  connectLabel: string;
  connectDisabledReason?: string;
  credentialForm: React.ReactNode;
}) {
  const connected = accounts.length > 0;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-[#111726]">
      <div className="flex items-start gap-2">
        <span
          className={cn(
            "mt-1.5 h-2 w-2 shrink-0 rounded-full",
            connected ? "bg-emerald-500" : "bg-rose-500",
          )}
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-900 dark:text-white">{title}</p>
          <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
            {connected
              ? `${accounts.length} account${accounts.length === 1 ? "" : "s"} connected`
              : "Not connected"}
          </p>
        </div>
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">{hint}</p>
      <div className="mt-2 space-y-1.5">
        <AccountList accounts={accounts} onRemove={onRemove} />
      </div>
      <div className="mt-2.5">
        <ConnectButton
          href={connectHref}
          label={connectLabel}
          connected={connected}
          disabledReason={connectDisabledReason}
        />
      </div>
      <details className="mt-2.5 border-t border-slate-200 pt-2 dark:border-slate-800">
        <summary className="cursor-pointer text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          App credentials
        </summary>
        {credentialForm}
      </details>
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
  const [nameDraft, setNameDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const toggleEdit = (connection: Connection) => {
    setEditingId((current) => (current === connection.id ? null : connection.id));
    setNameDraft(connection.name);
    setError("");
    setMessage("");
  };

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
      if (data?.id) {
        setEditingId(data.id);
        setNameDraft(trimmed);
      }
      await refresh();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : String(createError));
    } finally {
      setBusy(false);
    }
  };

  const renameConnection = async (connection: Connection, name: string) => {
    if (!name.trim()) {
      setError("Account name is required.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(
        `/api/admin/social/connections/${encodeURIComponent(connection.id)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: name.trim() }),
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
            One card per client. Click Edit to open that card&apos;s credentials and platform connections.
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

      {connections.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center shadow-sm dark:border-slate-800 dark:bg-[#111726]">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No accounts yet. Click <span className="font-semibold">Add account</span> and enter the
            client name.
          </p>
        </div>
      )}

      <div className="grid gap-3">
        {connections.map((connection) => {
          const connected = appCount(connection);
          const pending = PLATFORMS.length - connected;
          const isEditing = editingId === connection.id;
          const id = encodeURIComponent(connection.id);
          const facebook = accountsFor(connection, "facebook");
          const instagram = accountsFor(connection, "instagram");
          const linkedin = accountsFor(connection, "linkedin");
          const youtube = accountsFor(connection, "youtube");
          const metaAccounts = [...facebook, ...instagram];

          return (
            <div
              key={connection.id}
              className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]"
            >
              <div className="flex flex-wrap items-center gap-3 px-4 py-3">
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
                <div className="border-t border-slate-200 px-4 py-4 dark:border-slate-800">
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="min-w-[220px] flex-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Client name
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
                      onClick={() => renameConnection(connection, nameDraft)}
                      disabled={busy || !nameDraft.trim()}
                    >
                      <Pencil className="mr-1.5 h-3 w-3" />
                      Save name
                    </Button>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <PlatformCard
                      title="Facebook"
                      hint="Posts go to the connected Page, not a personal profile."
                      accounts={facebook}
                      onRemove={disconnectAccount}
                      connectHref={`${baseUrl}/auth/meta?connection=${id}`}
                      connectLabel="Connect Meta"
                      connectDisabledReason={
                        metaAppId && metaSecretSet ? undefined : "Add Meta app credentials below"
                      }
                      credentialForm={
                        <CredentialForm
                          key={`meta-${metaAppId}-${metaSecretSet}`}
                          idLabel="App ID"
                          clientId={metaAppId}
                          secretSet={metaSecretSet}
                          endpoint="/api/admin/social/settings/meta"
                          bodyKey="meta"
                          onSaved={refresh}
                        />
                      }
                    />
                    <PlatformCard
                      title="Instagram"
                      hint="Business or Creator account linked to the Facebook Page. Posts need an image."
                      accounts={instagram}
                      onRemove={disconnectAccount}
                      connectHref={`${baseUrl}/auth/meta?connection=${id}`}
                      connectLabel="Connect Meta"
                      connectDisabledReason={
                        metaAppId && metaSecretSet ? undefined : "Add Meta app credentials below"
                      }
                      credentialForm={
                        <p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400">
                          Uses the same Meta app as Facebook. Save it in the Facebook card.
                        </p>
                      }
                    />
                    <PlatformCard
                      title="LinkedIn"
                      hint="Each LinkedIn member is stored separately."
                      accounts={linkedin}
                      onRemove={disconnectAccount}
                      connectHref={`${baseUrl}/auth/linkedin?connection=${id}`}
                      connectLabel="Connect LinkedIn"
                      connectDisabledReason={
                        linkedinClientId && linkedinSecretSet
                          ? undefined
                          : "Add LinkedIn credentials below"
                      }
                      credentialForm={
                        <CredentialForm
                          key={`linkedin-${linkedinClientId}-${linkedinSecretSet}`}
                          idLabel="Client ID"
                          clientId={linkedinClientId}
                          secretSet={linkedinSecretSet}
                          endpoint="/api/admin/social/settings/linkedin"
                          bodyKey="client"
                          onSaved={refresh}
                        />
                      }
                    />
                    <PlatformCard
                      title="YouTube"
                      hint="Video posts only; connect each Google account separately."
                      accounts={youtube}
                      onRemove={disconnectAccount}
                      connectHref={`${baseUrl}/auth/youtube?connection=${id}`}
                      connectLabel="Connect YouTube"
                      connectDisabledReason={
                        youtubeClientId && youtubeSecretSet
                          ? undefined
                          : "Add YouTube credentials below"
                      }
                      credentialForm={
                        <CredentialForm
                          key={`youtube-${youtubeClientId}-${youtubeSecretSet}`}
                          idLabel="Client ID"
                          clientId={youtubeClientId}
                          secretSet={youtubeSecretSet}
                          endpoint="/api/admin/social/settings/youtube"
                          bodyKey="client"
                          onSaved={refresh}
                        />
                      }
                    />
                  </div>

                  {metaAccounts.length === 0 && (
                    <p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400">
                      Meta connects the Facebook Page and its linked Instagram account together.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
