import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { BarChart } from "react-native-gifted-charts";

import { Text } from "@/components/themed";
import { fontFamily } from "@/constants/Styles";

interface ValueBar {
  value: number;
  color: string;
}

const Y_AXIS_LABEL_WIDTH = 32;
const MAX_SECTIONS = 5;

// Integer steps with ~10% headroom above the tallest bar for its top label.
function axisScale(top: number) {
  const stepValue = Math.max(1, Math.ceil((top * 1.1) / MAX_SECTIONS));
  const noOfSections = Math.max(1, Math.ceil((top * 1.1) / stepValue));
  return { stepValue, noOfSections, maxValue: stepValue * noOfSections };
}

export function ValueBarChart({ bars }: { bars: ValueBar[] }) {
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const top = Math.max(...bars.map((bar) => bar.value), 0);
  // gifted-charts' adjustToWidth sizes bars from the screen width, not the
  // container, so bars past the card edge get clipped. Size them ourselves.
  const plotWidth = width - Y_AXIS_LABEL_WIDTH - 8;
  const section = plotWidth / (bars.length + 0.5);
  const spacing = section * 0.4;

  if (top === 0) {
    return (
      <Text className="py-8 text-center text-sm text-neutral-500">
        {t("data.charts.noData")}
      </Text>
    );
  }

  return (
    <View
      className="mt-4"
      style={{ overflow: "hidden" }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {width > 0 && (
        <BarChart
          data={bars.map((bar) => ({
            value: bar.value,
            frontColor: bar.color,
          }))}
          width={plotWidth}
          yAxisLabelWidth={Y_AXIS_LABEL_WIDTH}
          barWidth={section * 0.6}
          spacing={spacing}
          initialSpacing={spacing}
          endSpacing={spacing}
          disableScroll
          showValuesAsTopLabel
          {...axisScale(top)}
          formatYLabel={(label) => String(Math.round(Number(label)))}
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
      )}
    </View>
  );
}
