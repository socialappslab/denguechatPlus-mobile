import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons/static";
import { ComponentProps } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/themed";

const ACTIVE_BACKGROUND = "#067507";
const ACTIVE_FOREGROUND = "#FFFFFF";
const FOREGROUND = "#1C1917";

export interface SegmentedControlOption<Key extends string> {
  key: Key;
  label: string;
  icon?: ComponentProps<typeof MaterialDesignIcons>["name"];
}

interface SegmentedControlProps<Key extends string> {
  options: SegmentedControlOption<Key>[];
  selected: Key;
  onSelect: (key: Key) => void;
}

export function SegmentedControl<Key extends string>({
  options,
  selected,
  onSelect,
}: SegmentedControlProps<Key>) {
  return (
    <View
      accessibilityRole="tablist"
      className="flex-row rounded-xl border border-neutral-200 bg-neutral-100 p-1"
    >
      {options.map((option) => {
        const active = option.key === selected;
        const color = active ? ACTIVE_FOREGROUND : FOREGROUND;
        return (
          <Pressable
            key={option.key}
            onPress={() => onSelect(option.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            className="flex-1 flex-row items-center justify-center rounded-[9px] py-2"
            style={{
              gap: 6,
              backgroundColor: active ? ACTIVE_BACKGROUND : undefined,
            }}
          >
            {option.icon && (
              <MaterialDesignIcons name={option.icon} size={17} color={color} />
            )}
            <Text className="text-[13px] font-semibold" style={{ color }}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
