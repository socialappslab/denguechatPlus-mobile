import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSegments } from "expo-router";
import { Drawer } from "expo-router/drawer";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Platform, Pressable, TouchableOpacity } from "react-native";
import { useTranslation } from "react-i18next";
import {
  BottomSheetModal,
  BottomSheetModalProvider,
} from "@gorhom/bottom-sheet";

import { Button, Loading, SafeAreaView, Text, View } from "@/components/themed";
import Logout from "@/assets/images/icons/logout.svg";
import Logo from "@/assets/images/logo-small.svg";
import Cog from "@/assets/images/icons/cog.svg";

import { extractAxiosErrorData, logout } from "@/util";
import { UserAvatar } from "@/components/segments/UserAvatar";
import { ClosableBottomSheet } from "@/components/themed/ClosableBottomSheet";
import { axios } from "@/config/axios";
import Toast from "react-native-toast-message";
import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons/static";
import * as Linking from "expo-linking";
import { useUserHasBrigade } from "@/hooks/useUserHasBrigade";
import { useNetInfo } from "@react-native-community/netinfo";
import invariant from "tiny-invariant";
import { LOG } from "@/util/logger";
import * as Sentry from "@sentry/react-native";
import { useStore } from "@/hooks/useStore";
import { useBrigades } from "@/hooks/useBrigades";
import { useQuestionnaireImagePrefetch } from "@/hooks/useQuestionnaireImagePrefetch";
import { isFacilitatorOrAbove } from "@/schema";

// Without an anchor, signing in opens the first group on disk: (chat).
export const unstable_settings = {
  anchor: "(tabs)",
};

