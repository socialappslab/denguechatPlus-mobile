import {
  ScrollView as DefaultScrollView,
  ScrollViewProps as DefaultScrollViewProps,
} from "react-native";
import { ThemeProps, useThemeColor } from "@/components/themed/useThemeColor";

export type ScrollViewProps = ThemeProps & DefaultScrollViewProps;

export function ScrollView(props: ScrollViewProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const backgroundColor = useThemeColor(
    { light: lightColor, dark: darkColor },
    "background",
  );

  return (
    <DefaultScrollView
      contentContainerStyle={otherProps.contentContainerStyle}
      style={[{ backgroundColor }, style]}
      {...otherProps}
    />
  );
}
