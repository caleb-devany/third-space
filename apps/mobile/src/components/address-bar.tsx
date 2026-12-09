import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeInDown, FadeOutUp } from "react-native-reanimated";
import * as Location from "expo-location";
import { colors, isInServiceArea, radius, useGeocodeSearch } from "@third-space/shared";
import { useApp } from "@/lib/context";
import { Icon, T, tap } from "./ui";

const PLACEHOLDERS = [
  "Where are you? Enter an address",
  "Try “Harvard Square”",
  "Try “Davis Square, Somerville”",
  "Try “Seaport, Boston”",
];

export function AddressBar() {
  const { client, state, dispatch } = useApp();
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ph, setPh] = useState(0);
  const results = useGeocodeSearch(client, text);

  // Rotating example placeholder while the field is empty and idle.
  useEffect(() => {
    if (text || focused) return;
    const t = setInterval(() => setPh((n) => (n + 1) % PLACEHOLDERS.length), 3200);
    return () => clearInterval(t);
  }, [text, focused]);

  const locate = async () => {
    tap();
    setError(null);
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") throw new Error("Location permission is off. You can type an address instead.");
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      if (!isInServiceArea(p)) throw new Error("You're more than 50 miles from Boston. Try a Boston-area address.");
      const label = (await client.reverseGeocode(p).catch(() => null))?.label ?? "Your location";
      dispatch({ type: "setOrigin", origin: { ...p, label } });
      setText(label);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't get your location.");
    } finally {
      setLocating(false);
    }
  };

  const suggestions = results.data ?? [];
  const showList = focused && !state.origin && text.length >= 3 && suggestions.length > 0;

  return (
    <View style={{ zIndex: 10 }}>
      <View style={[s.bar, focused && { borderColor: colors.cerulean }]}>
        <Icon name={state.origin ? "location_on" : "search"} filled={!!state.origin} color={state.origin ? colors.cerulean : colors.paperMuted} />
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t);
            if (state.origin) dispatch({ type: "setOrigin", origin: null });
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder={PLACEHOLDERS[ph]}
          placeholderTextColor={colors.paperMuted}
          accessibilityLabel="Address"
          style={s.input}
          returnKeyType="search"
        />
        {!!text && (
          <Pressable
            onPress={() => {
              setText("");
              dispatch({ type: "setOrigin", origin: null });
            }}
            hitSlop={8}
            accessibilityLabel="Clear address"
          >
            <Icon name="cancel" color={colors.paperMuted} />
          </Pressable>
        )}
        <Pressable onPress={locate} style={s.locate} accessibilityLabel="Use my location">
          {locating ? <ActivityIndicator color={colors.paper} size="small" /> : <Icon name="my_location" />}
        </Pressable>
      </View>
      {!!error && <T style={s.error}>{error}</T>}
      {showList && (
        <Animated.View entering={FadeInDown.duration(160)} exiting={FadeOutUp.duration(120)} style={s.list}>
          {suggestions.map((r) => (
            <Pressable
              key={`${r.lat},${r.lng},${r.label}`}
              onPress={() => {
                tap();
                dispatch({ type: "setOrigin", origin: r });
                setText(r.label);
                setFocused(false);
              }}
              style={({ pressed }) => [s.row, pressed && { backgroundColor: colors.yaleBlue }]}
            >
              <Icon name="location_on" size={16} color={colors.paperMuted} />
              <T style={{ flex: 1 }} numberOfLines={1}>
                {r.label}
              </T>
            </Pressable>
          ))}
        </Animated.View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: "rgba(254,252,251,0.06)",
    borderWidth: 1,
    borderColor: colors.paperFaint,
  },
  input: { flex: 1, color: colors.paper, fontSize: 16, paddingVertical: 8 },
  locate: {
    backgroundColor: colors.cerulean,
    borderRadius: radius.pill,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  error: { color: "#fcd34d", fontSize: 13, marginTop: 6, marginLeft: 16 },
  list: {
    position: "absolute",
    top: 60,
    left: 0,
    right: 0,
    backgroundColor: colors.deepNavy,
    borderRadius: radius.lg,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.paperFaint,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: radius.md },
});
