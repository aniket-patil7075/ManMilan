import { useCallback, useState } from 'react';

/**
 * Standard pull-to-refresh hook for scrollable screens and lists.
 */
export const useRefreshControl = (onRefresh: () => Promise<unknown>) => {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  return {
    refreshing,
    onRefresh: handleRefresh,
  };
};
