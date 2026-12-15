"use client";

import { useEffect, useSyncExternalStore } from "react";

import {
  normalizePageVisibility,
  type PageVisibility,
} from "@/lib/public-pages";

let cached: PageVisibility | null = null;
let request: Promise<PageVisibility | null> | null = null;
let started = false;

const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) listener();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => cached;
const getServerSnapshot = () => null;

const load = (): Promise<PageVisibility | null> => {
  if (!request) {
    request = fetch("/api/pages", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json().catch(() => null)) as { pages?: unknown } | null;
        return normalizePageVisibility(data?.pages);
      })
      .catch(() => null);
  }
  return request;
};

const ensureLoaded = () => {
  if (cached || started) return;
  started = true;

  void load().then((next) => {
    if (!next) {
      /* Allow a later mount to retry after a transient API failure. */
      started = false;
      request = null;
      return;
    }
    cached = next;
    emit();
  });
};

/* Client-side companion to lib/pages.ts for the navigation. The initial
   server-rendered value is null (all links visible); the first fetch then
   filters the links. The module cache keeps later client-side navigations
   stable. */
export const usePageVisibility = (): PageVisibility | null => {
  const visibility = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  useEffect(() => {
    ensureLoaded();
  }, []);

  return visibility;
};

/* The admin screen calls this after a toggle so an in-app navigation picks up
   the new state without waiting for another API round-trip. */
export const updatePageVisibilityCache = (visibility: PageVisibility | null) => {
  cached = visibility;
  started = visibility !== null;
  request = visibility ? Promise.resolve(visibility) : null;
  emit();
};
