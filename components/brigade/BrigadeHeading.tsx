import { Text, View } from "@/components/themed";

interface BrigadeHeadingProps {
  caption: string;
  title: string;
  titleSuffix?: string;
  subtitle?: string;
}

export function BrigadeHeading({
  caption,
  title,
  titleSuffix,
  subtitle,
}: BrigadeHeadingProps) {
  return (
    <View style={{ gap: 4 }}>
      <Text className="text-xs text-neutral-600">{caption}</Text>
      <Text className="text-[22px] font-bold">
        {title}
        {!!titleSuffix && (
          <Text className="text-[22px] font-medium text-neutral-600">
            {` (${titleSuffix})`}
          </Text>
        )}
      </Text>
      {!!subtitle && <Text className="text-[13px]">{subtitle}</Text>}
    </View>
  );
}
