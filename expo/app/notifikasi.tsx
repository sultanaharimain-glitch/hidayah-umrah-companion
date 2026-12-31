import { useEffect } from "react";
import { FlatList, View } from "react-native";

import { ReminderStatus } from "@/components/ReminderStatus";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { listNotifications, markNotificationsRead } from "@/lib/api.gen";
import { dateLong } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useLovableSession } from "@/lib/lovable-auth-phone";
import { useLoad } from "@/lib/use-load";

export default function Notifikasi() {
  const session = useLovableSession();
  const notices = useLoad(listNotifications, session.status === "signedIn");
  const hasUnread = notices.data?.notifications.some((n) => !n.read) ?? false;

  useEffect(() => {
    if (hasUnread) void markNotificationsRead().catch(() => undefined);
  }, [hasUnread]);

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={notices.data?.notifications ?? []}
      keyExtractor={(item) => item.id}
      refreshing={notices.loading && notices.data !== null}
      onRefresh={notices.reload}
      contentContainerStyle={[readable, { paddingVertical: 8 }]}
      ListHeaderComponent={<ReminderStatus />}
      renderItem={({ item, index }) => (
        <View className="px-margin">
          <View className={`py-item ${index === (notices.data?.notifications.length ?? 0) - 1 ? "" : "border-b-hairline border-border"}`}>
            <Text className={item.read ? "font-semibold" : "font-semibold text-primary"}>{item.title}</Text>
            <Text className="mt-inline">{item.body}</Text>
            <Text variant="caption" className="mt-inline">
              {dateLong(item.createdAt)}
            </Text>
          </View>
        </View>
      )}
      ListEmptyComponent={
        <View className="items-start gap-stack p-margin">
          {notices.failed ? (
            <>
              <Text>Notifikasi belum dapat dimuat.</Text>
              <Button variant="tinted" onPress={notices.reload}>
                Coba lagi
              </Button>
            </>
          ) : notices.loading ? (
            <View className="h-[64px] w-full rounded-card bg-muted" />
          ) : (
            <Text variant="caption">Kabar tentang pendaftaran dan perjalanan Anda akan tampil di sini.</Text>
          )}
        </View>
      }
    />
  );
}
