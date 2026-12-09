import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons/static";
import { useQueryClient } from "@tanstack/react-query";
import { ComponentProps, ComponentType, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, RefreshControl, View } from "react-native";

import {
  LogrosView,
  WEDGE_STATS_QUERY_ROOT,
} from "@/components/data/LogrosView";
import { RANKING_QUERY_ROOT, RankingView } from "@/components/data/RankingView";
import { RISK_QUERY_ROOT, RiskView } from "@/components/data/RiskView";
import { ScrollView, Text } from "@/components/themed";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { DATA_PERIODS, DEFAULT_DATA_PERIOD, Period } from "@/util/periods";

interface DataView {
  key: string;
  labelKey: string;
  icon: ComponentProps<typeof MaterialDesignIcons>["name"];
  queryRoot: string[];
  Component: ComponentType<{ period: Period }>;
  usesPeriod: boolean;
}

const VIEWS: DataView[] = [
  {
    key: "logros",
    labelKey: "data.views.logros",
    icon: "trophy",
    queryRoot: WEDGE_STATS_QUERY_ROOT,
    Component: LogrosView,
    usesPeriod: true,
  },
  {
    key: "risk",
    labelKey: "data.views.risk",
    icon: "chart-line",
    queryRoot: RISK_QUERY_ROOT,
    Component: RiskView,
    usesPeriod: true,
  },
  {
    key: "ranking",
    labelKey: "data.views.ranking",
    icon: "podium",
    queryRoot: RANKING_QUERY_ROOT,
    Component: RankingView,
    usesPeriod: false,
  },
];

export default function Data() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [view, setView] = useState(VIEWS[0]);
  const [period, setPeriod] = useState(DEFAULT_DATA_PERIOD);

  const pullToRefresh = usePullToRefresh(() =>
    queryClient.refetchQueries({ queryKey: view.queryRoot, type: "active" }),
  );

  return (
    <ScrollView refreshControl={<RefreshControl {...pullToRefresh} />}>
      <View className="px-5 pt-1 pb-6" style={{ gap: 16 }}>
        <View className="flex-row rounded-xl border border-neutral-200 bg-neutral-100 p-1">
          {VIEWS.map((option) => {
            const active = option.key === view.key;
            return (
              <Pressable
                key={option.key}
                onPress={() => setView(option)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                className="flex-1 flex-row items-center justify-center rounded-[9px] py-2"
                style={{
                  gap: 6,
                  backgroundColor: active ? "#067507" : undefined,
                }}
              >
                <MaterialDesignIcons
                  name={option.icon}
                  size={17}
                  color={active ? "#FFFFFF" : "#1C1917"}
                />
                <Text
                  className="text-[13px] font-semibold"
                  style={{ color: active ? "#FFFFFF" : "#1C1917" }}
                >
                  {t(option.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {view.usesPeriod && (
          <View className="flex-row rounded-full bg-neutral-200 p-[3px]">
            {DATA_PERIODS.map((option) => (
              <Pressable
                key={option.key}
                onPress={() => setPeriod(option)}
                accessibilityRole="button"
                accessibilityState={{ selected: option.key === period.key }}
                className="flex-1 items-center rounded-full py-[7px]"
                style={{
                  backgroundColor:
                    option.key === period.key ? "#FFFFFF" : undefined,
                }}
              >
                <Text className="text-[13px]">{option.label(t)}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <view.Component period={period} />
      </View>
    </ScrollView>
  );
}
