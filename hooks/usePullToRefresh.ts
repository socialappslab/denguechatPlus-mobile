import { useState } from "react";

/**
 * Drives a RefreshControl from a user-initiated refresh, so the spinner stays
 * up until `refresh` settles and background refetches don't show it.
 */
export function usePullToRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }

  return { refreshing, onRefresh };
}
