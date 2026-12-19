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

import { countSetFilters, getInitialsBase } from "@/util";
import Colors from "@/constants/Colors";
import { axios } from "@/config/axios";
import { useBrigades } from "@/hooks/useBrigades";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";
import { Team } from "@/schema";

export default function SelectBrigade() {
  const { t } = useTranslation();
  const router = useRouter();
  const { filters, setSelection } = useBrigades();

  const [searchText, setSearchText] = useState("");
  const [query] = useDebounceValue(searchText, 700);
  const sectorId = filters?.sector?.id;
  const wedgeId = filters?.wedge?.id;

  const teams = usePaginatedList<Team>(
    ["teams", { query, sectorId, wedgeId }],
    (page) =>
      axios.get("teams", {
        params: {
          sort: "name",
          order: "asc",
          page: { number: page, size: 15 },
          filter: {
            name: query,
            sector_id: sectorId,
            wedge_id: wedgeId,
          },
        },
      }),
  );
  useRefreshOnFocus(teams.refetch);
  const pullToRefresh = usePullToRefresh(teams.refetch);

  function onPressElement(team: Team) {
    setSelection({ newBrigade: team, newHouseBlock: undefined });
    router.back();
  }

  const renderItem: ListRenderItem<Team> = ({ item: team }) => (
    <ListItem
      key={String(team.id)}
      square
      title={`${team?.name}`}
      initials={getInitialsBase(String(team.name), "")}
      onPressElement={() => onPressElement(team)}
      filled={`${team?.sector} - ${team?.wedge}`}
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
            filters={countSetFilters(filters, ["wedge", "sector"])}
            onPress={() => router.push("/filters-brigade")}
          />
        </View>
        {teams.isLoading ? (
          <View className="my-4">
            <Loading />
          </View>
        ) : (
          <FlatList
            contentContainerStyle={{ paddingBottom: 20 }}
            data={teams.items}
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
              if (teams.hasNextPage && !teams.isFetchingNextPage) {
                teams.fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.9}
            ListEmptyComponent={
              <Text>
                {teams.isError
                  ? t("errorCodes.generic")
                  : t("config.noResults")}
              </Text>
            }
            ListFooterComponent={
              teams.isFetchingNextPage ? (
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
