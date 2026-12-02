import { useEffect, useState } from "react";
import { useApi } from "../../../shared/hooks/useApi";

const loading = { status: "loading", data: null };

export function useDashboardResource(endpoint) {
  const { fetchConAuth } = useApi();
  const [resource, setResource] = useState(loading);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetchConAuth(endpoint, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!controller.signal.aborted) setResource({ status: "ready", data });
      } catch {
        if (!controller.signal.aborted) setResource({ status: "error", data: null });
      }
    }

    load();
    return () => controller.abort();
  }, [endpoint, fetchConAuth, attempt]);

  const retry = () => {
    setResource(loading);
    setAttempt((previous) => previous + 1);
  };

  return { ...resource, retry };
}
