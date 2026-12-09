import { useEffect } from "react";
import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { colors } from "@third-space/shared";
import { AppProviders } from "@/lib/context";

SplashScreen.preventAutoHideAsync().catch(() => {});

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.prussianBlue,
    card: colors.deepNavy,
    primary: colors.cerulean,
    text: colors.paper,
  },
};

export default function RootLayout() {
  // Material Symbols icon fonts (outlined + filled). Keep the splash screen up until they're
  // ready so icons never flash as blank boxes.
  // Required by file path (not the package index) so only these two weights get bundled.
  const [fontsLoaded, fontError] = useFonts({
    MaterialSymbols_400Regular: require("@expo-google-fonts/material-symbols/400Regular/MaterialSymbols_400Regular.ttf"),
    MaterialSymbols_400Regular_Filled: require("@expo-google-fonts/material-symbols/400Regular_Filled/MaterialSymbols_400Regular_Filled.ttf"),
  });
  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, fontError]);
  if (!fontsLoaded && !fontError) return null;

  return (
    <AppProviders>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.prussianBlue },
            animation: "slide_from_right",
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="day/[date]" options={{ animation: "fade_from_bottom" }} />
          <Stack.Screen name="my-events" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        </Stack>
      </ThemeProvider>
    </AppProviders>
  );
}
