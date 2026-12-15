"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { authClient, useAuth } from "@/lib/auth-context";
import GradientPicker from "@/components/GradientPicker";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { apiErrorMessage } from "@/lib/api-error";
import type { OrgRole, OrgTeam } from "@/lib/team";

type MeResponse = {
  user: { id: string; email: string } | null;
  isAdmin: boolean;
  roles: OrgRole[];
  teams: OrgTeam[];
  member: {
    id: string;
    name: string;
    role: string;
    bio: string;
    imageUrl: string | null;
    profileUrl: string | null;
    linkedinUrl: string | null;
    gradient: string;
    teamId: string | null;
    teamName: string | null;
  } | null;
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none transition-colors placeholder:text-fog focus:border-violet-400/60";

export default function ProfilePage() {
  const { session, loading: authLoading } = useAuth();

  const [me, setMe] = useState<MeResponse | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [bio, setBio] = useState("");
  const [profileUrl, setProfileUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [gradient, setGradient] = useState<string>("from-violet-500 to-purple-500");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/me", { credentials: "include" });
    const data: MeResponse = await res.json();
    setMe(data);

    if (data.member) {
      setName(data.member.name);
      setRole(data.member.role);
      setBio(data.member.bio ?? "");
      setProfileUrl(data.member.profileUrl ?? "");
      setLinkedinUrl(data.member.linkedinUrl ?? "");
      setGradient(data.member.gradient);
      setImageUrl(data.member.imageUrl);
    }
  }, []);

  const initialize = useCallback(
    async (hasSession: boolean) => {
      if (!hasSession) return;

      try {
        await load();
      } catch {
        setError("Could not load your profile");
      } finally {
        setLoaded(true);
      }
    },
    [load],
  );

  useEffect(() => {
    if (authLoading) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async loader updates state after awaits
    void initialize(Boolean(session));
  }, [authLoading, session, initialize]);

  const uploadImage = async (file: File) => {
    if (uploading) return;
    setUploading(true);
    setError("");

    const form = new FormData();
    form.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: form,
        credentials: "include",
      });
      const body = await res.json().catch(() => null);

      if (!res.ok) {
        setError(apiErrorMessage(body, "Upload failed"));
        return;
      }

      setImageUrl(body.url);
    } catch {
      setError("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!me?.member || saving) return;
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const res = await fetch(`/api/team/${me.member.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, role, bio, profileUrl, linkedinUrl, gradient, imageUrl }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(apiErrorMessage(data, "Failed to save profile"));
        return;
      }

      setMessage("Profile updated");
      await load();
    } catch {
      setError("Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || (session && !loaded)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-ink text-slate-900 dark:text-white">
        Loading...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-ink px-6 text-slate-900 dark:text-white">
        <div className="w-full max-w-md rounded-3xl glass p-8 text-center">
          <h1 className="mb-2 font-display text-2xl font-bold">My Profile</h1>
          <p className="mb-6 text-sm text-mist">Sign in to edit your team profile.</p>
          <Link
            href="/login?next=/profile"
            className="block w-full rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-4 py-3 text-sm font-semibold text-white shadow-glow transition-all hover:scale-[1.02]"
          >
            Login
          </Link>
          <Link href="/team" className="mt-4 block text-xs text-mist hover:text-slate-900 dark:hover:text-white">
            ← Back to team page
          </Link>
        </div>
      </div>
    );
  }

  if (!me?.member) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-ink px-6 text-slate-900 dark:text-white">
        <div className="w-full max-w-md rounded-3xl glass p-8 text-center">
          <h1 className="mb-2 font-display text-2xl font-bold">No team profile</h1>
          <p className="mb-6 text-sm text-mist">
            {session.user.email} is not linked to a team member yet. Ask an admin to add you to
            the team.
          </p>
          <Link href="/team" className="text-xs text-mist hover:text-slate-900 dark:hover:text-white">
            ← Back to team page
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-ink font-sans text-slate-900 dark:text-[#F7F9FC] flex flex-col justify-between">
      <Navbar />

      <main className="px-6 pt-36 pb-20 flex-grow">
        <div className="mx-auto max-w-2xl">
          <div className="mb-8 text-center">
            <h1 className="font-display text-3xl font-bold">My Profile</h1>
            <p className="text-xs text-mist">Signed in as {session.user.email}</p>
          </div>

        <div className="rounded-3xl glass p-6">
          <div className="mb-5 flex items-center gap-4">
            <div className="relative h-20 w-20">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={name}
                  className="h-20 w-20 rounded-2xl object-cover"
                />
              ) : (
                <div
                  className={`flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} font-display text-2xl font-bold text-white`}
                >
                  {name.trim().slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>
            <label className="cursor-pointer rounded-xl bg-slate-100 dark:bg-white/5 px-4 py-2 text-xs text-slate-700 dark:text-mist transition-colors hover:bg-slate-200 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white">
              {uploading ? "Uploading..." : "Change photo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadImage(file);
                }}
              />
            </label>
          </div>

          <div className="space-y-3">
            <input
              className={inputClass}
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <select
              className={inputClass}
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="" className="bg-ink">
                No role yet
              </option>
              {(me?.roles ?? []).map((option) => (
                <option key={option.id} value={option.name} className="bg-ink">
                  {option.name}
                </option>
              ))}
              {role && !(me?.roles ?? []).some((option) => option.name === role) && (
                <option value={role} className="bg-ink">
                  {role}
                </option>
              )}
            </select>
            <input
              className={inputClass}
              placeholder="Portfolio URL (optional)"
              value={profileUrl}
              onChange={(e) => setProfileUrl(e.target.value)}
            />
            <input
              className={inputClass}
              placeholder="LinkedIn URL (optional)"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
            />
            {me?.member?.teamName && (
              <p className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-2.5 text-sm text-slate-600 dark:text-mist">
                Team: <span className="font-semibold text-slate-900 dark:text-white">{me.member.teamName}</span>
              </p>
            )}
            <div>
              <p className="mb-2 text-xs uppercase tracking-widest text-mist">Card colour</p>
              <GradientPicker value={gradient} onChange={setGradient} />
            </div>
            <textarea
              className={inputClass}
              rows={4}
              placeholder="Short bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
          {message && <p className="mt-3 text-sm text-emerald-600 dark:text-emerald-300">{message}</p>}

          <div className="mt-5 flex gap-3">
            <button
              onClick={save}
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-5 py-2.5 text-sm font-semibold text-white shadow-glow transition-all hover:scale-[1.02] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save profile"}
            </button>
            <Link
              href="/team"
              className="rounded-xl bg-slate-100 dark:bg-white/5 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-mist transition-colors hover:bg-slate-200 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white"
            >
              View team page
            </Link>
            <button
              onClick={() => authClient.signOut()}
              className="ml-auto rounded-xl bg-slate-100 dark:bg-white/5 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-mist transition-colors hover:bg-slate-200 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
      </main>

      <Footer />
    </div>
  );
}
