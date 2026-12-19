import { useState, useRef, useMemo } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  ListRenderItem,
  Platform,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useQueryClient } from "@tanstack/react-query";
import Toast from "react-native-toast-message";
import * as Sentry from "@sentry/react-native";

import { Button, Text, View, Loading, PostItem } from "@/components/themed";
import { Post } from "@/types";
import Colors from "@/constants/Colors";
import { axios } from "@/config/axios";
import { Team } from "@/schema";
import { SimpleSelectableChip } from "@/components/themed/SelectableChip";
import CommentsSheet from "@/components/segments/CommentsSheet";
import { ClosableBottomSheet } from "@/components/themed/ClosableBottomSheet";
import { ActionItem } from "@/components/themed/ActionItem";
import { useStore } from "@/hooks/useStore";
import {
  updatePaginatedItem,
  usePaginatedList,
} from "@/hooks/usePaginatedList";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";

export default function Chat() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const userProfile = useStore((state) => state.userProfile);
  const myTeamId = (userProfile?.userProfile?.team as Team)?.id;

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const bottomSheetModalDeleteRef = useRef<BottomSheetModal>(null);
  const bottomSheetModalOptionsRef = useRef<BottomSheetModal>(null);
  const snapPointsDelete = useMemo(() => ["45%"], []);
  const snapPointsOptions = useMemo(() => ["24%"], []);

  const [all, setAll] = useState(true);
  const [selectedPost, setSelectedPost] = useState<Post>();
  const [pendingLikes, setPendingLikes] = useState<ReadonlySet<number>>(
    new Set(),
  );
  const [unmountOptions, setUnmountOptions] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const teamId = all ? undefined : myTeamId;
  const posts = usePaginatedList<Post>(["posts", { teamId }], (page) =>
    axios.get("posts", {
      headers: { source: "mobile" },
      params: {
        "filter[team_id]": teamId,
        "page[number]": page,
        "page[size]": 6,
        sort: "created_at",
        order: "desc",
      },
    }),
  );
  useRefreshOnFocus(posts.refetch);
  const pullToRefresh = usePullToRefresh(posts.refetch);

  useFocusEffect(() => {
    setUnmountOptions(false);
  });

  function updatePost(id: number, update: (post: Post) => Post) {
    updatePaginatedItem<Post>(queryClient, ["posts"], id, update);
  }

  function toggleLike(post: Post): Post {
    return {
      ...post,
      likedByUser: !post.likedByUser,
      likesCount: (post.likesCount ?? 0) + (post.likedByUser ? -1 : 1),
    };
  }

  const updateCommentCount = (diff: number) => {
    if (!selectedPost) return;
    updatePost(selectedPost.id, (post) => ({
      ...post,
      commentsCount: (post.commentsCount ?? 0) + diff,
    }));
  };

  const handlePressLike = async (id: number) => {
    setPendingLikes((prev) => new Set(prev).add(id));
    updatePost(id, toggleLike);
    try {
      await axios.post(`posts/${id}/like`);
    } catch (error) {
      console.error(error);
      Sentry.captureException(error);
      updatePost(id, toggleLike);
    } finally {
      setPendingLikes((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const onPressNewPost = () => {
    router.push("/new-post");
  };

  const onPressOptions = (post: Post) => {
    setSelectedPost(post);
    bottomSheetModalOptionsRef.current?.present();
  };

  const handlePressComments = (post: Post) => {
    setSelectedPost(post);
    bottomSheetModalRef.current?.present();
  };

  const renderItem: ListRenderItem<Post> = ({ item: post }) => (
    <PostItem
      key={String(post.id)}
      post={post}
      onPressComments={() => handlePressComments(post)}
      onPressOptions={() => onPressOptions(post)}
      onPressLike={handlePressLike}
      likedByUser={post.likedByUser ?? false}
      likesCount={post.likesCount ?? 0}
      loadingLike={pendingLikes.has(post.id)}
      commentsCount={post.commentsCount ?? 0}
    />
  );

  const handlePressCancel = () => {
    bottomSheetModalDeleteRef.current?.close();
    setUnmountOptions(false);
  };

  const handlePressDelete = () => {
    bottomSheetModalDeleteRef.current?.present();
    setUnmountOptions(true);
  };

  const handlePressEdit = () => {
    router.push({ pathname: "/edit-post", params: { id: selectedPost?.id } });
    setUnmountOptions(true);
  };

  const handlePressConfirmDelete = async () => {
    try {
      setDeleteLoading(true);
      await axios.delete(`posts/${selectedPost?.id}`);

      void queryClient.invalidateQueries({ queryKey: ["posts"] });
      handlePressCancel();

      Toast.show({
        type: "success",
        text1: t("chat.postDeleted"),
      });
    } catch (error) {
      console.error("Error deleting post", error);
      Sentry.captureException(error);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <>
      <View className="flex flex-1">
        <View className="flex flex-row items-center px-5 mb-4">
          <TouchableOpacity
            onPress={onPressNewPost}
            className={`flex flex-1 flex-row items-center border-neutral-200 border rounded-lg py-2 px-4 h-11`}
          >
            <Text className="text-neutral-300">
              {t("chat.sharePlaceholder")}
            </Text>
          </TouchableOpacity>
        </View>
        <View className="flex flex-row items-center px-5 mb-4">
          <SimpleSelectableChip
            className="mr-2"
            label={t("chat.visibility.all")}
            checked={all}
            onPressElement={() => setAll(true)}
          />
          <SimpleSelectableChip
            label={t("chat.visibility.myBrigade")}
            checked={!all}
            disabled={!myTeamId}
            onPressElement={() => setAll(false)}
          />
        </View>
        {posts.isLoading ? (
          <View className="flex flex-1 items-center justify-center">
            <Loading />
          </View>
        ) : (
          <FlatList
            contentContainerStyle={{ paddingBottom: 30 }}
            data={posts.items}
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
            onEndReached={({ distanceFromEnd }) => {
              if (distanceFromEnd === 0) return;
              if (posts.hasNextPage && !posts.isFetchingNextPage) {
                posts.fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.5}
            ListEmptyComponent={
              <View className="flex flex-1 items-center justify-center">
                <Text className="font-light">
                  {posts.isError ? t("errorCodes.generic") : t("chat.empty")}
                </Text>
              </View>
            }
            ListFooterComponent={
              posts.isFetchingNextPage ? (
                <View className="py-4">
                  <Loading />
                </View>
              ) : undefined
            }
          />
        )}
      </View>
      <CommentsSheet
        postId={selectedPost?.id}
        bottomSheetModalRef={bottomSheetModalRef}
        updateCommentCount={updateCommentCount}
      />
      {!unmountOptions && (
        <ClosableBottomSheet
          onlyBackdrop
          enablePanDownToClose
          snapPoints={snapPointsOptions}
          bottomSheetModalRef={bottomSheetModalOptionsRef}
        >
          <View className="flex flex-col w-full px-5">
            {selectedPost?.canEditByUser && (
              <ActionItem
                type="edit"
                disabled={deleteLoading}
                title={t("chat.actions.editPost")}
                onPressElement={handlePressEdit}
              />
            )}
            <View className="h-1 border-b border-neutral-200" />
            {selectedPost?.canDeleteByUser && (
              <ActionItem
                disabled={deleteLoading}
                type="delete"
                title={`${t("chat.actions.deletePost")}`}
                onPressElement={handlePressDelete}
              />
            )}
          </View>
        </ClosableBottomSheet>
      )}
      <ClosableBottomSheet
        title={`${t("chat.actions.deletePost")}`}
        snapPoints={snapPointsDelete}
        bottomSheetModalRef={bottomSheetModalDeleteRef}
        onClose={handlePressCancel}
      >
        <View className="flex flex-col w-full px-5">
          <View className="flex items-center justify-center my-6 p-4 rounded-2xl border border-neutral-200">
            <Text className="text-neutral-700 text-center text-base mb-2 w-10/12">
              {t("chat.deletePosttMessage")}
            </Text>
          </View>

          <Button
            disabled={deleteLoading}
            title={t("chat.actions.delete")}
            onPress={handlePressConfirmDelete}
            textClassName="text-white"
            className="bg-red-400 border-red-400 mb-4"
          />
          <Button
            disabled={deleteLoading}
            title={t("chat.actions.cancel")}
            onPress={handlePressCancel}
          />
        </View>
      </ClosableBottomSheet>
    </>
  );
}
