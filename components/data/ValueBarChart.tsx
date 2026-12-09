import { View } from "react-native";
import { BarChart } from "react-native-gifted-charts";

import { fontFamily } from "@/constants/Styles";

export interface ValueBar {
  value: number;
  color: string;
}

// Vertical bars with their value on top, as the Logros and Riesgo cards draw them.
export function ValueBarChart({ bars }: { bars: ValueBar[] }) {
  // NOTE: add 10% padding to max value to leave room for top labels
  const maxValue = Math.max(...bars.map((bar) => bar.value), 1) * 1.1;

  return (
    <View className="mt-4" style={{ overflow: "hidden" }}>
      <BarChart
        data={bars.map((bar) => ({ value: bar.value, frontColor: bar.color }))}
        adjustToWidth
        showValuesAsTopLabel
        maxValue={maxValue}
        height={150}
        rulesColor="#E7E5E4"
        xAxisColor="#1C1917"
        yAxisColor="#1C1917"
        topLabelTextStyle={{
          color: "#1C1917",
          fontFamily,
          fontSize: 10,
          marginBottom: 2,
        }}
        yAxisTextStyle={{ color: "#79716B", fontSize: 11, fontFamily }}
      />
    </View>
  );
}
