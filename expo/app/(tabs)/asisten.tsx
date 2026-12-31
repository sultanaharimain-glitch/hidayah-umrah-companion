import { useRef, useState } from "react";
import { ActivityIndicator, FlatList, type FlatList as FlatListType, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { SymbolView } from "expo-symbols";

import { Heading } from "@/components/Heading";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { ApiError, askAssistant } from "@/lib/api.gen";
import { authMessage } from "@/lib/auth-message";
import { readable } from "@/lib/layout";
import { signIn, signUp, useLovableSession } from "@/lib/lovable-auth-phone";
import { useTabPadding } from "@/lib/screen";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const STARTERS = ["Apa saja yang perlu disiapkan sebelum umrah?", "Paket mana yang cocok untuk keluarga?", "Jelaskan urutan ibadah umrah."];

export default function Asisten() {
  const pad = useTabPadding();
  const c = useThemeColors();
  const session = useLovableSession();
  const list = useRef<FlatListType<Message>>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const history = [...messages, { id: `u${messages.length}`, role: "user" as const, content }];
    setMessages(history);
    setDraft("");
    setBusy(true);
    setError(null);
    try {
      const { reply } = await askAssistant({ messages: history.slice(-40).map(({ role, content: body }) => ({ role, content: body })) });
      setMessages([...history, { id: `a${history.length}`, role: "assistant", content: reply }]);
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 429
          ? "Asisten sedang sibuk. Coba sebentar lagi."
          : caught instanceof ApiError && caught.status === 402
            ? "Kuota asisten sedang habis. Silakan hubungi tim kami."
            : "Asisten belum dapat menjawab. Periksa koneksi Anda, lalu kirim ulang.",
      );
      setMessages(messages);
      setDraft(content);
    } finally {
      setBusy(false);
    }
  }

  const signedIn = session.status === "signedIn";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background" style={{ paddingBottom: pad.bottom }}>
        <FlatList
          ref={list}
          className="flex-1"
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          data={messages}
          keyExtractor={(item) => item.id}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
          contentContainerStyle={[readable, { paddingTop: pad.top + 16, paddingHorizontal: 20, paddingBottom: 16, gap: 12 }]}
          ListHeaderComponent={
            <View className="pb-stack">
              <Heading size={34}>Asisten Jamaah</Heading>
              <Text variant="caption" className="mt-inline">
                Tanya apa saja seputar umrah dan paket Karin Hidayah Tour.
              </Text>
            </View>
          }
          ListEmptyComponent={
            signedIn ? (
              <View className="gap-stack">
                {STARTERS.map((starter) => (
                  <Pressable key={starter} accessibilityRole="button" onPress={() => void send(starter)} className="min-h-[52px] justify-center rounded-control bg-card px-inset py-item active:bg-secondary">
                    <Text>{starter}</Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <View className="gap-item">
                <Text>Masuk atau buat akun untuk mulai bertanya kepada asisten.</Text>
                <Button disabled={session.status === "loading"} onPress={() => void signIn().catch((e) => setError(authMessage(e)))}>
                  Masuk
                </Button>
                <Button variant="tinted" disabled={session.status === "loading"} onPress={() => void signUp().catch((e) => setError(authMessage(e)))}>
                  Buat akun
                </Button>
                {error ? <Text className="text-destructive">{error}</Text> : null}
              </View>
            )
          }
          renderItem={({ item }) => (
            <View className={item.role === "user" ? "max-w-[85%] self-end rounded-card bg-primary px-inset py-item" : "max-w-[92%] self-start rounded-card bg-card px-inset py-item"}>
              <Text className={item.role === "user" ? "text-primary-foreground" : ""} selectable>
                {item.content}
              </Text>
            </View>
          )}
          ListFooterComponent={
            busy ? (
              <View className="flex-row items-center gap-stack self-start rounded-card bg-card px-inset py-item">
                <ActivityIndicator color={c.mutedForeground} />
                <Text variant="caption">Asisten sedang menyusun jawaban…</Text>
              </View>
            ) : signedIn && error ? (
              <Text className="text-destructive">{error}</Text>
            ) : undefined
          }
        />
        {signedIn ? (
          <View style={readable}>
            <View className="flex-row items-end gap-stack px-margin pt-stack">
              <Input className="max-h-[120px] flex-1" placeholder="Tulis pertanyaan Anda" value={draft} onChangeText={setDraft} multiline accessibilityLabel="Pertanyaan untuk asisten" />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Kirim"
                disabled={busy || !draft.trim()}
                onPress={() => void send(draft)}
                className={`h-[44px] w-[44px] items-center justify-center rounded-full ${busy || !draft.trim() ? "bg-muted" : "bg-primary active:opacity-80"}`}
              >
                <SymbolView {...symbolProps("arrow.up")} size={20} tintColor={busy || !draft.trim() ? c.mutedForeground : c.primaryForeground} />
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}
