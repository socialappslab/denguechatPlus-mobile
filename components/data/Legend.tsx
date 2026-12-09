import { View } from "react-native";

import { Text } from "@/components/themed";

export interface LegendItem {
  color: string;
  label: string;
}

interface LegendProps {
  items: LegendItem[];
  twoColumns?: boolean;
}

export function Legend({ items, twoColumns = false }: LegendProps) {
  return (
    <View
      className="mt-3.5 flex-row flex-wrap"
      style={{ columnGap: 14, rowGap: 8 }}
    >
      {items.map((item) => (
        <View
          key={item.label}
          className="flex-row items-center"
          style={[{ gap: 6 }, twoColumns && { width: "46%" }]}
        >
          <View
            className="h-[11px] w-[11px] rounded-sm"
            style={{ backgroundColor: item.color }}
          />
          <Text className="shrink text-[11px]">{item.label}</Text>
        </View>
      ))}
    </View>
  );
}
