import {
  TextInput as DefaultTextInput,
  TextInputInstance,
  TextInputProps as DefaultTextInputProps,
  StyleProp,
  TextStyle,
  TouchableOpacity,
} from "react-native";
import { useRef } from "react";
import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons/static";

import { ThemeProps, useThemeColor } from "./useThemeColor";
import { fontFamily } from "@/constants/Styles";
import { IconMaterial } from "./IconMaterial";
import { View } from "./View";
import Clear from "@/assets/images/icons/clear.svg";

export type TextInputProps = ThemeProps &
  DefaultTextInputProps & {
    inputRef?: React.Ref<TextInputInstance>;
    search?: boolean;
    onClear?: () => void;
    isSheet?: boolean;
    iconMaterial?: React.ComponentProps<typeof MaterialDesignIcons>["name"];
  };

export function TextInput({
  style,
  readOnly,
  lightColor,
  darkColor,
  hasError,
  search,
  inputRef,
  value,
  isSheet,
  iconMaterial,
  onClear,
  ...otherProps
}: TextInputProps) {
  const backgroundColor = useThemeColor(
    { light: lightColor, dark: darkColor },
    "background",
  );
  const color = useThemeColor({ dark: lightColor, light: darkColor }, "text");
  const inputRefSearch = useRef<TextInputInstance>(null);

  const clearText = () => {
    if (inputRefSearch.current) {
      inputRefSearch.current.clear();
    }
    if (onClear) {
      onClear();
    }
  };

  const classNameBorder = `${hasError ? "border-red-500" : "border-neutral-200"} ${readOnly ? "bg-neutral-50 opacity-60" : ""}  border rounded-lg p-2 h-11`;
  const styleInput: StyleProp<TextStyle> = {
    backgroundColor,
    color,
    fontFamily,
    // Adding p-0 due to a height problem after migrating to SDK 53
    // https://github.com/facebook/react-native/issues/36861#issuecomment-3041795703
    padding: 0,
  };

  if (!search && !iconMaterial) {
    if (isSheet) {
      return (
        <View className={`flex flex-row items-center ${classNameBorder}`}>
          <BottomSheetTextInput
            value={value}
            style={[
              styleInput,
              {
                marginLeft: 4,
                display: "flex",
                flex: 1,
              },
              style,
            ]}
            className={classNameBorder}
            {...otherProps}
          />
        </View>
      );
    }

    return (
      <DefaultTextInput
        ref={inputRef}
        value={value}
        style={[styleInput, style]}
        className={classNameBorder}
        {...otherProps}
      />
    );
  } else {
    return (
      <View className={`flex flex-row items-center ${classNameBorder}`}>
        {search && <IconMaterial name="magnify" size={20} color="#A9A29D" />}
        {iconMaterial && <IconMaterial size={24} name={iconMaterial} />}
        {!isSheet && (
          <DefaultTextInput
            ref={inputRefSearch}
            value={value}
            style={[styleInput, { marginLeft: 4, flexGrow: 1 }, style]}
            {...otherProps}
          />
        )}
        {isSheet && (
          <BottomSheetTextInput
            value={value}
            style={[
              styleInput,
              {
                marginLeft: 4,
                display: "flex",
                flex: 1,
              },
              style,
            ]}
            {...otherProps}
          />
        )}

        {value && search && !isSheet && (
          <TouchableOpacity onPress={clearText}>
            <Clear />
          </TouchableOpacity>
        )}
      </View>
    );
  }
}
