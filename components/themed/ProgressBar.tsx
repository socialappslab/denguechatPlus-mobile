import React from "react";
import { View as RNView } from "react-native";
import { View } from "./View";
import { Text } from "./Text";

export interface ProgressBarProps {
  label: string;
  progress: number;
  colorClassName: string;
}

export const ProgressBar = ({
  label,
  progress,
  colorClassName,
}: ProgressBarProps) => {
  return (
    <View className="mb-4">
      <Text className="text-gray-800 font-medium mr-4 mb-2">{label}</Text>
      <RNView style={{ flexDirection: "row", alignItems: "center" }}>
        <RNView style={{ flex: 1, height: 8 }}>
          <View
            className={`absolute top-0 left-0 h-full rounded-full ${colorClassName} opacity-30`}
            style={{ width: `100%` }}
          ></View>
          <View
            className={`absolute top-0 left-0 h-full rounded-full ${colorClassName}`}
            style={{ width: `${progress}%` }}
          ></View>
        </RNView>
        <Text
          className="text-gray-800 font-medium ml-2"
          style={{ minWidth: 48, textAlign: "right" }}
        >
          {progress}%
        </Text>
      </RNView>
    </View>
  );
};
