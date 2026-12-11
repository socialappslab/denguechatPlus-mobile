import { useQuery } from "@tanstack/react-query";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Text } from "@/components/themed";
import { Card, CardContent } from "@/components/ui/card";
import { axios } from "@/config/axios";
import { TarikiRankingRow } from "@/types";

const RANKING_LIMIT = 10;

const PODIUM = [
  { face: "#FFE27A", ring: "#C08405", ink: "#7A5300" },
  { face: "#E3E8EE", ring: "#7D8793", ink: "#3F4954" },
  { face: "#F6D3B5", ring: "#A0612F", ink: "#5E3415" },
];
const OFF_PODIUM = { face: "#F5F5F4", ring: "#D7D3D0", ink: "#57534E" };

export const RANKING_QUERY_ROOT = ["tarikiRanking"];

function useTarikiRankingQuery() {
  return useQuery({
    queryKey: RANKING_QUERY_ROOT,
    queryFn: async () =>
      (
        await axios.get<TarikiRankingRow[]>(`/reports/tariki_ranking`, {
          params: { limit: RANKING_LIMIT },
        })
      ).data,
  });
}

export function RankingView() {
  const { t } = useTranslation();
  const ranking = useTarikiRankingQuery();
  const rows = ranking.data ?? [];
  // An all-zero ranking would just list brigades alphabetically under a podium.
  const hasTarikiHouses = rows.some((row) => row.tarikiHouses > 0);

  return (
    <Card>
      <CardContent className="py-3.5" style={{ gap: 14 }}>
        <View
          className="flex-row items-start justify-between"
          style={{ gap: 10 }}
        >
          <View className="flex-1">
            <Text className="text-[15px] font-bold">
              {t("data.ranking.title")}
            </Text>
            <Text className="mt-1 text-[11px] leading-[15px] text-neutral-600">
              <Text className="text-[11px] font-bold text-neutral-600">
                {t("data.ranking.definitionTerm")}
              </Text>{" "}
              {t("data.ranking.definition")}
            </Text>
          </View>
          <View className="rounded-full bg-verde-100 px-2.5 py-1">
            <Text className="text-[11px] font-semibold text-verde-800">
              {t("data.ranking.today")}
            </Text>
          </View>
        </View>

        {ranking.isSuccess && !hasTarikiHouses && (
          <Text className="py-6 text-center text-neutral-500">
            {t("data.ranking.empty")}
          </Text>
        )}

        {hasTarikiHouses &&
          rows.map((row, index) => (
            <Fragment key={row.teamId}>
              {/* The API appends the user's brigade after the top when it falls outside it. */}
              {index === RANKING_LIMIT && (
                <View className="items-center">
                  <Text className="text-neutral-400">···</Text>
                </View>
              )}
              <RankingRow row={row} />
            </Fragment>
          ))}
      </CardContent>
    </Card>
  );
}

function RankingRow({ row }: { row: TarikiRankingRow }) {
  const { t } = useTranslation();
  const badge = PODIUM[row.position - 1] ?? OFF_PODIUM;
  const progress =
    row.totalHouses > 0 ? (row.tarikiHouses / row.totalHouses) * 100 : 0;

  return (
    <View
      className="flex-row items-center rounded-[10px] border p-3"
      style={{
        gap: 12,
        backgroundColor: row.mine ? "#EEFFED" : "#FFFFFF",
        borderColor: row.mine ? "#B0FFAF" : "#E7E5E4",
      }}
    >
      <View
        className="h-10 w-10 items-center justify-center rounded-full"
        style={{
          backgroundColor: badge.face,
          borderWidth: 3,
          borderColor: badge.ring,
        }}
      >
        <Text className="text-base font-extrabold" style={{ color: badge.ink }}>
          {row.position}
        </Text>
      </View>

      <View className="flex-1" style={{ gap: 6 }}>
        <View
          className="flex-row flex-wrap items-center"
          style={{ columnGap: 6, rowGap: 4 }}
        >
          <Text className="text-sm font-bold">{row.name}</Text>
          {row.mine && (
            <View className="rounded-full bg-verde-800 px-2 py-0.5">
              <Text className="text-[10px] font-semibold text-white">
                {t("data.ranking.mine")}
              </Text>
            </View>
          )}
        </View>
        <View
          className="flex-row flex-wrap items-center"
          style={{ columnGap: 8, rowGap: 4 }}
        >
          <Text className="text-[11px] text-neutral-600">
            {[row.sectorName, row.wedgeName].filter(Boolean).join(" · ")}
          </Text>
          {row.houseBlockNames.length > 0 && (
            <View className="shrink rounded bg-neutral-100 px-1.5">
              <Text className="text-[10.5px]" numberOfLines={1}>
                {row.houseBlockNames
                  .map((name) => name.replace(/\s+/g, " ").trim())
                  .join(", ")}
              </Text>
            </View>
          )}
        </View>
        <View className="h-2 overflow-hidden rounded-full bg-verde-100">
          <View
            className="h-full rounded-full bg-verde-600"
            style={{ width: `${progress}%` }}
          />
        </View>
      </View>

      <View className="items-end">
        <Text className="text-xl font-bold text-verde-800">
          {row.tarikiHouses}
        </Text>
        <Text className="text-[10px] text-neutral-500">
          {t("data.ranking.tarikiHouses")}
        </Text>
      </View>
    </View>
  );
}
