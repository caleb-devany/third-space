import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CATEGORIES,
  CATEGORY_META,
  DATE_PRESETS,
  PRICE_OPTIONS,
  RADIUS_OPTIONS,
  TIME_OPTIONS,
  colors,
  radius,
  rangeLabel,
} from "@third-space/shared";
import { useApp } from "@/lib/context";
import { CategoryIcon, Icon, Pill, T, tap, type IconName } from "./ui";

type Tab = "what" | "when" | "time" | "distance" | "price";
const TABS: { key: Tab; label: string; icon: IconName }[] = [
  { key: "what", label: "What", icon: "auto_awesome" },
  { key: "when", label: "When", icon: "calendar_month" },
  { key: "time", label: "Time", icon: "schedule" },
  { key: "distance", label: "Distance", icon: "near_me" },
  { key: "price", label: "Price", icon: "sell" },
];

/** Bottom sheet with a tab rail on the left, modelled on the filter sheet in AllEvents. */
export function FilterSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>("what");
  const dot: Record<Tab, boolean> = {
    what: state.categories.length > 0,
    when: !!state.range,
    time: state.times.length > 0,
    distance: !!state.origin,
    price: state.price !== "any",
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Close filters" />
      <View style={[s.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <View style={s.grabber} />
        <View style={s.header}>
          <T style={s.title}>Filters</T>
          <Pressable onPress={() => { tap(); dispatch({ type: "clearFilters" }); }} hitSlop={8}>
            <T style={s.muted}>Clear all</T>
          </Pressable>
        </View>

        <View style={s.body}>
          <View style={s.rail}>
            {TABS.map((t) => (
              <Pressable
                key={t.key}
                onPress={() => { tap(); setTab(t.key); }}
                style={[s.railItem, tab === t.key && s.railItemOn]}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === t.key }}
              >
                <Icon name={t.icon} size={22} filled={tab === t.key} color={tab === t.key ? colors.paper : colors.paperMuted} />
                <T style={[s.railLabel, tab !== t.key && s.muted]}>{t.label}</T>
                {dot[t.key] && <View style={s.dot} />}
              </Pressable>
            ))}
          </View>

          <View style={s.content} key={tab}>
            {tab === "what" &&
              CATEGORIES.map((c, i) => (
                <Animated.View key={c} entering={FadeInRight.delay(i * 35).springify()}>
                  <Pill
                    label={CATEGORY_META[c].label}
                    icon={<CategoryIcon category={c} />}
                    on={state.categories.includes(c)}
                    accentColor={CATEGORY_META[c].color}
                    onPress={() => dispatch({ type: "toggleCategory", category: c })}
                  />
                </Animated.View>
              ))}

            {tab === "when" && (
              <>
                {DATE_PRESETS.map((p, i) => (
                  <Animated.View key={p.key} entering={FadeInRight.delay(i * 35).springify()}>
                    <Pill label={p.label} on={state.rangePreset === p.key} onPress={() => dispatch({ type: "applyPreset", preset: p.key })} />
                  </Animated.View>
                ))}
                <Pressable
                  style={s.link}
                  onPress={() => {
                    if (!state.rangeMode) dispatch({ type: "toggleRangeMode" });
                    onClose();
                  }}
                >
                  <Icon name="calendar_month" size={16} color={colors.cerulean} />
                  <T style={{ color: colors.cerulean }}>
                    {state.range && !state.rangePreset ? `${rangeLabel(state.range)} · change` : "Pick dates on the calendar"}
                  </T>
                </Pressable>
              </>
            )}

            {tab === "time" && (
              <View style={s.tiles}>
                {TIME_OPTIONS.map((o, i) => {
                  const on = state.times.includes(o.key);
                  return (
                    <Animated.View key={o.key} entering={FadeInRight.delay(i * 35).springify()} style={{ width: "48%" }}>
                      <Pressable
                        onPress={() => { tap(); dispatch({ type: "toggleTime", time: o.key }); }}
                        style={[s.tile, on && s.tileOn]}
                        accessibilityState={{ selected: on }}
                      >
                        <Icon name={o.icon} size={24} filled={on} color={on ? colors.cerulean : colors.paperMuted} />
                        <T style={{ fontWeight: "700" }}>{o.label}</T>
                        <T style={[s.muted, { fontSize: 11 }]}>{o.hint}</T>
                      </Pressable>
                    </Animated.View>
                  );
                })}
              </View>
            )}

            {tab === "distance" && (
              <>
                {!state.origin && <T style={[s.muted, { marginBottom: 6 }]}>Add an address or use your location to filter by distance.</T>}
                {RADIUS_OPTIONS.map((r, i) => (
                  <Animated.View key={r} entering={FadeInRight.delay(i * 35).springify()}>
                    <Pill
                      label={`Within ${r} miles`}
                      on={!!state.origin && state.radiusMi === r}
                      disabled={!state.origin}
                      style={!state.origin && { opacity: 0.4 }}
                      onPress={() => dispatch({ type: "setRadius", radiusMi: r })}
                    />
                  </Animated.View>
                ))}
              </>
            )}

            {tab === "price" &&
              PRICE_OPTIONS.map((p, i) => (
                <Animated.View key={p.key} entering={FadeInRight.delay(i * 35).springify()}>
                  <Pill label={p.label} on={state.price === p.key} onPress={() => dispatch({ type: "setPrice", price: p.key })} />
                </Animated.View>
              ))}
          </View>
        </View>

        <Pressable onPress={onClose} style={({ pressed }) => [s.cta, pressed && { opacity: 0.85 }]}>
          <T style={s.ctaText}>Show results</T>
        </Pressable>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(10,17,40,0.6)" },
  sheet: {
    backgroundColor: colors.deepNavy,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: 16,
    paddingTop: 8,
    minHeight: "58%",
  },
  grabber: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.paperFaint, marginBottom: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  title: { fontSize: 20, fontWeight: "700" },
  muted: { color: colors.paperMuted },
  body: { flex: 1, flexDirection: "row", gap: 14 },
  rail: { width: 84, gap: 4, borderRightWidth: 1, borderRightColor: colors.paperFaint, paddingRight: 8 },
  railItem: { alignItems: "center", gap: 4, paddingVertical: 10, borderRadius: radius.md },
  railItemOn: { backgroundColor: colors.yaleBlue },
  railLabel: { fontSize: 12 },
  dot: { position: "absolute", top: 8, right: 14, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.cerulean },
  content: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignContent: "flex-start", gap: 8 },
  link: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, width: "100%" },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8, width: "100%" },
  tile: {
    alignItems: "center",
    gap: 4,
    paddingVertical: 16,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.paperFaint,
  },
  tileOn: { borderColor: colors.cerulean, backgroundColor: "rgba(18,130,162,0.15)" },
  cta: { marginTop: 12, backgroundColor: colors.paper, borderRadius: radius.pill, paddingVertical: 14, alignItems: "center" },
  ctaText: { color: colors.prussianBlue, fontWeight: "700", fontSize: 16 },
});
