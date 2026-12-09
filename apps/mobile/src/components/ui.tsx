import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, Text, type PressableProps, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { CATEGORY_META, colors, iconGlyph, radius, type Category, type IconName } from "@third-space/shared";

export type { IconName };

/**
 * Google Material Symbols (Outlined), the same set as the web app. The fonts are loaded in
 * app/_layout.tsx from @expo-google-fonts/material-symbols; names come from the shared
 * MATERIAL_SYMBOLS list (packages/shared/src/icons.ts).
 */
export const ICON_FONTS = { outlined: "MaterialSymbols_400Regular", filled: "MaterialSymbols_400Regular_Filled" } as const;

export function Icon({
  name,
  size = 20,
  color = colors.paper,
  filled = false,
}: {
  name: IconName;
  size?: number;
  color?: string;
  filled?: boolean;
}) {
  return (
    <Text
      accessible={false}
      allowFontScaling={false}
      style={{
        fontFamily: filled ? ICON_FONTS.filled : ICON_FONTS.outlined,
        fontSize: size,
        lineHeight: size,
        width: size,
        height: size,
        color,
        textAlign: "center",
        includeFontPadding: false,
      }}
    >
      {iconGlyph(name)}
    </Text>
  );
}

export function CategoryIcon({ category, size = 18 }: { category: Category; size?: number }) {
  const meta = CATEGORY_META[category];
  return <Icon name={meta.icon} size={size} color={meta.color} />;
}

export function T({ style, ...props }: React.ComponentProps<typeof Text>) {
  return <Text style={[styles.text, style]} {...props} />;
}

export function tap() {
  Haptics.selectionAsync().catch(() => {});
}

/** Rounded pill button used for chips, quick picks and toolbar buttons. */
export function Pill({
  on,
  label,
  icon,
  onPress,
  style,
  textStyle,
  accentColor,
  ...rest
}: {
  on?: boolean;
  label: string;
  icon?: React.ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accentColor?: string;
} & Omit<PressableProps, "style" | "onPress">) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.pill,
        on && { backgroundColor: accentColor ? `${accentColor}26` : colors.yaleBlue, borderColor: accentColor ?? colors.cerulean },
        pressed && { transform: [{ scale: 0.96 }] },
        style,
      ]}
      {...rest}
    >
      {icon}
      <T style={[styles.pillText, textStyle]}>{label}</T>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  text: { color: colors.paper, fontSize: 15 },
  muted: { color: colors.paperMuted },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.paperFaint,
    borderWidth: 1,
    borderColor: "transparent",
  },
  pillText: { fontSize: 14 },
});
