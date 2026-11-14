"use client";

import { useCallback, useEffect, useState } from "react";
import { callApi, type ApiResult } from "./call-api";
import { useApiErrorText } from "./use-api-error-text";

type Loaded<T> = { key: string; result: ApiResult<T>; lastData: T | null };

export type ApiQuery<T> = {
  /** True until the response for the current url (and reload) has arrived. */
  loading: boolean;
  /**
   * Data of the latest successful response — kept while a reload is in flight, so a
   * detail screen does not flash empty after a save. Lists hide it while `loading`.
   */
  data: T | null;
  /** Error message of the response for the current url, if it failed. */
  error: string | null;
  /** HTTP status of that failed response (404 → no retry button), else null. */
  errorStatus: number | null;
  /** Fetches the same url again (retry button, after a write). */
  reload: () => void;
};

/**
 * Loads `url` (a GET on /api/*) and reloads whenever it changes. A newer request
 * aborts the older one, so a slow response never overwrites a newer filter's result.
 * Loading is derived from "response key ≠ request key", so no state is set
 * synchronously inside the effect.
 */
export function useApiQuery<T>(url: string): ApiQuery<T> {
  const errorText = useApiErrorText();
  const [reloadCount, setReloadCount] = useState(0);
  const [loaded, setLoaded] = useState<Loaded<T> | null>(null);
  const key = `${reloadCount}:${url}`;

  useEffect(() => {
    const controller = new AbortController();
    void callApi<T>(url, { signal: controller.signal }).then((result) => {
      if (controller.signal.aborted) return;
      setLoaded((previous) => ({
        key,
        result,
        lastData: result.ok ? result.data : (previous?.lastData ?? null),
      }));
    });
    return () => controller.abort();
  }, [url, key]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  const current = loaded?.key === key ? loaded.result : null;
  return {
    loading: current === null,
    data: loaded?.lastData ?? null,
    error: current && !current.ok ? errorText(current) : null,
    errorStatus: current && !current.ok ? current.status : null,
    reload,
  };
}
