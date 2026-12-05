"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  Upload,
  UserRound,
} from "lucide-react";

import { AdminShell } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ADMIN_SERVICES_GROUP } from "@/lib/admin-nav";
import { authClient, useAuth } from "@/lib/auth-context";
import { apiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

export default function AdminProfilePage() {
  const { session, loading } = useAuth();
  const user = session?.user;

  const [name, setName] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    setName(user.name ?? "");
    setImageUrl(user.image ?? "");
    setImageFailed(false);
  }, [user]);

  const uploadImage = async (file: File) => {
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (file.type && !allowed.includes(file.type)) {
      setError("Choose a JPG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Photo must be 5MB or smaller.");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        credentials: "include",
        body: form,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || typeof data?.url !== "string") {
        setError(apiErrorMessage(data, "Could not upload the photo."));
        return;
      }
      setImageUrl(data.url);
      setImageFailed(false);
    } catch {
      setError("Could not reach the server. The photo was not uploaded.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const result = await authClient.updateUser({
        name: name.trim() || undefined,
        image: imageUrl || null,
      });
      if (result.error) {
        setError(result.error.message || "Could not save your profile.");
        return;
      }
      setMessage("Profile updated.");
    } catch {
      setError("Could not save your profile. Try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-[#090E17] text-slate-900 dark:text-white">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-[#090E17] px-4">
        <Card className="w-full max-w-md border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
          <CardHeader>
            <CardTitle>Admin profile</CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/login?next=/admin/profile" className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
              Sign in to continue
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const initials = (name.trim() || user.email).slice(0, 2).toUpperCase();

  return (
    <AdminShell
      title="My profile"
      subtitle="Update the name and photo shown in the admin navigation."
      breadcrumb="Account > My profile"
      headerIcon={UserRound}
      groups={[
        {
          label: "Account",
          items: [{ key: "profile", label: "My profile", icon: UserRound }],
        },
        ADMIN_SERVICES_GROUP,
      ]}
      activeKey="profile"
      liveHref="/"
      actions={
        <Button
          onClick={() => void save()}
          disabled={saving}
          className="h-10 rounded-xl bg-indigo-600 px-4 font-semibold text-white hover:bg-indigo-500"
        >
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Save profile
        </Button>
      }
    >
      <div className="mx-auto max-w-2xl space-y-5">
        <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726]">
          <CardHeader>
            <CardTitle className="text-sm text-slate-900 dark:text-slate-200">Profile photo</CardTitle>
            <p className="text-xs text-slate-500">
              This photo appears in the admin navigation. It does not change your public team
              directory photo.
            </p>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-4">
            {imageUrl && !imageFailed ? (
              <img
                src={imageUrl}
                alt={name || user.email}
                onError={() => setImageFailed(true)}
                className="h-20 w-20 rounded-2xl object-cover ring-2 ring-indigo-500/30"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-xl font-bold text-white ring-2 ring-indigo-500/30">
                {initials}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadImage(file);
                }}
              />
              <Button
                variant="outline"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="h-10 rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131B2E] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              >
                {uploading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="mr-2 h-4 w-4" />
                )}
                {uploading ? "Uploading…" : "Change photo"}
              </Button>
              {imageUrl && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setImageUrl("");
                    setImageFailed(false);
                  }}
                  className="h-10 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300"
                >
                  Remove photo
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726]">
          <CardHeader>
            <CardTitle className="text-sm text-slate-900 dark:text-slate-200">Account details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">Name</label>
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                className="border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B101B] text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <Input
                  value={user.email}
                  readOnly
                  className="border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B101B] pl-9 text-slate-500 dark:text-slate-400"
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Email changes are managed from the administrator account settings.
              </p>
            </div>
            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Open public member profile <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
            {error}
          </div>
        )}
        {message && (
          <div className={cn("flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400")}>
            <CheckCircle2 className="h-4 w-4" />
            {message}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
