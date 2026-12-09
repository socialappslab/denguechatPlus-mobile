import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons/static";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ComponentProps, useState } from "react";
import { useTranslation } from "react-i18next";
import { View as RNView } from "react-native";
import { RefreshControl } from "react-native-gesture-handler";

import { BrigadeHeading } from "@/components/brigade/BrigadeHeading";
import { MemberRow } from "@/components/brigade/MemberRow";
import { PeriodSelect } from "@/components/brigade/PeriodSelect";
import { MedalLevel } from "@/components/rewards/RewardMedal";
import { CheckTeam } from "@/components/segments/CheckTeam";
import {
  Loading,
  ProgressBar,
  ScrollView,
  Text,
  View,
} from "@/components/themed";
import { axios } from "@/config/axios";
import { MyBrigade, useMyBrigade } from "@/hooks/useMyBrigade";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";
import { useStore } from "@/hooks/useStore";
import {
  AccumulatedPoints,
  JsonApiResource,
  ReportData,
  RewardMetric,
  TeamResponse,
  TeamStats,
} from "@/types";
import { calculatePercentage } from "@/util";
import {
  BRIGADE_PERIODS,
  DateRange,
  DEFAULT_BRIGADE_PERIOD,
} from "@/util/periods";

type IconName = ComponentProps<typeof MaterialDesignIcons>["name"];

const KPIS: {
  field: Exclude<keyof TeamStats, "wedgeTotalHouses">;
  labelKey: string;
  icon: IconName;
  color: string;
}[] = [
  {
    field: "housesWorked",
    labelKey: "brigade.kpi.housesWorked",
    icon: "home-outline",
    color: "#067507",
  },
  {
    field: "housesVisited",
    labelKey: "brigade.kpi.housesVisited",
    icon: "clipboard-check-outline",
    color: "#2F7CC4",
  },
  {
    field: "containersRegistered",
    labelKey: "brigade.kpi.containersRegistered",
    icon: "archive-outline",
    color: "#79716B",
  },
  {
    field: "positiveContainers",
    labelKey: "brigade.kpi.positiveContainers",
    icon: "bug-outline",
    color: "#D45A12",
  },
];

function useHouseStatusQuery(brigade: MyBrigade) {
  const params = {
    sort: "name",
    order: "asc",
    filter: {
      team_id: brigade.teamId,
      wedge_id: brigade.wedgeId,
      sector_id: brigade.sectorId,
    },
  };

  return useQuery({
    enabled: !!brigade.wedgeId && !!brigade.sectorId,
    queryKey: ["houseStatus", params],
    queryFn: async () =>
      (await axios.get<ReportData>(`/reports/house_status`, { params })).data,
  });
}

function useBrigadePointsQuery(teamId: number, range: DateRange) {
  const params = {
    filter: { team_id: teamId, from_date: range.from, to_date: range.to },
  };

  return useQuery({
    queryKey: ["brigadePoints", teamId, range],
    queryFn: async () =>
      (
        await axios.get<AccumulatedPoints>(`/points/accumulated_points`, {
          params,
        })
      ).data,
  });
}

function useTeamQuery(teamId: number, language: string) {
  return useQuery({
    queryKey: ["teams", teamId, language],
    queryFn: async () =>
      (
        await axios.get<TeamResponse>(`/teams/${teamId}`, {
          params: { language },
        })
      ).data.data.attributes,
  });
}

function useTeamStatsQuery(teamId: number, range: DateRange) {
  return useQuery({
    queryKey: ["teams", teamId, "stats", range],
    queryFn: async () =>
      (
        await axios.get<JsonApiResource<TeamStats>>(`/teams/${teamId}/stats`, {
          params: range,
        })
      ).data.data.attributes,
  });
}

export default function Brigade() {
  const queryClient = useQueryClient();
  const fetchUserProfile = useStore((state) => state.fetchUserProfile);
  const brigade = useMyBrigade();

  const pullToRefresh = usePullToRefresh(async () => {
    // The brigade can change from the web, and offline we keep the cached one.
    await fetchUserProfile().catch(() => {});
    if (!brigade) return;
    await Promise.all(
      [
        ["teams", brigade.teamId],
        ["brigadePoints", brigade.teamId],
        ["houseStatus"],
      ].map((queryKey) =>
        queryClient.refetchQueries({ queryKey, type: "active" }),
      ),
    );
  });

  return (
    <ScrollView refreshControl={<RefreshControl {...pullToRefresh} />}>
      <CheckTeam view="profile">
        {brigade && <BrigadeOverview brigade={brigade} />}
      </CheckTeam>
    </ScrollView>
  );
}

