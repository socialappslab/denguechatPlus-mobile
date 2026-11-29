import * as Sentry from "@sentry/react-native";
import {
  InfiniteData,
  QueryClient,
  QueryKey,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { AxiosResponse } from "axios";
import { deserialize } from "jsonapi-fractal";

interface Page<T> {
  items: T[];
  page: number;
  hasMore: boolean;
}

/**
 * Infinite list over a JSON:API endpoint paginated with `page[number]`.
 * Pages can overlap when rows are added between requests, so items are
 * deduplicated by id.
 */
export function usePaginatedList<T extends { id: number | string }>(
  queryKey: QueryKey,
  fetchPage: (page: number) => Promise<AxiosResponse>,
) {
  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: 1,
    queryFn: async ({ pageParam }): Promise<Page<T>> => {
      const { data } = await fetchPage(pageParam).catch((error) => {
        Sentry.captureException(error);
        throw error;
      });
      const items = deserialize<T>(data);
      return {
        items: Array.isArray(items) ? items : [],
        page: pageParam,
        hasMore: data.links?.self !== data.links?.last,
      };
    },
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });

  const byId = new Map<T["id"], T>();
  for (const page of query.data?.pages ?? []) {
    for (const item of page.items) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
  }

  return { ...query, items: [...byId.values()] };
}

/** Patches one item in every cached list under `queryKey`. */
export function updatePaginatedItem<T extends { id: number | string }>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  id: T["id"],
  update: (item: T) => T,
) {
  queryClient.setQueriesData<InfiniteData<Page<T>>>({ queryKey }, (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.map((item) =>
              item.id === id ? update(item) : item,
            ),
          })),
        }
      : data,
  );
}
