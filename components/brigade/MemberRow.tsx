import { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { MedalLevel, RewardMedal } from "@/components/rewards/RewardMedal";
import { UserAvatar } from "@/components/segments/UserAvatar";
import { Text } from "@/components/themed";
import { MemberRewardTrack, RewardMetric, TeamResponse } from "@/types";

export type TeamMember = TeamResponse["data"]["attributes"]["members"][number];

const TRACKS: { metric: RewardMetric; labelKey: string }[] = [
  { metric: "worked_houses", labelKey: "brigade.members.skins" },
  { metric: "positive_containers", labelKey: "brigade.members.stars" },
];

const MAX_MEDALS = 3;
const MEDAL_SIZE = 30;
const MEDAL_RING = 2;
const STACK_STEP = 22;

const BLANK_LEVEL: MedalLevel = {
  ringGradient: [],
  colorSecondary: null,
  colorBackground: null,
  imageUrl: null,
};

interface MemberRowProps {
  member: TeamMember;
  highlighted: boolean;
  // The first level of each track, drawn locked when the member has none.
  lockedLevels: Partial<Record<RewardMetric, MedalLevel>>;
}

export function MemberRow({
  member,
  highlighted,
  lockedLevels,
}: MemberRowProps) {
  const { t } = useTranslation();

  return (
    <View
      className="flex-row items-center border-t border-neutral-200 px-4 py-3"
      style={{ gap: 12, backgroundColor: highlighted ? "#EEFFED" : "#FFFFFF" }}
    >
      <UserAvatar uri={member.avatarUrl} name={member.fullName} size={36} />
      <View className="flex-1" style={{ gap: 8 }}>
        <View>
          <Text numberOfLines={1} className="text-[13px]">
            {member.fullName}
          </Text>
          <Text className="text-[11px] text-neutral-500">
            {t("brigade.members.workedHouses", { count: member.workedHouses })}
            {" · "}
            {t("brigade.members.positives", {
              count: member.positiveContainers,
            })}
          </Text>
        </View>
        <View
          className="flex-row flex-wrap items-center"
          style={{ columnGap: 16, rowGap: 8 }}
        >
          {TRACKS.map(({ metric, labelKey }) => {
            const track = member.rewards.find((item) => item.metric === metric);
            return (
              <View
                key={metric}
                className="flex-row items-center"
                style={{ gap: 6 }}
              >
                <MedalStack
                  track={track}
                  lockedLevel={lockedLevels[metric] ?? BLANK_LEVEL}
                />
                <Text className="text-[10.5px] text-neutral-600">
                  {t(labelKey, { count: track?.earnedCount ?? 0 })}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

interface MedalStackProps {
  track?: MemberRewardTrack;
  lockedLevel: MedalLevel;
}

function MedalStack({ track, lockedLevel }: MedalStackProps) {
  const earned = track?.earned ?? [];
  const shown = earned.slice(-MAX_MEDALS);
  const overflow = Math.max((track?.earnedCount ?? 0) - shown.length, 0);

  if (shown.length === 0) {
    return (
      <StackSlot index={0}>
        <RewardMedal level={lockedLevel} size={MEDAL_SIZE} locked />
      </StackSlot>
    );
  }

  return (
    <View className="flex-row">
      {shown.map((level, index) => (
        <StackSlot key={level.id} index={index}>
          <RewardMedal level={level} size={MEDAL_SIZE} />
        </StackSlot>
      ))}
      {overflow > 0 && (
        <StackSlot index={shown.length}>
          <View
            className="items-center justify-center rounded-full bg-neutral-100"
            style={{ width: MEDAL_SIZE, height: MEDAL_SIZE }}
          >
            <Text className="text-[11px] font-semibold text-neutral-600">
              +{overflow}
            </Text>
          </View>
        </StackSlot>
      )}
    </View>
  );
}

function StackSlot({
  index,
  children,
}: {
  index: number;
  children: ReactNode;
}) {
  const size = MEDAL_SIZE + MEDAL_RING * 2;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: MEDAL_RING,
        borderColor: "#FFFFFF",
        marginLeft: index === 0 ? 0 : STACK_STEP - size,
        zIndex: index,
      }}
    >
      {children}
    </View>
  );
}
