import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { PieChart } from "react-native-gifted-charts";

import { BrigadeHeading } from "@/components/brigade/BrigadeHeading";
import { Legend } from "@/components/data/Legend";
import { ValueBarChart } from "@/components/data/ValueBarChart";
import { Text } from "@/components/themed";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { axios } from "@/config/axios";
import { useHouseBlockLabel } from "@/hooks/useHouseBlockLabel";
import { useMyBrigade } from "@/hooks/useMyBrigade";
import { JsonApiResource } from "@/types";
import { DateRange, Period } from "@/util/periods";

const ACCESS_COLORS = [
  "#22A652",
  "#EDC140",
  "#E84C4C",
  "#737373",
  "#2B73E6",
  "#B45FD6",
];

const CONTAINER_COLORS = [
  "#B45FD6",
  "#4CC3EF",
  "#EF8A3C",
  "#1F8A4C",
  "#2B73E6",
  "#EDC140",
  "#4F4F4F",
  "#BDBDBD",
  "#E84C4C",
  "#8D6E63",
  "#00897B",
  "#F48FB1",
];

interface LocalizedItem {
  name_es: string;
  name_en: string;
  name_pt: string;
}

interface WedgeStats {
  housesWorked: number;
  positiveContainers: number;
  coveragePercentage: number;
  housesWithAedesPercentage: number;
  housesWithAedesCount: number;
  houseAccessStatusChart: (LocalizedItem & {
    option_id: number;
    value: number;
  })[];
  containerTypesInspectedChart: (LocalizedItem & {
    breeding_site_type_id: number;
    value: number;
  })[];
}

export const WEDGE_STATS_QUERY_ROOT = ["wedges"];

function useWedgeStatsQuery(wedgeId: number | undefined, range: DateRange) {
  return useQuery({
    enabled: !!wedgeId,
    queryKey: [...WEDGE_STATS_QUERY_ROOT, wedgeId, "stats", range],
    queryFn: async () =>
      (
        await axios.get<JsonApiResource<WedgeStats>>(
          `/wedges/${wedgeId}/stats`,
          { params: range },
        )
      ).data.data.attributes,
  });
}

interface SelectedSlice {
  label: string;
  value: number;
  percentage: number;
}

export function LogrosView({ period }: { period: Period }) {
  const { t, i18n } = useTranslation();
  const brigade = useMyBrigade();
  const houseBlockLabel = useHouseBlockLabel(brigade?.houseBlock?.type);
  const stats = useWedgeStatsQuery(brigade?.wedgeId, period.range());
  const [selectedSlice, setSelectedSlice] = useState<SelectedSlice | null>(
    null,
  );

  function localizedName(item: LocalizedItem): string {
    const names: Record<string, string> = {
      es: item.name_es,
      en: item.name_en,
      pt: item.name_pt,
    };
    return names[i18n.language] ?? item.name_es;
  }

  const accessItems = stats.data?.houseAccessStatusChart ?? [];
  const accessTotal = accessItems.reduce((sum, item) => sum + item.value, 0);
  const accessSlices = accessItems.map((item, index) => {
    const label = localizedName(item);
    const percentage =
      accessTotal > 0 ? Math.round((item.value / accessTotal) * 100) : 0;
    return {
      label,
      color: ACCESS_COLORS[index % ACCESS_COLORS.length],
      value: item.value,
      onPress: () => setSelectedSlice({ label, value: item.value, percentage }),
      focused: selectedSlice?.label === label,
    };
  });

  const containerItems = stats.data?.containerTypesInspectedChart ?? [];
  // The API orders items by count, so color by name to keep each container
  // type the same color across periods.
  const containerNames = containerItems.map((item) => item.name_es).sort();
  const containerBars = containerItems.map((item) => ({
    label: localizedName(item),
    color:
      CONTAINER_COLORS[
        containerNames.indexOf(item.name_es) % CONTAINER_COLORS.length
      ],
    value: item.value,
  }));

  const kpis = [
    {
      titleKey: "data.kpi.housesWorked",
      descKey: "data.kpi.housesWorkedDesc",
      value: stats.data?.housesWorked,
    },
    {
      titleKey: "data.kpi.positiveContainers",
      descKey: "data.kpi.positiveContainersDesc",
      value: stats.data?.positiveContainers,
    },
    {
      titleKey: "data.kpi.coverage",
      descKey: "data.kpi.coverageDesc",
      value: stats.data && `${stats.data.coveragePercentage} %`,
    },
    {
      titleKey: "data.kpi.housesWithAedes",
      descKey: "data.kpi.housesWithAedesDesc",
      value:
        stats.data &&
        `${stats.data.housesWithAedesPercentage} % (${stats.data.housesWithAedesCount})`,
    },
  ];

  if (!brigade) return null;

  return (
    <View style={{ gap: 16 }}>
      <BrigadeHeading
        caption={t("brigade.heading")}
        title={brigade.teamName}
        titleSuffix={brigade.wedgeName}
        subtitle={[
          brigade.sectorName,
          brigade.houseBlock && `${houseBlockLabel} ${brigade.houseBlock.name}`,
        ]
          .filter(Boolean)
          .join(" · ")}
      />

      <View style={{ gap: 8 }}>
        <Text className="text-xs text-neutral-500">
          {t("data.wedgeScope", { wedge: brigade.wedgeName })}
        </Text>
        <View className="flex-row flex-wrap" style={{ gap: 14 }}>
          {kpis.map((kpi) => (
            <Card key={kpi.titleKey} style={{ flexBasis: "46%", flexGrow: 1 }}>
              <CardHeader className="pt-3">
                <CardTitle className="text-[13px]">{t(kpi.titleKey)}</CardTitle>
                <CardDescription className="text-[11px]">
                  {t(kpi.descKey)}
                </CardDescription>
              </CardHeader>
              <CardContent className="mt-auto pb-3">
                <Text className="text-2xl font-semibold">
                  {kpi.value ?? "-"}
                </Text>
              </CardContent>
            </Card>
          ))}
        </View>
      </View>

      <Card>
        <CardHeader className="pt-3.5">
          <CardTitle className="text-[13px]">
            {t("data.charts.houseAccessStatus")}
          </CardTitle>
          <CardDescription className="text-[11px]">
            {t("data.charts.houseAccessStatusDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-3.5">
          {accessTotal === 0 ? (
            <Text className="py-8 text-center text-sm text-neutral-500">
              {t("data.charts.noData")}
            </Text>
          ) : (
            <View className="items-center py-5">
              <PieChart
                data={accessSlices}
                donut
                focusOnPress
                radius={100}
                innerRadius={60}
                centerLabelComponent={() =>
                  selectedSlice ? (
                    <View className="items-center justify-center">
                      <Text className="text-2xl font-bold">
                        {selectedSlice.percentage}%
                      </Text>
                      <Text className="text-sm text-neutral-500">
                        ({selectedSlice.value})
                      </Text>
                    </View>
                  ) : (
                    <Text className="text-sm text-neutral-400">
                      {t("data.charts.tapSlice")}
                    </Text>
                  )
                }
              />
            </View>
          )}
          <Legend items={accessSlices} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pt-3.5">
          <CardTitle className="text-[13px]">
            {t("data.charts.containerTypesInspected")}
          </CardTitle>
          <CardDescription className="text-[11px]">
            {t("data.charts.containerTypesInspectedDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-3.5">
          <ValueBarChart bars={containerBars} />
          <Legend items={containerBars} />
        </CardContent>
      </Card>
    </View>
  );
}
