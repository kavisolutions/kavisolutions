"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  ExternalLink,
  Layers3,
  Loader2,
  LogOut,
  Moon,
  Rocket,
  ShieldX,
  Sun,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { useTheme } from "@/components/ThemeProvider";
import { useAccess } from "@/lib/access-context";
import { authClient, useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

export type AdminNavItem = {
  key: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  external?: boolean;
  count?: number | null;
  permission?: string;
};

export type AdminNavGroup = { label: string; items: AdminNavItem[] };

export type AdminShellProps = {
  title: string;
  subtitle?: string;
  breadcrumb?: string;
  headerIcon?: LucideIcon;
  pill?: string; // legacy support for breadcrumb fallback
  bannerTitle?: string;
  bannerDescription?: string;
  bannerIcon?: LucideIcon;
  groups: AdminNavGroup[];
  activeKey?: string;
  activeServiceKey?: string;
  onNavigate?: (key: string) => void;
  children: ReactNode;
  actions?: ReactNode;
  kpiStrip?: ReactNode;
  toolbar?: ReactNode;
  publishLabel?: string;
  onPublish?: () => void;
  publishDisabled?: boolean;
  publishBusy?: boolean;
  notificationCount?: number;
  onNotifications?: () => void;
  backHref?: string;
  liveHref?: string;
  notice?: string;
  error?: string;
  requiredPermission?: string;
};

export function AdminShell({
  title,
  subtitle,
  breadcrumb,
  headerIcon: HeaderIcon = Layers3,
  pill,
  groups,
  activeKey,
  activeServiceKey,
  onNavigate,
  children,
  actions,
  kpiStrip,
  toolbar,
  notificationCount = 0,
  onNotifications,
  backHref = "/",
  liveHref = "/",
  notice,
  error,
  requiredPermission,
}: AdminShellProps) {
  const { theme, setTheme } = useTheme();
  const { session } = useAuth();
  const { loading: accessLoading, can } = useAccess();
  const user = session?.user;
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [title]);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.image]);

  useEffect(() => {
    if (!profileOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileOpen]);

  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      window.location.href = "/login";
    }
  };

  const activeBreadcrumb = breadcrumb || pill || "Workspace > Administration";
  const waitingForAccess = Boolean(requiredPermission) && accessLoading;
  const denied = Boolean(requiredPermission) && !accessLoading && !can(requiredPermission);
  const visibleGroups = accessLoading
    ? groups
    : groups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => can(item.permission)),
        }))
        .filter((group) => group.items.length > 0);

  const renderNavItem = (item: AdminNavItem) => {
    const active = activeKey === item.key || activeServiceKey === item.key;
    const className = cn(
      "group flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-all",
      active
        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/25"
        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white",
    );

    const content = (
      <>
        <span className="flex min-w-0 items-center gap-3">
          <item.icon
            className={cn(
              "h-4 w-4 shrink-0 transition-colors",
              active
                ? "text-white"
                : "text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200",
            )}
          />
          <span className="truncate">{item.label}</span>
          {item.external && (
            <ExternalLink
              className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300"
              aria-hidden="true"
            />
          )}
        </span>
        {item.count !== undefined && item.count !== null && (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
              active
                ? "bg-white/20 text-white"
                : "text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-400",
            )}
          >
            {item.count}
          </span>
        )}
      </>
    );

    if (item.href) {
      return (
        <Link
          key={item.key}
          href={item.href}
          target={item.external ? "_blank" : undefined}
          rel={item.external ? "noreferrer" : undefined}
          aria-current={active ? "page" : undefined}
          aria-label={item.external ? `${item.label} (opens in a new tab)` : undefined}
          className={className}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        key={item.key}
        type="button"
        onClick={() => onNavigate?.(item.key)}
        aria-current={active ? "page" : undefined}
        className={className}
      >
        {content}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090E17] text-slate-900 dark:text-[#F7F9FC] font-sans antialiased selection:bg-indigo-600/30 selection:text-indigo-900 dark:selection:text-white">
      {/* 1. LEFT SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 dark:border-slate-800/60 bg-white dark:bg-[#0C121E] lg:flex">
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800/60 px-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/30">
              <HeaderIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight text-slate-900 dark:text-white">Admin Panel</p>
              <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {title || "Team Management"}
              </p>
            </div>
          </div>
          <Link
            href={backHref}
            title="Back to site"
            aria-label="Back to site"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111726] text-slate-500 dark:text-slate-400 transition-colors hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3.5 py-4 scrollbar-none">
          {visibleGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
                {group.label}
              </p>
              <div className="space-y-1">{group.items.map(renderNavItem)}</div>
            </div>
          ))}
        </nav>

        {/* Bottom Promotion Card: Live Site with 3D Rocket Glow */}
        <div className="p-3.5 border-t border-slate-200 dark:border-slate-800/60">
          <Link
            href={liveHref}
            target="_blank"
            rel="noreferrer"
            className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-indigo-100 dark:border-slate-800/90 bg-gradient-to-br from-indigo-50/90 via-white to-blue-50/80 dark:from-[#111827] dark:via-[#0F172A] dark:to-[#1E1B4B] p-4 shadow-sm dark:shadow-lg transition-all hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:shadow-indigo-500/10"
          >
            {/* Ambient Cyan/Purple Glow */}
            <div className="pointer-events-none absolute -right-4 -bottom-4 h-20 w-20 rounded-full bg-indigo-500/15 dark:bg-indigo-500/25 blur-xl group-hover:bg-indigo-500/25 dark:group-hover:bg-indigo-500/35 transition-colors" />
            <div className="pointer-events-none absolute right-8 top-1 h-12 w-12 rounded-full bg-cyan-500/15 dark:bg-cyan-500/20 blur-lg" />

            <div className="z-10 min-w-0">
              <span className="block text-sm font-bold text-slate-900 dark:text-white tracking-tight">Live Site</span>
              <span className="mt-1 flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 group-hover:text-indigo-500 dark:group-hover:text-indigo-300">
                View public page <ExternalLink className="h-3 w-3" />
              </span>
            </div>

            {/* Rocket Icon Graphic */}
            <div className="z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/25 text-indigo-600 dark:text-indigo-400 shadow-sm dark:shadow-md group-hover:scale-110 transition-transform">
              <Rocket className="h-5 w-5 text-indigo-600 dark:text-indigo-300 -rotate-45" />
            </div>
          </Link>
        </div>
      </aside>

      {/* 2. MAIN LAYOUT AREA */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-end border-b border-slate-200 dark:border-slate-800/60 bg-white/90 dark:bg-[#090E17]/95 px-6 backdrop-blur-md lg:px-10">
          {/* Right Action Icons: Theme Toggle, Notifications, User Profile */}
          <div className="flex shrink-0 items-center gap-3">
            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-600 dark:text-slate-400 transition-colors hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white shadow-xs dark:shadow-none"
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* Notification Bell */}
            <button
              type="button"
              onClick={onNotifications}
              title={notificationCount > 0 ? `${notificationCount} unread notifications` : "Notifications"}
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-600 dark:text-slate-400 transition-colors hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white shadow-xs dark:shadow-none"
            >
              <Bell className="h-4 w-4" />
              {notificationCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-sm shadow-rose-500/50">
                  {notificationCount}
                </span>
              )}
            </button>

            {/* User Profile Dropdown */}
            <div ref={profileRef} className="relative pl-1">
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                title="Profile menu"
                className="flex items-center gap-2 rounded-full transition-opacity hover:opacity-85 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-[#0C121E]"
              >
                {user?.image && !avatarFailed ? (
                  <img
                    src={user.image}
                    alt={user.name || "User"}
                    onError={() => setAvatarFailed(true)}
                    className="h-9 w-9 rounded-full object-cover ring-2 ring-indigo-500/30"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-xs font-bold text-white ring-2 ring-indigo-500/30">
                    {user?.name
                      ? user.name.slice(0, 2).toUpperCase()
                      : user?.email?.slice(0, 2).toUpperCase() || "AD"}
                  </div>
                )}
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+10px)] z-50 w-56 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] p-1.5 shadow-xl dark:shadow-2xl dark:shadow-black/50"
                >
                  <div className="border-b border-slate-100 dark:border-slate-800/80 px-3 py-2.5">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {user?.name || "Administrator"}
                    </p>
                    <p className="truncate text-[10px] text-slate-500">{user?.email}</p>
                  </div>
                  <Link
                    href="/admin/profile"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                  >
                    <UserRound className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    View profile
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void signOut()}
                    disabled={signingOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-rose-600 dark:text-rose-400 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300 disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" />
                    {signingOut ? "Logging out…" : "Log out"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-6 py-8 lg:px-10">
          {/* Mobile Section Nav Scroller */}
          <div className="mb-6 flex gap-2 overflow-x-auto lg:hidden scrollbar-none pb-1">
            {groups
              .flatMap((g) => g.items)
              .map((item) => {
                const mobileClassName = cn(
                  "shrink-0 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-all",
                  activeKey === item.key
                    ? "border-indigo-500 bg-indigo-600 text-white"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white",
                );

                if (item.href) {
                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      target={item.external ? "_blank" : undefined}
                      rel={item.external ? "noreferrer" : undefined}
                      aria-label={
                        item.external ? `${item.label} (opens in a new tab)` : undefined
                      }
                      className={mobileClassName}
                    >
                      {item.label}
                    </Link>
                  );
                }

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onNavigate?.(item.key)}
                    className={mobileClassName}
                  >
                    {item.label}
                  </button>
                );
              })}
          </div>

          {/* Breadcrumbs */}
          <div className="mb-3 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            {activeBreadcrumb.split(">").map((crumb, idx, arr) => (
              <span key={idx} className="flex items-center gap-1.5">
                <span className={idx === arr.length - 1 ? "text-slate-800 dark:text-slate-300 font-semibold" : ""}>
                  {crumb.trim()}
                </span>
                {idx < arr.length - 1 && <ChevronRight className="h-3 w-3 text-slate-400 dark:text-slate-600" />}
              </span>
            ))}
          </div>

          {/* Standard Page Header Row: Squircle Icon + Title + Subtitle + Action Buttons */}
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-600/20 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 shadow-sm dark:shadow-lg dark:shadow-indigo-600/10">
                <HeaderIcon className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                  {title}
                </h1>
                {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
              </div>
            </div>

            {/* Action Buttons */}
            {actions && !denied && <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>}
          </div>

          {/* Notifications / Errors */}
          {notice && !denied && (
            <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              <span>{notice}</span>
            </div>
          )}

          {error && !denied && (
            <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-400">
              <span className="h-2 w-2 rounded-full bg-rose-500 dark:bg-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Standard Slot: KPI Metrics Strip */}
          {!denied && kpiStrip}

          {/* Standard Slot: Search & Filter Toolbar */}
          {!denied && toolbar}

          {/* Main Content (Table / Card Grid / Forms) */}
          <div className="w-full">
            {waitingForAccess ? (
              <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
                <Loader2 className="h-6 w-6 animate-spin" />
                <p className="text-sm font-medium">Checking access…</p>
              </div>
            ) : denied ? (
              <div className="flex min-h-[40vh] items-center justify-center">
                <div className="w-full max-w-md rounded-2xl border border-rose-500/25 bg-white p-8 text-center shadow-sm dark:bg-[#111726]">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500">
                    <ShieldX className="h-6 w-6" />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Access denied</h2>
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    Your access role does not include this page. Ask a super admin to grant{" "}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">
                      {requiredPermission}
                    </code>
                    .
                  </p>
                </div>
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
