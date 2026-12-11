import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons/static";
import { useQueryClient } from "@tanstack/react-query";
import { ComponentProps, ComponentType, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, View } from "react-native";
import invariant from "tiny-invariant";

import {
  LogrosView,
  WEDGE_STATS_QUERY_ROOT,
} from "@/components/data/LogrosView";
import { RANKING_QUERY_ROOT, RankingView } from "@/components/data/RankingView";
import { RISK_QUERY_ROOT, RiskView } from "@/components/data/RiskView";
import { ScrollView } from "@/components/themed";
import { SegmentedControl } from "@/components/ui/segmented-control";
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

function findByKey<T extends { key: string }>(items: T[], key: string): T {
  const item = items.find((candidate) => candidate.key === key);
  invariant(item, `Unknown option ${key}`);
  return item;
}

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
        <SegmentedControl
          options={VIEWS.map((option) => ({
            key: option.key,
            label: t(option.labelKey),
            icon: option.icon,
          }))}
          selected={view.key}
          onSelect={(key) => setView(findByKey(VIEWS, key))}
        />

        {view.usesPeriod && (
          <SegmentedControl
            options={DATA_PERIODS.map((option) => ({
              key: option.key,
              label: option.label(t),
            }))}
            selected={period.key}
            onSelect={(key) => setPeriod(findByKey(DATA_PERIODS, key))}
          />
        )}

        <view.Component period={period} />
      </View>
    </ScrollView>
  );
}
