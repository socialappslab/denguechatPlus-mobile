import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons/static";
import { useTranslation } from "react-i18next";
import RNPickerSelect from "react-native-picker-select";

import { Text, View } from "@/components/themed";
import { fontFamily } from "@/constants/Styles";
import { Period } from "@/util/periods";

const field = {
  height: 46,
  paddingLeft: 14,
  paddingRight: 40,
  borderWidth: 1,
  // NOTE: same as `border-neutral-200` and `text-neutral-900`
  borderColor: "#E7E5E4",
  borderRadius: 8,
  fontSize: 14,
  color: "#1C1917",
  fontFamily,
};

interface PeriodSelectProps {
  periods: Period[];
  value: Period;
  onChange: (period: Period) => void;
}

export function PeriodSelect({ periods, value, onChange }: PeriodSelectProps) {
  const { t } = useTranslation();

  return (
    <View>
      <RNPickerSelect
        items={periods.map((period) => ({
          label: period.label(t),
          value: period.key,
          // https://github.com/lawnstarter/react-native-picker-select/issues/169#issuecomment-484954440
          color: "black",
        }))}
        value={value.key}
        onValueChange={(key: string) => {
          const period = periods.find((option) => option.key === key);
          if (period) onChange(period);
        }}
        placeholder={{}}
        style={{
          inputIOS: field,
          inputAndroid: field,
          iconContainer: { top: 11, right: 10 },
        }}
        useNativeAndroidPickerStyle={false}
        // https://github.com/lawnstarter/react-native-picker-select/pull/377
        fixAndroidTouchableBug={true}
        Icon={() => (
          <MaterialDesignIcons name="chevron-down" size={24} color="#79716B" />
        )}
      />
      <Text className="absolute -top-2 left-2.5 bg-white px-1 text-[11px] text-neutral-600">
        {t("periods.label")}
      </Text>
    </View>
  );
}
