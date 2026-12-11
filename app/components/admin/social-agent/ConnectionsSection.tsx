"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  Clock,
  ExternalLink,
  MoreVertical,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  Users,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { confirmDialog, promptDialog } from "@/components/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { Account, Connection } from "./types";

const PLATFORMS = [
  { key: "facebook", label: "Facebook" },
  { key: "instagram", label: "Instagram" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "youtube", label: "YouTube" },
] as const;

type BrandKey = (typeof PLATFORMS)[number]["key"];

function BrandGlyph({ brand, className }: { brand: BrandKey; className?: string }) {
  if (brand === "facebook") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
        <path d="M24 12.073C24 5.446 18.627 0 12 0S0 5.446 0 12.073C0 18.062 4.388 23.026 10.125 23.926v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.026 24 18.062 24 12.073z" />
      </svg>
    );
  }
  if (brand === "instagram") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (brand === "linkedin") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

const BRAND: Record<
  BrandKey,
  {
    tile: string;
    card: string;
    glow: string;
    watermark: string;
  }
> = {
  facebook: {
    tile: "bg-[#1877F2]",
    card: "dark:from-[#0C1A31] dark:via-[#0A1425] dark:to-[#091019]",
    glow: "dark:border-blue-500/15",
    watermark: "text-[#1877F2]",
  },
  instagram: {
    tile: "bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF]",
    card: "dark:from-[#241227] dark:via-[#1B101F] dark:to-[#120B15]",
    glow: "dark:border-pink-500/15",
    watermark: "text-[#DD2A7B]",
  },
  linkedin: {
    tile: "bg-[#0A66C2]",
    card: "dark:from-[#0A1B33] dark:via-[#091526] dark:to-[#08101C]",
    glow: "dark:border-sky-500/15",
    watermark: "text-[#0A66C2]",
  },
  youtube: {
    tile: "bg-[#FF0033]",
    card: "dark:from-[#2A0E16] dark:via-[#1E0B11] dark:to-[#13070B]",
    glow: "dark:border-rose-500/15",
    watermark: "text-[#FF0033]",
  },
};

function accountsFor(connection: Connection, platform: string): Account[] {
  return connection.accounts.filter((account) => account.platform === platform);
}

function appCount(connection: Connection): number {
  return PLATFORMS.filter((platform) => accountsFor(connection, platform.key).length > 0).length;
}

function PendingBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-300">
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
    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-white/10 dark:bg-white/[0.04]">
      <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-medium text-slate-700 dark:text-slate-100">
          {account.label || account.accountName || account.accountId}
        </p>
        <p className="truncate text-[10px] text-slate-400 dark:text-slate-500">ID {account.accountId}</p>
      </div>
      <button
        type="button"
        onClick={() => onRemove(account)}
        className="shrink-0 text-slate-400 transition-colors hover:text-rose-500 dark:text-slate-500 dark:hover:text-rose-400"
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
    return <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-300">{disabledReason}</span>;
  }
  return (
    <button
      type="button"
      onClick={() => window.open(href, "_blank", "noopener,noreferrer")}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-[10px] font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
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
            className="mt-1 h-8 border-slate-200 bg-white text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0A101B] dark:text-slate-100"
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
            className="mt-1 h-8 border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-[#0A101B] dark:text-slate-100 dark:placeholder:text-slate-600"
          />
        </label>
        <Button
          type="submit"
          size="sm"
          className="rounded-lg bg-slate-700 text-xs font-semibold text-white hover:bg-slate-600"
          disabled={saving || !id.trim()}
        >
          {saving ? "Saving..." : "Save"}
        </Button>
      </div>
      {note && <p className="text-[10px] text-emerald-600 dark:text-emerald-400">{note}</p>}
      {error && <p className="text-[10px] text-rose-600 dark:text-rose-400">{error}</p>}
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
  credentialForm: React.ReactNode;
}) {
  const connected = accounts.length > 0;
  const style = BRAND[brand];

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm",
        "dark:border-slate-800 dark:bg-gradient-to-br",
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

        <details className="group mt-3 border-t border-slate-200 pt-2 dark:border-white/10">
          <summary className="flex cursor-pointer list-none items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" />
            App credentials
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
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Accounts</h2>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            One card per client. Click Edit to open that card&apos;s credentials and platform connections.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onOpenGuide}
            className="rounded-xl border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Settings2 className="mr-1.5 h-3.5 w-3.5" />
            Setup guide
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={addConnection}
            disabled={busy}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-xs font-semibold text-white hover:opacity-90"
          >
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
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center shadow-sm dark:border-slate-800 dark:bg-[#0B1220]">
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

          return (
            <div
              key={connection.id}
              className={cn(
                "rounded-2xl border border-slate-200 bg-white shadow-sm",
                "dark:border-slate-800 dark:bg-gradient-to-r dark:from-[#0C1526] dark:to-[#0A101B]",
              )}
            >
              <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg">
                  <Users className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {connection.name}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {connection.accounts.length} platform account
                    {connection.accounts.length === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-medium">
                  <span className="inline-flex items-center gap-1.5 text-emerald-500 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {connected} connected
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-500 dark:text-amber-400">
                    <Clock className="h-3.5 w-3.5" />
                    {pending} pending
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleEdit(connection)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[10px] font-semibold transition-colors",
                    isEditing
                      ? "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                      : "border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800",
                  )}
                >
                  {isEditing ? <X className="h-3 w-3" /> : <Pencil className="h-3 w-3" />}
                  {isEditing ? "Close" : "Edit"}
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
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
                <div className="border-t border-slate-200 px-4 py-4 dark:border-slate-800">
                  <div className="flex flex-wrap items-end gap-3">
                    <label className="min-w-[240px] flex-1">
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                        Client name
                      </span>
                      <Input
                        value={nameDraft}
                        onChange={(event) => setNameDraft(event.target.value)}
                        maxLength={80}
                        className="mt-1 h-9 text-xs dark:border-slate-700 dark:bg-[#0A101B] dark:text-slate-100"
                      />
                    </label>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => renameConnection(connection, nameDraft)}
                      disabled={busy || !nameDraft.trim()}
                      className="rounded-xl border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Pencil className="mr-1.5 h-3 w-3" />
                      Save name
                    </Button>
                  </div>

                  <div className="mt-3 grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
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
                      brand="instagram"
                      title="Instagram"
                      hint="Business or Creator account linked to the Facebook Page. Posts need an image."
                      accounts={instagram}
                      onRemove={disconnectAccount}
                      connectHref={`${baseUrl}/auth/meta?connection=${id}`}
                      connectLabel="Connect Meta"
                      connectActiveLabel="Add another Instagram"
                      connectDisabledReason={
                        metaAppId && metaSecretSet ? undefined : "Add Meta app credentials below"
                      }
                      credentialForm={
                        <p className="mt-2 text-[10px] text-slate-400">
                          Uses the same Meta app as Facebook. Save it in the Facebook card.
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
                      brand="youtube"
                      title="YouTube"
                      hint="Video posts only; connect each Google account separately."
                      accounts={youtube}
                      onRemove={disconnectAccount}
                      connectHref={`${baseUrl}/auth/youtube?connection=${id}`}
                      connectLabel="Connect YouTube"
                      connectActiveLabel="Add another channel"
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

                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-[10px] text-sky-700 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-300">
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
