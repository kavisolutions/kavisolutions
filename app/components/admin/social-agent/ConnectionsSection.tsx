"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MoreVertical,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  Users,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import type { Account, Connection } from "./types";
import { BRAND, BrandGlyph, type BrandKey, SocialInput } from "./ui";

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
    <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-amber-300 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-300">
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
    <div className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/90 px-2.5 py-2 transition-colors hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-white/20">
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500 dark:text-emerald-400" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold text-slate-800 dark:text-slate-100">
          {account.label || account.accountName || account.accountId}
        </p>
        <p className="truncate font-mono text-[10px] text-slate-400 dark:text-slate-500">
          ID {account.accountId}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onRemove(account)}
        className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
        title="Disconnect"
        aria-label={`Disconnect ${account.accountName || account.accountId}`}
      >
        <Trash2 className="h-3.5 w-3.5" />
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
    <div className="space-y-1.5">
      {accounts.map((account) => (
        <AccountLine key={account.id ?? account.accountId} account={account} onRemove={onRemove} />
      ))}
    </div>
  );
}

function ConnectButton({
  href,
  label,
  activeLabel,
  disabledReason,
  connected,
}: {
  href: string;
  label: string;
  activeLabel?: string;
  disabledReason?: string;
  connected: boolean;
}) {
  if (disabledReason) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50/80 px-2.5 py-1 text-[10px] font-semibold text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
        {disabledReason}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={() => window.open(href, "_blank", "noopener,noreferrer")}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-sm shadow-indigo-500/20 transition-all hover:opacity-90"
    >
      {connected ? (activeLabel ?? "Add another") : label}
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
  const [showSecret, setShowSecret] = useState(false);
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
      setNote("Credentials saved.");
      await onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={save}
      className="mt-2.5 space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-[#080D17]/80"
    >
      <div className="space-y-2">
        <label className="block space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {idLabel}
          </span>
          <SocialInput
            icon={KeyRound}
            value={id}
            onChange={(event) => setId(event.target.value)}
            placeholder={`Paste ${idLabel}`}
            className="h-9 bg-white dark:bg-[#0B111E]"
            required
          />
        </label>
        <label className="block space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              App Secret
            </span>
            {secretSet && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                Secret saved
              </span>
            )}
          </div>
          <SocialInput
            icon={Lock}
            type={showSecret ? "text" : "password"}
            value={secret}
            onChange={(event) => setSecret(event.target.value)}
            placeholder={secretSet ? "Leave blank to keep current" : "Paste secret"}
            className="h-9 bg-white dark:bg-[#0B111E]"
            rightElement={
              <button
                type="button"
                onClick={() => setShowSecret((visible) => !visible)}
                className="rounded-md p-1 text-slate-400 transition-colors hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                aria-label={showSecret ? "Hide secret" : "Show secret"}
              >
                {showSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            }
          />
        </label>
      </div>
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="min-w-0 flex-1">
          {note && (
            <p className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="h-3 w-3" />
              {note}
            </p>
          )}
          {error && <p className="text-[10px] font-medium text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
        <Button
          type="submit"
          size="sm"
          className="h-8 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-500"
          disabled={saving || !id.trim()}
        >
          {saving ? "Saving..." : "Save keys"}
        </Button>
      </div>
    </form>
  );
}

