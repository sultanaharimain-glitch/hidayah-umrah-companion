import { ScrollView, Text as RNText, View } from "react-native";

import { Heading } from "@/components/Heading";
import { Text } from "@/components/ui/Text";
import { MANASIK } from "@/lib/content";
import { readable } from "@/lib/layout";
import { fonts, useThemeColors } from "@/lib/theme";

export default function ManasikScreen() {
  const c = useThemeColors();
  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { padding: 20, gap: 32 }]}>
      <Text variant="caption">Urutan ibadah umrah. Ikuti selalu arahan pembimbing ibadah rombongan Anda.</Text>
      {MANASIK.map((step, index) => (
        <View key={step.title} className="flex-row gap-inset">
          <RNText style={{ fontFamily: fonts.display, fontSize: 40, lineHeight: 48, color: c.primary, width: 36, fontVariant: ["tabular-nums"] }}>{index + 1}</RNText>
          <View className="flex-1">
            <Heading size={20}>{step.title}</Heading>
            <Text variant="caption">{step.place}</Text>
            {step.detail.map((line) => (
              <Text key={line} className="mt-stack">
                {line}
              </Text>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