function CustomDrawerContent() {
  const router = useRouter();
  const userProfile = useStore((state) => state.userProfile);
  // Profiles saved before the API returned `role` only have `roles`.
  const userRole = userProfile?.role ?? userProfile?.roles?.[0];

  const { setSelection, clearState } = useBrigades();
  const { t } = useTranslation();
  const [openSettings, setOpenSettings] = useState(false);
  const [loading, setLoading] = useState(false);
  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const userHasBrigade = useUserHasBrigade();
  const { isInternetReachable } = useNetInfo();

  const onPressDeleteAccount = () => {
    bottomSheetModalRef.current?.present();
  };

  const onConfirmDeleteAccount = async () => {
    invariant(userProfile, "Expected user object to be defined");
    try {
      setLoading(true);
      await axios.delete("/users/delete_account");
      LOG.warn(`Deleted user: ${userProfile.username}`);
      logout();
    } catch (error) {
      console.error(error);
      Sentry.captureException(error);
      const errorData = extractAxiosErrorData(error);
      errorData?.errors?.forEach((error: any) => {
        Toast.show({
          type: "error",
          text1: t([`errorCodes.${error.error_code}`, "errorCodes.generic"]),
        });
      });
    } finally {
      setLoading(false);
    }
  };

  const snapPoints = useMemo(() => ["45%"], []);

  const isChangeAssignmentButtonDisabled =
    !userHasBrigade || !isInternetReachable;

  return (
    <SafeAreaView>
      <View
        className={`flex flex-1 flex-col pl-2 pb-4 ${Platform.OS === "android" ? "mt-2 pt-8" : "pt-2"}`}
      >
        <View className="flex flex-row items-center mb-6 px-2">
          <Logo className="mr-2"></Logo>
          <Text className="text-lg font-semibold">DengueChatPlus</Text>
        </View>
        <View className="flex-grow px-2">
          <Pressable
            className={`py-3 flex-row items-center ${
              isChangeAssignmentButtonDisabled ? "opacity-50" : ""
            }`}
            onPress={() => {
              if (isFacilitatorOrAbove(userRole)) {
                router.navigate("/select-user");
                return;
              }

              clearState();
              // @ts-expect-error expects another shape but UserProfile does satisfies the shape
              setSelection({ brigader: userProfile?.userProfile });
              router.navigate("/change-house-group");
            }}
            disabled={isChangeAssignmentButtonDisabled}
          >
            <MaterialDesignIcons
              name="swap-horizontal"
              size={24}
              color="#56534E"
            />
            <Text className="font-semibold ml-3">
              {t("drawer.changeHouseBlock")}
            </Text>
          </Pressable>

          <Pressable
            className="py-3 flex-row items-center"
            onPress={async () => {
              await Linking.openURL(
                "https://scribehow.com/page/Guia_de_Usuario__Id5Pqg7PTqeXHAqDhYyRWw",
              );
            }}
          >
            <MaterialDesignIcons name="help-circle" size={24} color="#56534E" />
            <Text className="font-semibold ml-3">{t("drawer.userGuide")}</Text>
          </Pressable>
        </View>
        <View className="flex justify-end">
          {openSettings && (
            <TouchableOpacity
              className="flex py-3 flex-row items-center px-8"
              onPress={onPressDeleteAccount}
            >
              <Text className="font-semibold ml-3 text-red-600">
                {t("profile.deleteAccount.title")}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            className="flex py-3 flex-row items-center px-2 mb-2"
            onPress={() => {
              setOpenSettings((prev) => !prev);
            }}
          >
            <Cog className="opacity-80" />
            <Text className="font-semibold ml-3">{t("drawer.settings")}</Text>
          </TouchableOpacity>
          <ClosableBottomSheet
            title={t("profile.deleteAccount.title")}
            snapPoints={snapPoints}
            bottomSheetModalRef={bottomSheetModalRef}
          >
            <View className="flex flex-col w-full px-5">
              <View className="flex items-center justify-center my-6 p-4 rounded-2xl border border-neutral-200 h-36">
                {loading && (
                  <View className="w-full h-36 flex items-center justify-center">
                    <Loading />
                  </View>
                )}
                {!loading && (
                  <Text className="text-neutral-700 text-center text-base mb-2 w-10/12">
                    {t("profile.deleteAccount.description")}
                  </Text>
                )}
              </View>

              <Button
                title={t("profile.deleteAccount.delete")}
                onPress={() => onConfirmDeleteAccount()}
                textClassName="text-white"
                className="bg-red-400 border-red-400 mb-4"
                disabled={loading}
              />
              <Button
                title={t("profile.deleteAccount.cancel")}
                onPress={() => bottomSheetModalRef.current?.close()}
                disabled={loading}
              />
            </View>
          </ClosableBottomSheet>

          <View
            className="mb-4 h-px  mr-2"
            lightColor="#eee"
            darkColor="rgba(255,255,255,0.1)"
          />
          <View className="flex-row items-center px-2">
            <View className="mr-3">
              <UserAvatar
                uri={userProfile?.userProfile?.avatarUrl}
                name={`${userProfile?.userProfile?.firstName ?? "U"} ${userProfile?.userProfile?.lastName ?? ""}`}
              />
            </View>
            <View className="flex flex-1 flex-row items-center">
              <View className="flex flex-1 flex-col">
                <Text>{`${userProfile?.userProfile?.firstName} ${userProfile?.userProfile?.lastName}`}</Text>
                <Text className="text-sm font-light">
                  {userProfile?.username}
                </Text>
              </View>
              <TouchableOpacity
                className="mr-4"
                onPress={() => {
                  logout();
                }}
              >
                <Logout />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

export default function AuthLayout() {
  const { i18n } = useTranslation();
  const segments = useSegments();

  const fetchQuestionnaire = useStore((state) => state.fetchQuestionnaire);
  const fetchAppConfig = useStore((state) => state.fetchAppConfig);
  const fetchUserProfile = useStore((state) => state.fetchUserProfile);
  const questionnaire = useStore((state) => state.questionnaire);

  useQuestionnaireImagePrefetch(questionnaire);

  /*
   * These are requests that should be made whenever the user navigates to
   * another page.
   */
  useEffect(() => {
    void Promise.all([
      fetchQuestionnaire(i18n.language),
      fetchAppConfig(),
      fetchUserProfile(),
    ]);
  }, [
    segments,
    fetchQuestionnaire,
    i18n.language,
    fetchAppConfig,
    fetchUserProfile,
  ]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BottomSheetModalProvider>
        <Drawer
          backBehavior="history"
          drawerContent={() => <CustomDrawerContent />}
          screenOptions={{
            headerShown: false,
            swipeEdgeWidth: 0,
          }}
        >
          {/* Navigating to a group that is not declared here silently lands on the first one. */}
          <Drawer.Screen name="(tabs)" />
          <Drawer.Screen name="(chat)" />
          <Drawer.Screen name="(config)" />
          <Drawer.Screen name="(visit)" />
        </Drawer>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}
