import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, SlideInLeft, SlideInRight } from "react-native-reanimated";
import {
  CATEGORY_META,
  WEEKDAY_INITIALS,
  buildMonthGrid,
  colors,
  fromISODate,
  isInRange,
  isSameMonth,
  todayISO,
  type SummaryResponse,
} from "@third-space/shared";
import { useApp } from "@/lib/context";
import { T, tap } from "./ui";

/**
 * Month grid. Phone cells are too small for titles, so each day shows up to three
 * category dots and a count; the titles appear in the preview list under the calendar.
 */
export function CalendarGrid({
  summary,
  direction,
  onOpenDay,
}: {
  summary: SummaryResponse | undefined;
  direction: 1 | -1;
  onOpenDay: (day: string) => void;
}) {
  const { state, dispatch } = useApp();
  const grid = buildMonthGrid(state.year, state.month);
  const today = todayISO();

  return (
    <View>
      <View style={s.weekdays}>
        {WEEKDAY_INITIALS.map((d, i) => (
          <T key={i} style={s.weekday}>
            {d}
          </T>
        ))}
      </View>
      <Animated.View
        key={`${state.year}-${state.month}`}
        entering={(direction > 0 ? SlideInRight : SlideInLeft).duration(220)}
      >
        {grid.map((week) => (
          <View key={week[0]} style={s.week}>
            {week.map((day) => {
              const sum = summary?.days[day];
              const inMonth = isSameMonth(day, state.year, state.month);
              const inRange = isInRange(day, state.range);
              const edge = !!state.range && (day === state.range.start || day === state.range.end);
              const dim = !inMonth || (!!state.range && !inRange);
              return (
                <Pressable
                  key={day}
                  onPress={() => {
                    tap();
                    if (state.rangeMode) dispatch({ type: "tapDay", day });
                    else onOpenDay(day);
                  }}
                  accessibilityLabel={`${fromISODate(day).toDateString()}${sum ? `, ${sum.total} events` : ""}`}
                  style={({ pressed }) => [
                    s.cell,
                    inRange && s.inRange,
                    edge && s.edge,
                    dim && { opacity: 0.35 },
                    pressed && { transform: [{ scale: 0.94 }] },
                  ]}
                >
                  <View style={[s.num, day === today && s.today]}>
                    <T style={[s.numText, day < today && { color: colors.paperMuted }]}>{fromISODate(day).getDate()}</T>
                  </View>
                  {sum && (
                    <Animated.View entering={FadeIn} style={s.dots}>
                      {sum.preview.map((p) => (
                        <View key={p.id} style={[s.dot, { backgroundColor: CATEGORY_META[p.category].color }]} />
                      ))}
                    </Animated.View>
                  )}
                  {sum && <T style={s.count}>{sum.total}</T>}
                </Pressable>
              );
            })}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  weekdays: { flexDirection: "row", marginBottom: 6 },
  weekday: { flex: 1, textAlign: "center", fontSize: 11, color: colors.paperMuted, letterSpacing: 1 },
  week: { flexDirection: "row", gap: 4, marginBottom: 4 },
  cell: {
    flex: 1,
    aspectRatio: 0.8,
    borderRadius: 12,
    backgroundColor: "rgba(254,252,251,0.04)",
    alignItems: "center",
    paddingTop: 4,
    gap: 3,
  },
  inRange: { backgroundColor: "rgba(3,64,120,0.65)" },
  edge: { borderWidth: 2, borderColor: colors.cerulean },
  num: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  today: { backgroundColor: colors.cerulean },
  numText: { fontSize: 13 },
  dots: { flexDirection: "row", gap: 2 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  count: { fontSize: 10, color: colors.paperMuted },
});
