import "server-only";

import { unstable_cache, updateTag } from "next/cache";
import { getSupabaseConfig } from "@/shared/supabase/config";
import { logError } from "./log";

/** One tag per kind of content the admin can edit. Saving it expires only that tag. */
export const cacheTags = {
  site: "site",
  navigation: "navigation",
  contact: "contact",
  content: "content",
  faq: "faq",
  pages: "pages",
} as const;

export type CacheTag = (typeof cacheTags)[keyof typeof cacheTags];

export const allCacheTags = Object.values(cacheTags);

/** Expires the public site's cached copy of what was just edited (read-your-own-writes). */
export function expirePublicContent(...tags: CacheTag[]) {
  for (const tag of tags) updateTag(tag);
}

/** Safety net for edits made outside the admin (e.g. straight in Supabase). */
const MAX_AGE_SECONDS = 60 * 60 * 24;

/**
 * Wraps a public-content query in Next's data cache.
 * - `load` must throw on any error: failures are never cached.
 * - Without Supabase configured, or when `load` throws, `fallback` is returned (uncached),
 *   so the site always renders with the built-in copy.
 */
export function cachedQuery<A extends string[], T>(
  key: string,
  tags: CacheTag[],
  load: (...args: A) => Promise<T>,
  fallback: (...args: A) => T,
) {
  const cached = unstable_cache(load, ["public-content", key], {
    tags,
    revalidate: MAX_AGE_SECONDS,
  });

  return async (...args: A): Promise<T> => {
    if (!getSupabaseConfig()) return fallback(...args);

    try {
      return await cached(...args);
    } catch (error) {
      logError(`content:${key}`, error);
      return fallback(...args);
    }
  };
}