function PlatformCard({
  brand,
  title,
  hint,
  accounts,
  onRemove,
  connectHref,
  connectLabel,
  connectActiveLabel,
  connectDisabledReason,
  credentialStatus,
  credentialForm,
}: {
  brand: BrandKey;
  title: string;
  hint: string;
  accounts: Account[];
  onRemove: (account: Account) => void;
  connectHref: string;
  connectLabel: string;
  connectActiveLabel?: string;
  connectDisabledReason?: string;
  credentialStatus?: "configured" | "missing" | "shared";
  credentialForm: React.ReactNode;
}) {
  const connected = accounts.length > 0;
  const style = BRAND[brand];

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all hover:border-slate-300",
        "dark:border-slate-800 dark:bg-gradient-to-br dark:hover:border-slate-700",
        style.card,
        style.glow,
      )}
    >
      <BrandGlyph
        brand={brand}
        className={cn(
          "pointer-events-none absolute -right-3 -top-3 h-24 w-24 opacity-[0.07]",
          style.watermark,
        )}
      />
      <div className="relative">
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-lg",
              style.tile,
            )}
          >
            <BrandGlyph brand={brand} className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-base font-semibold leading-tight text-slate-900 dark:text-white">{title}</p>
            <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span className={cn("h-1.5 w-1.5 rounded-full", connected ? "bg-emerald-400" : "bg-rose-500")} />
              {connected ? `${accounts.length} connected` : "Not connected"}
            </p>
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{hint}</p>

        <div className="mt-3 space-y-1.5">
          <AccountList accounts={accounts} onRemove={onRemove} />
        </div>

        <div className="mt-3">
          <ConnectButton
            href={connectHref}
            label={connectLabel}
            activeLabel={connectActiveLabel}
            connected={connected}
            disabledReason={connectDisabledReason}
          />
        </div>

        <details className="group mt-3.5 border-t border-slate-200/80 pt-2.5 dark:border-white/10">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 transition-colors hover:bg-slate-100/80 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]">
            <span className="flex items-center gap-1.5">
              <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" />
              App credentials
            </span>
            {credentialStatus === "configured" && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-semibold normal-case tracking-normal text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                Configured
              </span>
            )}
            {credentialStatus === "missing" && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-semibold normal-case tracking-normal text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                Needs keys
              </span>
            )}
            {credentialStatus === "shared" && (
              <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[9px] font-semibold normal-case tracking-normal text-slate-600 dark:bg-white/10 dark:text-slate-300">
                Shared Meta
              </span>
            )}
          </summary>
          {credentialForm}
        </details>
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
  const [nameDraft, setNameDraft] = useState("");
  const [addingOpen, setAddingOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const toggleEdit = (connection: Connection) => {
    setEditingId((current) => (current === connection.id ? null : connection.id));
    setNameDraft(connection.name);
    setError("");
    setMessage("");
  };

  const createConnection = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newName.trim();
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
      setNewName("");
      setAddingOpen(false);
      setMessage(`Account “${trimmed}” created.`);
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

  const metaReady = Boolean(metaAppId && metaSecretSet);
  const linkedinReady = Boolean(linkedinClientId && linkedinSecretSet);
  const youtubeReady = Boolean(youtubeClientId && youtubeSecretSet);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Accounts</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            One card per client. Click Edit to open that card&apos;s credentials and platform connections.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onOpenGuide}
            className="h-9 rounded-xl border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Settings2 className="mr-1.5 h-3.5 w-3.5" />
            Setup guide
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setAddingOpen((open) => !open);
              setError("");
            }}
            disabled={busy}
            className="h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:opacity-90"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add account
          </Button>
        </div>
      </div>

      {addingOpen && (
        <form
          onSubmit={createConnection}
          className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 shadow-sm dark:border-indigo-500/25 dark:bg-[#0D1426]"
        >
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-[240px] flex-1 space-y-1.5">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                New client account name
              </span>
              <SocialInput
                icon={Users}
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="e.g. Arkasodhara or Kavi Farms"
                maxLength={80}
                autoFocus
                className="bg-white dark:bg-[#0A101B]"
              />
            </label>
            <div className="flex items-center gap-2">
              <Button
                type="submit"
                size="sm"
                disabled={busy || !newName.trim()}
                className="h-10 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:opacity-90"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                {busy ? "Creating..." : "Create account"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setAddingOpen(false);
                  setNewName("");
                }}
                className="h-10 rounded-xl border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300"
              >
                Cancel
              </Button>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            You can add app credentials and connect Facebook, Instagram, LinkedIn, and YouTube right after creating.
          </p>
        </form>
      )}

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {message}
        </p>
      )}

      {connections.length === 0 && !addingOpen && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/80 px-4 py-10 text-center shadow-sm dark:border-slate-800 dark:bg-[#0B1220]">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/25">
            <Users className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">No client accounts yet</p>
          <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
            Create your first client account to store platform credentials and connect social channels.
          </p>
          <Button
            type="button"
            size="sm"
            onClick={() => setAddingOpen(true)}
            className="mt-4 h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:opacity-90"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add your first account
          </Button>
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

          return (
            <div
              key={connection.id}
              className={cn(
                "overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-colors hover:border-slate-300",
                "dark:border-slate-800 dark:bg-gradient-to-r dark:from-[#0C1526] dark:to-[#0A101B] dark:hover:border-slate-700",
              )}
            >
              <div className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20">
                  <Users className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {connection.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {connection.accounts.length} platform account
                    {connection.accounts.length === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-medium">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {connected} connected
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
                    <Clock className="h-3.5 w-3.5" />
                    {pending} pending
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleEdit(connection)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition-colors",
                    isEditing
                      ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-200 dark:hover:bg-slate-800",
                  )}
                >
                  {isEditing ? <X className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
                  {isEditing ? "Close" : "Edit"}
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="shrink-0 rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      aria-label={`More actions for ${connection.name}`}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      className="text-rose-600 focus:text-rose-600"
                      onClick={() => removeConnection(connection)}
                    >
                      <Trash2 className="mr-2 h-3.5 w-3.5" />
                      Delete account
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {isEditing && (
                <div className="border-t border-slate-200 bg-slate-50/60 px-4 py-4 dark:border-slate-800 dark:bg-[#080D17]/60">
                  <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-[#0D1422]">
                    <label className="min-w-[240px] flex-1 space-y-1.5">
                      <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                        Client name
                      </span>
                      <SocialInput
                        icon={Users}
                        value={nameDraft}
                        onChange={(event) => setNameDraft(event.target.value)}
                        maxLength={80}
                        placeholder="Enter client name"
                      />
                    </label>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => renameConnection(connection, nameDraft)}
                      disabled={busy || !nameDraft.trim()}
                      className="h-10 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-indigo-500"
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" />
                      Save name
                    </Button>
                  </div>

                  <div className="mt-3.5 grid items-start gap-3 lg:grid-cols-2 xl:grid-cols-3">
                    <PlatformCard
                      brand="facebook"
                      title="Facebook"
                      hint="Posts go to the connected Page, not a personal profile."
                      accounts={facebook}
                      onRemove={disconnectAccount}
                      connectHref={`${baseUrl}/auth/meta?connection=${id}`}
                      connectLabel="Connect Meta"
                      connectActiveLabel="Add another Page"
                      connectDisabledReason={
                        metaReady ? undefined : "Add Meta app credentials below"
                      }
                      credentialStatus={metaReady ? "configured" : "missing"}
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
                      brand="instagram"
                      title="Instagram"
                      hint="Business or Creator account linked to the Facebook Page. Posts need an image."
                      accounts={instagram}
                      onRemove={disconnectAccount}
                      connectHref={`${baseUrl}/auth/meta?connection=${id}`}
                      connectLabel="Connect Meta"
                      connectActiveLabel="Add another Instagram"
                      connectDisabledReason={
                        metaReady ? undefined : "Add Meta app credentials below"
                      }
                      credentialStatus="shared"
                      credentialForm={
                        <p className="mt-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-[11px] leading-relaxed text-slate-500 dark:border-white/10 dark:bg-[#080D17]/80 dark:text-slate-400">
                          Uses the same Meta app as Facebook. Save your App ID and App Secret in the Facebook card.
                        </p>
                      }
                    />
                    <PlatformCard
                      brand="linkedin"
                      title="LinkedIn"
                      hint="Each LinkedIn member is stored separately."
                      accounts={linkedin}
                      onRemove={disconnectAccount}
                      connectHref={`${baseUrl}/auth/linkedin?connection=${id}`}
                      connectLabel="Connect LinkedIn"
                      connectActiveLabel="Add another member"
                      connectDisabledReason={
                        linkedinReady ? undefined : "Add LinkedIn credentials below"
                      }
                      credentialStatus={linkedinReady ? "configured" : "missing"}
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
                      brand="youtube"
                      title="YouTube"
                      hint="Video posts only; connect each Google account separately."
                      accounts={youtube}
                      onRemove={disconnectAccount}
                      connectHref={`${baseUrl}/auth/youtube?connection=${id}`}
                      connectLabel="Connect YouTube"
                      connectActiveLabel="Add another channel"
                      connectDisabledReason={
                        youtubeReady ? undefined : "Add YouTube credentials below"
                      }
                      credentialStatus={youtubeReady ? "configured" : "missing"}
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

                  <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-[11px] text-sky-700 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-300">
                    <CircleDashed className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Meta connects the Facebook Page and its linked Instagram account together.
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
