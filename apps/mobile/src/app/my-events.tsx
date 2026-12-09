import { useState } from "react";
import { FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, longDayLabel, todayISO } from "@third-space/shared";
import { useApp, useSaved } from "@/lib/context";
import { EventCard } from "@/components/event-card";
import { Icon, T } from "@/components/ui";

export default function MyEvents() {
  const { profile, setProfile, dispatch } = useApp();
  const saved = useSaved();
  const upcoming = saved.saved.filter((e) => e.startsAt.slice(0, 10) >= todayISO());

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.deepNavy }}>
      <View style={s.header}>
        <T style={s.title}>{profile ? `${profile.name}’s events` : "My events"}</T>
        <View style={{ flexDirection: "row", gap: 16 }}>
          {profile && (
            <Pressable onPress={() => setProfile(null)} hitSlop={8}>
              <T style={{ color: colors.paperMuted }}>Sign out</T>
            </Pressable>
          )}
          <Pressable onPress={() => router.back()} hitSlop={8} accessibilityLabel="Close">
            <Icon name="close" size={24} />
          </Pressable>
        </View>
      </View>

      {!profile ? (
        <SignIn />
      ) : (
        <FlatList
          data={upcoming}
          keyExtractor={(e) => String(e.id)}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={
            <View style={s.empty}>
              <Icon name="favorite" size={32} color={colors.paperMuted} />
              <T style={{ fontWeight: "700", marginTop: 8 }}>No saved events yet</T>
              <T style={{ color: colors.paperMuted, textAlign: "center" }}>Open a day and tap the heart on an event.</T>
            </View>
          }
          renderItem={({ item, index }) => {
            const day = item.startsAt.slice(0, 10);
            const showHeader = index === 0 || upcoming[index - 1].startsAt.slice(0, 10) !== day;
            return (
              <View>
                {showHeader && <T style={s.dayHeader}>{longDayLabel(day).toUpperCase()}</T>}
                <EventCard
                  event={item}
                  index={index}
                  selected={false}
                  saved
                  onPress={() => {
                    dispatch({ type: "openDay", day });
                    dispatch({ type: "selectEvent", id: item.id });
                    router.replace({ pathname: "/day/[date]", params: { date: day } });
                  }}
                  onToggleSave={() => saved.toggleSaved(item)}
                />
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

function SignIn() {
  const { client, setProfile } = useApp();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    if (!name.trim()) return;
    try {
      setProfile(await client.signIn(name));
    } catch {
      setError("Couldn't create a profile. Is the API running?");
    }
  };
  return (
    <View style={{ padding: 20, gap: 14 }}>
      <T style={{ color: "rgba(254,252,251,0.8)" }}>Save events with the heart, and they’ll be kept here in your own calendar.</T>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Your first name"
        placeholderTextColor={colors.paperMuted}
        style={s.input}
        autoFocus
        onSubmitEditing={submit}
        returnKeyType="done"
      />
      <Pressable onPress={submit} style={[s.cta, !name.trim() && { opacity: 0.4 }]}>
        <T style={{ fontWeight: "700" }}>Create demo profile</T>
      </Pressable>
      {!!error && <T style={{ color: "#fcd34d" }}>{error}</T>}
      <T style={{ color: colors.paperMuted, fontSize: 12 }}>
        This proof of concept uses name-only demo profiles: there’s no password, so don’t save anything private.
      </T>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, borderBottomWidth: 1, borderBottomColor: colors.paperFaint },
  title: { fontSize: 20, fontWeight: "800" },
  dayHeader: { fontSize: 11, letterSpacing: 1.5, color: colors.paperMuted, marginBottom: 8, marginTop: 6 },
  empty: { alignItems: "center", padding: 40, gap: 4 },
  input: { color: colors.paper, fontSize: 16, backgroundColor: "rgba(254,252,251,0.06)", borderRadius: 999, paddingHorizontal: 20, paddingVertical: 14, borderWidth: 1, borderColor: colors.paperFaint },
  cta: { backgroundColor: colors.cerulean, borderRadius: 999, paddingVertical: 14, alignItems: "center" },
});
