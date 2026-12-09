import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import Animated, { FadeIn, FadeInRight, LinearTransition } from "react-native-reanimated";
import {
  CATEGORY_META,
  colors,
  formatMiles,
  formatPrice,
  radius,
  sourceDomain,
  timeLabel,
  type EventItem,
} from "@third-space/shared";
import { CategoryIcon, Icon, T, tap } from "./ui";

type Props = {
  event: EventItem;
  index?: number;
  selected: boolean;
  saved: boolean;
  onPress: () => void;
  onToggleSave: () => void;
};

export function EventCard({ event: e, index = 0, selected, saved, onPress, onToggleSave }: Props) {
  const meta = CATEGORY_META[e.category];
  const price = formatPrice(e);
  const miles = formatMiles(e.distanceMi);
  const [imgFailed, setImgFailed] = useState(false);

  // In-app browser: users see the source page and come straight back with one tap.
  const openSource = () => {
    tap();
    WebBrowser.openBrowserAsync(e.sourceUrl, {
      toolbarColor: colors.deepNavy,
      controlsColor: colors.cerulean,
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
    }).catch(() => {});
  };

  return (
    <Animated.View
      entering={FadeInRight.delay(Math.min(index, 10) * 35).springify()}
      layout={LinearTransition.springify()}
      style={[s.card, selected && s.cardOn]}
    >
      <View style={[s.accent, { backgroundColor: meta.color }]} />
      <View style={s.row}>
        <Pressable style={s.main} onPress={() => { tap(); onPress(); }} accessibilityState={{ expanded: selected }}>
          <View style={s.thumb}>
            {e.imageUrl && !imgFailed ? (
              <Image source={{ uri: e.imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} onError={() => setImgFailed(true)} />
            ) : (
              <CategoryIcon category={e.category} size={26} />
            )}
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={s.kicker}>
              <CategoryIcon category={e.category} size={12} />
              <T style={[s.kickerText, { color: meta.color }]}>{meta.label.toUpperCase()}</T>
            </View>
            <T style={s.title} numberOfLines={2}>
              {e.title}
            </T>
            <T style={s.meta} numberOfLines={1}>
              {timeLabel(e.startsAt)} · {e.venue.name}
              {miles ? ` · ${miles}` : ""}
            </T>
          </View>
        </Pressable>
        <View style={s.side}>
          <Pressable onPress={() => { tap(); onToggleSave(); }} hitSlop={10} accessibilityLabel={saved ? "Remove from My events" : "Save to My events"}>
            <Icon name="favorite" filled={saved} size={22} color={saved ? colors.cerulean : colors.paperMuted} />
          </Pressable>
          {price && (
            <View style={[s.price, e.isFree && { backgroundColor: "rgba(52,211,153,0.15)" }]}>
              <T style={[s.priceText, e.isFree && { color: "#6ee7b7" }]}>{price}</T>
            </View>
          )}
        </View>
      </View>

      {selected && (
        <Animated.View entering={FadeIn.duration(200)} style={s.details}>
          {!!e.shortDescription && <T style={s.desc}>{e.shortDescription}</T>}
          <View style={s.addr}>
            <Icon name="location_on" size={15} color={colors.paperMuted} />
            <T style={s.meta}>{[e.venue.address, e.venue.city].filter(Boolean).join(", ")}</T>
          </View>
          <Pressable onPress={openSource} style={({ pressed }) => [s.cta, pressed && { opacity: 0.85 }]}>
            <T style={s.ctaText}>Tickets & info on {sourceDomain(e.sourceUrl)}</T>
            <Icon name="open_in_new" size={16} />
          </Pressable>
        </Animated.View>
      )}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: "rgba(254,252,251,0.05)", borderRadius: radius.md, overflow: "hidden", marginBottom: 10 },
  cardOn: { backgroundColor: "rgba(3,64,120,0.75)", borderWidth: 1, borderColor: colors.cerulean },
  accent: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4 },
  row: { flexDirection: "row", padding: 12, paddingLeft: 16, gap: 10 },
  main: { flex: 1, flexDirection: "row", gap: 12, minWidth: 0 },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: colors.prussianBlue,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  kicker: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 2 },
  kickerText: { fontSize: 10, letterSpacing: 1 },
  title: { fontWeight: "700", fontSize: 16 },
  meta: { color: colors.paperMuted, fontSize: 13, marginTop: 2 },
  side: { alignItems: "flex-end", justifyContent: "space-between" },
  price: { backgroundColor: colors.paperFaint, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  priceText: { fontSize: 12 },
  details: { paddingHorizontal: 16, paddingBottom: 14, gap: 10 },
  desc: { color: "rgba(254,252,251,0.8)", fontSize: 14, lineHeight: 20 },
  addr: { flexDirection: "row", gap: 6, alignItems: "center" },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.cerulean,
    borderRadius: 999,
    paddingVertical: 12,
  },
  ctaText: { fontWeight: "700" },
});
