import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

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
import {
  HouseBlockRisk,
  JsonApiResource,
  RiskColor,
  RiskCounts,
} from "@/types";
import { DateRange, Period } from "@/util/periods";

const RISK_COLORS: { color: RiskColor; fill: string; ink: string }[] = [
  { color: "green", fill: "#04BF00", ink: "#FFFFFF" },
  { color: "yellow", fill: "#FCC914", ink: "#1C1917" },
  { color: "red", fill: "#FC0606", ink: "#FFFFFF" },
];

const TRANSITION_COLORS: Partial<Record<`${RiskColor}-${RiskColor}`, string>> =
  {
    "red-green": "#067507",
    "yellow-green": "#04BF00",
    "red-yellow": "#B38600",
    "green-yellow": "#FCC914",
    "green-red": "#9E0000",
    "yellow-red": "#FC0606",
  };

// Segments narrower than this hide their label so it doesn't overflow.
const MIN_LABELLED_PERCENT = 8;

export const RISK_QUERY_ROOT = ["houseBlocks"];

function useHouseBlockRiskQuery(
  houseBlockId: number | undefined,
  range: DateRange,
) {
  return useQuery({
    enabled: !!houseBlockId,
    queryKey: [...RISK_QUERY_ROOT, houseBlockId, "risk", range],
    queryFn: async () =>
      (
        await axios.get<JsonApiResource<HouseBlockRisk>>(
          `/house_blocks/${houseBlockId}/risk`,
          { params: range },
        )
      ).data.data.attributes,
  });
}

export function RiskView({ period }: { period: Period }) {
  const { t } = useTranslation();
  const brigade = useMyBrigade();
  const houseBlockLabel = useHouseBlockLabel(brigade?.houseBlock?.type);
  const risk = useHouseBlockRiskQuery(brigade?.houseBlock?.id, period.range());

  if (!brigade?.houseBlock) {
    return (
      <Text className="py-10 text-center text-neutral-500">
        {t("data.risk.noHouseBlock")}
      </Text>
    );
  }

  const { houseBlock } = brigade;
  const transitions = (risk.data?.transitions ?? []).map(
    ({ from, to, count }) => ({
      label: `${t(`data.risk.colors.${from}`)} → ${t(`data.risk.colors.${to}`)}`,
      color: TRANSITION_COLORS[`${from}-${to}`] ?? "#79716B",
      value: count,
    }),
  );

  return (
    <View style={{ gap: 16 }}>
      <BrigadeHeading
        caption={t("data.risk.heading")}
        title={[brigade.sectorName, `${houseBlockLabel} ${houseBlock.name}`]
          .filter(Boolean)
          .join(" · ")}
      />

      <Card>
        <CardHeader className="pt-3.5">
          <CardTitle className="text-[13px]">{t("data.risk.change")}</CardTitle>
          <CardDescription className="text-[11px]">
            {t("data.risk.changeDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-3.5">
          <View className="mt-1.5" style={{ gap: 14 }}>
            <DistributionRow
              label={t("data.risk.start")}
              counts={risk.data?.start}
            />
            <DistributionRow
              label={t("data.risk.end")}
              counts={risk.data?.end}
            />
          </View>
          <Legend
            items={RISK_COLORS.map(({ color, fill }) => ({
              color: fill,
              label: t(`data.risk.houses.${color}`),
            }))}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pt-3.5">
          <CardTitle className="text-[13px]">
            {t("data.risk.transitions")}
          </CardTitle>
          <CardDescription className="text-[11px]">
            {t("data.risk.transitionsDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-3.5">
          <ValueBarChart bars={transitions} />
          <Legend items={transitions} twoColumns />
        </CardContent>
      </Card>
    </View>
  );
}

function DistributionRow({
  label,
  counts,
}: {
  label: string;
  counts?: RiskCounts;
}) {
  const total = counts ? counts.green + counts.yellow + counts.red : 0;

  return (
    <View style={{ gap: 6 }}>
      <Text className="text-xs font-semibold">{label}</Text>
      <View className="h-[26px] flex-row overflow-hidden rounded-md bg-neutral-100">
        {counts &&
          total > 0 &&
          RISK_COLORS.map(({ color, fill, ink }) => {
            const percent = Math.round((counts[color] / total) * 100);
            return (
              <View
                key={color}
                className="items-center justify-center"
                style={{
                  flexGrow: counts[color],
                  flexBasis: 0,
                  backgroundColor: fill,
                }}
              >
                {percent >= MIN_LABELLED_PERCENT && (
                  <Text
                    className="text-[11px] font-semibold"
                    style={{ color: ink }}
                  >
                    {percent}%
                  </Text>
                )}
              </View>
            );
          })}
      </View>
    </View>
  );
}
