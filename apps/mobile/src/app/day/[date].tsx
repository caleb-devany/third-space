import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import MapView, { Circle, Marker } from "react-native-maps";
import Animated, { FadeIn } from "react-native-reanimated";
import { BOSTON_CENTER, CATEGORY_META, addDays, colors, longDayLabel, rangeLabel, useDayEvents, type EventItem } from "@third-space/shared";
import { useApp, useSaved } from "@/lib/context";
import { EventCard } from "@/components/event-card";
import { Icon, T, tap } from "@/components/ui";

export default function DayScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const { client, state, dispatch, profile } = useApp();
  const { events, isLoading } = useDayEvents(client, state, date);
  const saved = useSaved();
  const [view, setView] = useState<"list" | "map">("list");
  const mapRef = useRef<MapView>(null);
  const listRef = useRef<FlatList<EventItem>>(null);

  const go = (delta: number) => {
    tap();
    const next = addDays(date, delta);
    dispatch({ type: "openDay", day: next });
    router.setParams({ date: next });
  };
  const back = () => {
    tap();
    dispatch({ type: "closeDay" }); // filters and range stay as they were
    router.back();
  };
  const toggleSave = (e: EventItem) => (profile ? saved.toggleSaved(e) : router.push("/my-events"));

  // Fly the map to the selected event.
  useEffect(() => {
    const e = events.find((x) => String(x.id) === String(state.selectedEventId));
    if (e && view === "map") {
      mapRef.current?.animateToRegion({ latitude: e.venue.lat, longitude: e.venue.lng, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 600);
    }
  }, [state.selectedEventId, view, events]);

  const center = state.origin ?? events[0]?.venue ?? BOSTON_CENTER;

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <View style={s.header}>
        <Pressable onPress={back} style={({ pressed }) => [s.back, pressed && { opacity: 0.85 }]} accessibilityLabel="Back to calendar">
          <Icon name="arrow_back" size={18} />
          <T style={{ fontWeight: "700" }}>Calendar</T>
        </Pressable>
        <View style={s.seg}>
          {(["list", "map"] as const).map((v) => (
            <Pressable key={v} onPress={() => { tap(); setView(v); }} style={[s.segItem, view === v && s.segOn]}>
              <Icon name={v === "list" ? "list" : "map"} size={18} filled={view === v} />
            </Pressable>
          ))}
        </View>
      </View>

      <View style={s.dateRow}>
        <Pressable onPress={() => go(-1)} hitSlop={10} accessibilityLabel="Previous day">
          <Icon name="chevron_left" size={22} />
        </Pressable>
        <Animated.View key={date} entering={FadeIn} style={{ flex: 1, alignItems: "center" }}>
          <T style={s.date}>{longDayLabel(date)}</T>
          <T style={s.sub}>
            {isLoading ? "Loading…" : `${events.length} event${events.length === 1 ? "" : "s"}`}
            {state.range ? ` · ${rangeLabel(state.range)}` : ""}
          </T>
        </Animated.View>
        <Pressable onPress={() => go(1)} hitSlop={10} accessibilityLabel="Next day">
          <Icon name="chevron_right" size={22} />
        </Pressable>
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.paper} style={{ marginTop: 40 }} />
      ) : view === "list" ? (
        <FlatList
          ref={listRef}
          data={events}
          keyExtractor={(e) => String(e.id)}
          contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
          ListEmptyComponent={
            <View style={s.empty}>
              <T style={{ fontWeight: "700", fontSize: 17 }}>Nothing matches on this day</T>
              <T style={s.sub}>Try another day, a wider distance or fewer filters.</T>
            </View>
          }
          renderItem={({ item, index }) => (
            <EventCard
              event={item}
              index={index}
              selected={String(state.selectedEventId) === String(item.id)}
              saved={saved.isSaved(item.id)}
              onPress={() =>
                dispatch({ type: "selectEvent", id: String(state.selectedEventId) === String(item.id) ? null : item.id })
              }
              onToggleSave={() => toggleSave(item)}
            />
          )}
        />
      ) : (
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          userInterfaceStyle="dark"
          initialRegion={{ latitude: center.lat, longitude: center.lng, latitudeDelta: 0.15, longitudeDelta: 0.15 }}
        >
          {state.origin && (
            <Circle
              center={{ latitude: state.origin.lat, longitude: state.origin.lng }}
              radius={state.radiusMi * 1609.34}
              strokeColor={colors.cerulean}
              fillColor="rgba(18,130,162,0.08)"
            />
          )}
          {events.map((e) => (
            <Marker
              key={String(e.id)}
              coordinate={{ latitude: e.venue.lat, longitude: e.venue.lng }}
              pinColor={CATEGORY_META[e.category].color}
              title={e.title}
              description={e.venue.name}
              onCalloutPress={() => {
                dispatch({ type: "selectEvent", id: e.id });
                setView("list");
              }}
            />
          ))}
        </MapView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingTop: 8 },
  back: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.cerulean, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  seg: { flexDirection: "row", backgroundColor: colors.paperFaint, borderRadius: 999, padding: 3 },
  segItem: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  segOn: { backgroundColor: colors.yaleBlue },
  dateRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14 },
  date: { fontSize: 20, fontWeight: "800" },
  sub: { color: colors.paperMuted, fontSize: 13, marginTop: 2 },
  empty: { alignItems: "center", padding: 40, borderWidth: 1, borderStyle: "dashed", borderColor: colors.paperFaint, borderRadius: 20 },
});
