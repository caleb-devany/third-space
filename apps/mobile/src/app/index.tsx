import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown, FadeOut, LinearTransition } from "react-native-reanimated";
import {
  CATEGORY_META,
  addDays,
  colors,
  longDayLabel,
  monthLabel,
  rangeLabel,
  todayISO,
  useMonthSummary,
} from "@third-space/shared";
import { useApp, useSaved } from "@/lib/context";
import { AddressBar } from "@/components/address-bar";
import { CalendarGrid } from "@/components/calendar-grid";
import { FilterSheet } from "@/components/filter-sheet";
import { Icon, Pill, T, tap } from "@/components/ui";

export default function Home() {
  const { client, mode, state, dispatch, profile } = useApp();
  const saved = useSaved();
  const summary = useMonthSummary(client, state);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);
  const activeCount = state.categories.length + state.times.length + (state.price !== "any" ? 1 : 0) + (state.range ? 1 : 0);

  const openDay = (day: string) => {
    dispatch({ type: "openDay", day });
    router.push({ pathname: "/day/[date]", params: { date: day } });
  };
  const shift = (d: 1 | -1) => {
    tap();
    setDirection(d);
    dispatch({ type: "shiftMonth", delta: d });
  };

  // "Coming up": the next few days that have events, with title + venue previews.
  const start = state.range?.start && state.range.start > todayISO() ? state.range.start : todayISO();
  const upcoming = Array.from({ length: 14 }, (_, i) => addDays(start, i))
    .filter((d) => summary.data?.days[d] && (!state.range || d <= state.range.end))
    .slice(0, 3);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <View style={s.brand}>
            <Icon name="search" size={24} color={colors.cerulean} />
            <T style={s.brandText}>Third Space</T>
          </View>
          <View style={s.brand}>
            {mode === "demo" && (
              <View style={s.badge}>
                <View style={[s.badgeDot, { backgroundColor: "#fbbf24" }]} />
                <T style={s.badgeText}>Demo data</T>
              </View>
            )}
            <Pressable style={s.heartBtn} onPress={() => router.push("/my-events")} accessibilityLabel="My events">
              <Icon name="favorite" filled size={18} color={colors.cerulean} />
              {profile && saved.saved.length > 0 && <T style={s.heartCount}>{saved.saved.length}</T>}
            </Pressable>
          </View>
        </View>

        <AddressBar />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.toolbar}>
          <Pill
            label={activeCount ? `Filters · ${activeCount}` : "Filters"}
            icon={<Icon name="tune" size={16} />}
            on={activeCount > 0}
            onPress={() => setFiltersOpen(true)}
          />
          <Pill label="Today" on={state.rangePreset === "today"} onPress={() => dispatch({ type: "applyPreset", preset: "today" })} />
          <Pill label="This weekend" on={state.rangePreset === "weekend"} onPress={() => dispatch({ type: "applyPreset", preset: "weekend" })} />
          <Pill label="Free" on={state.price === "free"} onPress={() => dispatch({ type: "setPrice", price: state.price === "free" ? "any" : "free" })} />
          {state.categories.map((c) => (
            <Pill
              key={c}
              label={`${CATEGORY_META[c].shortLabel}  ✕`}
              on
              accentColor={CATEGORY_META[c].color}
              onPress={() => dispatch({ type: "toggleCategory", category: c })}
            />
          ))}
        </ScrollView>

        {state.rangeMode && (
          <Animated.View entering={FadeInDown} exiting={FadeOut} style={s.banner}>
            <T style={{ flex: 1 }}>{state.rangeAnchor ? "Now tap the last day." : "Tap the first day of your range."}</T>
            <Pressable onPress={() => dispatch({ type: "toggleRangeMode" })} hitSlop={8}>
              <T style={{ color: colors.cerulean }}>Cancel</T>
            </Pressable>
          </Animated.View>
        )}
        {state.range && !state.rangeMode && (
          <Animated.View entering={FadeInDown} exiting={FadeOut} style={s.banner}>
            <Icon name="calendar_month" size={16} />
            <T style={{ flex: 1 }}>{rangeLabel(state.range)}</T>
            <Pressable onPress={() => dispatch({ type: "clearRange" })} hitSlop={8}>
              <T style={{ color: colors.cerulean }}>Clear</T>
            </Pressable>
          </Animated.View>
        )}

        <View style={s.calendar}>
          <View style={s.monthRow}>
            <T style={s.month}>{monthLabel(state.year, state.month)}</T>
            <View style={s.brand}>
              <Pressable onPress={() => shift(-1)} hitSlop={8} accessibilityLabel="Previous month">
                <Icon name="chevron_left" size={22} />
              </Pressable>
              <Pressable onPress={() => shift(1)} hitSlop={8} accessibilityLabel="Next month">
                <Icon name="chevron_right" size={22} />
              </Pressable>
            </View>
          </View>
          <CalendarGrid summary={summary.data} direction={direction} onOpenDay={openDay} />
        </View>

        <T style={s.section}>Coming up</T>
        {upcoming.length === 0 && <T style={{ color: colors.paperMuted }}>Nothing matches your filters yet.</T>}
        {upcoming.map((day) => (
          <Animated.View key={day} layout={LinearTransition} entering={FadeInDown.springify()}>
            <Pressable style={s.preview} onPress={() => openDay(day)}>
              <View style={s.previewHead}>
                <T style={{ fontWeight: "700" }}>{longDayLabel(day)}</T>
                <T style={{ color: colors.cerulean, fontSize: 13 }}>{summary.data!.days[day].total} events ›</T>
              </View>
              {summary.data!.days[day].preview.map((p) => (
                <View key={p.id} style={s.previewRow}>
                  <View style={[s.previewDot, { backgroundColor: CATEGORY_META[p.category].color }]} />
                  <T numberOfLines={1} style={{ flex: 1 }}>
                    {p.title}
                    <T style={{ color: colors.paperMuted }}>  {p.venueName}</T>
                  </T>
                </View>
              ))}
            </Pressable>
          </Animated.View>
        ))}
      </ScrollView>

      <FilterSheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 48 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandText: { fontSize: 22, fontWeight: "800", letterSpacing: -0.4 },
  badge: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: colors.paperFaint, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11, color: colors.paperMuted },
  heartBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.paperFaint, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  heartCount: { fontSize: 12, fontWeight: "700" },
  toolbar: { gap: 8 },
  banner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(18,130,162,0.18)", borderRadius: 14, padding: 12 },
  calendar: { backgroundColor: "rgba(0,31,84,0.45)", borderRadius: 22, padding: 12 },
  monthRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10, paddingHorizontal: 4 },
  month: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  section: { fontSize: 12, letterSpacing: 1.5, color: colors.paperMuted, marginTop: 6 },
  preview: { backgroundColor: "rgba(254,252,251,0.04)", borderRadius: 16, padding: 14, gap: 8 },
  previewHead: { flexDirection: "row", justifyContent: "space-between" },
  previewRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  previewDot: { width: 7, height: 7, borderRadius: 4 },
});