function BrigadeOverview({ brigade }: { brigade: MyBrigade }) {
  const { t, i18n } = useTranslation();
  const userProfile = useStore((state) => state.userProfile);
  const [period, setPeriod] = useState(DEFAULT_BRIGADE_PERIOD);
  const range = period.range();

  const team = useTeamQuery(brigade.teamId, i18n.language);
  const stats = useTeamStatsQuery(brigade.teamId, range);
  const points = useBrigadePointsQuery(brigade.teamId, range);
  const houseStatus = useHouseStatusQuery(brigade);
  useRefreshOnFocus(team.refetch);
  useRefreshOnFocus(stats.refetch);
  useRefreshOnFocus(points.refetch);
  useRefreshOnFocus(houseStatus.refetch);

  const houseColors = (() => {
    if (!houseStatus.data) return { green: 0, yellow: 0, red: 0 };

    const { redQuantity, orangeQuantity, greenQuantity } = houseStatus.data;
    const total = redQuantity + orangeQuantity + greenQuantity;

    return {
      green: Math.floor(calculatePercentage(greenQuantity, total)),
      yellow: Math.floor(calculatePercentage(orangeQuantity, total)),
      red: Math.floor(calculatePercentage(redQuantity, total)),
    };
  })();

  const lockedLevels: Partial<Record<RewardMetric, MedalLevel>> = {};
  for (const track of userProfile?.rewards ?? []) {
    const [first] = [...track.levels].sort((a, b) => a.threshold - b.threshold);
    if (first) lockedLevels[track.metric] = first;
  }

  const members = [...(team.data?.members ?? [])].sort(
    (a, b) => b.workedHouses - a.workedHouses,
  );

  if (team.isLoading) {
    return (
      <View className="flex flex-1 items-center justify-center">
        <Loading />
      </View>
    );
  }

  return (
    <View className="px-5 pt-2 pb-6" style={{ gap: 16 }}>
      <BrigadeHeading
        caption={t("brigade.heading")}
        title={brigade.teamName}
        titleSuffix={brigade.wedgeName}
        subtitle={brigade.sectorName}
      />

      <View
        className="flex-row items-center rounded-xl border border-neutral-200 p-4"
        style={{ gap: 14 }}
      >
        <RNView className="h-11 w-11 items-center justify-center rounded-xl bg-verde-100">
          <MaterialDesignIcons name="home-city" size={24} color="#067507" />
        </RNView>
        <RNView className="flex-1">
          <Text className="text-[13px] text-neutral-600">
            {t("brigade.totalHouses", { wedge: brigade.wedgeName })}
          </Text>
          <Text className="mt-0.5 text-[27px] font-semibold">
            {stats.data?.wedgeTotalHouses ?? 0}
          </Text>
        </RNView>
      </View>

      <PeriodSelect
        periods={BRIGADE_PERIODS}
        value={period}
        onChange={setPeriod}
      />

      <RNView className="flex-row flex-wrap" style={{ gap: 12 }}>
        {KPIS.map((kpi) => (
          <View
            key={kpi.field}
            className="justify-between rounded-xl border border-neutral-200 p-3.5"
            style={{ flexBasis: "47%", flexGrow: 1, gap: 10 }}
          >
            <RNView className="flex-row items-center" style={{ gap: 6 }}>
              <MaterialDesignIcons
                name={kpi.icon}
                size={18}
                color={kpi.color}
              />
              <Text className="flex-1 text-xs text-neutral-600">
                {t(kpi.labelKey)}
              </Text>
            </RNView>
            <Text className="text-[26px] font-semibold">
              {stats.data?.[kpi.field] ?? 0}
            </Text>
          </View>
        ))}
      </RNView>

      <View className="rounded-xl border border-neutral-200 p-4">
        <Text className="text-[13px] text-neutral-600">
          {t("brigade.points", { team: brigade.teamName })}
        </Text>
        <Text className="mt-1.5 text-[27px] font-semibold">
          {(points.data?.data?.attributes.totalPoints ?? 0).toLocaleString(
            i18n.language,
          )}
        </Text>
      </View>

      <View className="rounded-xl border border-neutral-200 p-4">
        <RNView className="mb-3.5 flex-row items-center justify-between">
          <Text className="text-[15px] font-bold">
            {t("brigade.houseStatus.title")}
          </Text>
          <Text className="text-xs text-neutral-600">{brigade.wedgeName}</Text>
        </RNView>
        <ProgressBar
          label={t("brigade.houseStatus.green")}
          progress={houseColors.green}
          colorClassName="bg-verde-600"
        />
        <ProgressBar
          label={t("brigade.houseStatus.yellow")}
          progress={houseColors.yellow}
          colorClassName="bg-yellow-400"
        />
        <ProgressBar
          label={t("brigade.houseStatus.red")}
          progress={houseColors.red}
          colorClassName="bg-red-600"
        />
      </View>

      <View className="overflow-hidden rounded-xl border border-neutral-200">
        <RNView className="flex-row items-center justify-between bg-neutral-100 px-4 py-3.5">
          <Text className="text-[13px] font-semibold">
            {t("brigade.members.title")}
          </Text>
          <Text className="text-[11px] text-neutral-500">
            {t("brigade.members.rewardsHeader")}
          </Text>
        </RNView>
        {members.map((member) => (
          <MemberRow
            key={member.id}
            member={member}
            highlighted={member.userAccountId === userProfile?.id}
            lockedLevels={lockedLevels}
          />
        ))}
      </View>
    </View>
  );
}
