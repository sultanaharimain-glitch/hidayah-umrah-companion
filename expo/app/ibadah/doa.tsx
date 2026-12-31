import { FlatList, Text as RNText, View } from "react-native";

import { Heading } from "@/components/Heading";
import { Text } from "@/components/ui/Text";
import { DOA } from "@/lib/content";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

export default function DoaScreen() {
  const c = useThemeColors();
  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={DOA}
      keyExtractor={(item) => item.id}
      contentContainerStyle={[readable, { padding: 20, gap: 32 }]}
      renderItem={({ item }) => (
        <View>
          <Heading size={20}>{item.title}</Heading>
          <Text variant="caption">{item.when}</Text>
          <RNText style={{ fontSize: 26, lineHeight: 50, color: c.foreground, textAlign: "right", writingDirection: "rtl", marginTop: 12 }}>{item.arabic}</RNText>
          <Text className="mt-stack italic text-primary">{item.latin}</Text>
          <Text className="mt-stack">{item.meaning}</Text>
        </View>
      )}
    />
  );
}
