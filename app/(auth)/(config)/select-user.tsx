import { useState } from "react";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  ListRenderItem,
  Platform,
  RefreshControl,
} from "react-native";
import { useDebounceValue } from "usehooks-ts";

import {
  FilterButton,
  Text,
  View,
  SafeAreaView,
  TextInput,
  Loading,
  ListItem,
} from "@/components/themed";
import { IUser } from "@/schema/auth";

import { countSetFilters, getInitialsBase } from "@/util";
import Colors from "@/constants/Colors";
import { axios } from "@/config/axios";
import { BaseObject } from "@/schema";
import { useBrigades } from "@/hooks/useBrigades";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";

export default function SelectUser() {
  const { t } = useTranslation();
  const router = useRouter();
  const { filters, setSelection, clearState } = useBrigades();

  const [searchText, setSearchText] = useState("");
  const [query] = useDebounceValue(searchText, 700);
  const teamId = filters?.team?.id;

  const users = usePaginatedList<IUser>(
    ["users", "brigadistas", { query, teamId }],
    (page) =>
      axios.get("users", {
        params: {
          "filter[status][]": "active",
          page: { number: page, size: 15 },
          sort: "user_profiles.first_name",
          order: "asc",
          filter: {
            full_name: query,
            role_name: "brigadista",
            team_id: teamId,
          },
        },
      }),
  );
  useRefreshOnFocus(users.refetch);
  const pullToRefresh = usePullToRefresh(users.refetch);

  function onPressElement(user: IUser) {
    clearState();
    setSelection({ brigader: user });
    router.push(`/change-house-group`);
  }

  const renderItem: ListRenderItem<IUser> = ({ item: user }) => (
    <ListItem
      key={String(user.id)}
      title={`${user?.firstName} ${user?.lastName}`}
      initials={getInitialsBase(String(user.firstName), String(user.lastName))}
      onPressElement={() => onPressElement(user)}
      filled={(user?.team as BaseObject)?.name}
      emptyString={t("config.noBrigade")}
    />
  );

  return (
    <SafeAreaView edges={["right", "bottom", "left"]}>
      <View className="flex flex-1 py-5 px-5">
        <View className="flex flex-row items-center mb-6">
          <View className="flex flex-1 mr-2">
            <TextInput
              search
              className="flex-1"
              placeholder={t("config.search")}
              value={searchText}
              onClear={() => setSearchText("")}
              onChangeText={setSearchText}
            />
          </View>
          <FilterButton
            filters={countSetFilters(filters, ["team"])}
            onPress={() => {
              router.push(`/filters-users`);
            }}
          />
        </View>

        {users.isLoading ? (
          <View className="my-4">
            <Loading />
          </View>
        ) : (
          <FlatList
            contentContainerStyle={{ paddingBottom: 20 }}
            data={users.items}
            refreshControl={
              <RefreshControl
                progressViewOffset={Platform.OS === "ios" ? 20 : undefined}
                colors={[Colors.light.primary]}
                tintColor={Colors.light.primary}
                {...pullToRefresh}
              />
            }
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            renderItem={renderItem}
            keyExtractor={(item) => String(item.id)}
            onEndReached={() => {
              if (users.hasNextPage && !users.isFetchingNextPage) {
                users.fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.9}
            ListEmptyComponent={
              <Text>
                {users.isError
                  ? t("errorCodes.generic")
                  : t("config.noResults")}
              </Text>
            }
            ListFooterComponent={
              users.isFetchingNextPage ? (
                <View className="py-4">
                  <Loading />
                </View>
              ) : undefined
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}
