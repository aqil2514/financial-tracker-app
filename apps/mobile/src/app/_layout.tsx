import "react-native-get-random-values";

import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { AppDatabaseProvider } from "@/lib/database";
import { AppUpdateProvider } from "@/shared/app-update";
import { CloudSyncProvider } from "@/shared/cloud-sync";
import "../../global.css"

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
        <AppDatabaseProvider>
          <CloudSyncProvider>
            <AppUpdateProvider>
              <BottomSheetModalProvider>
                {/* Warna header tema Kantong Warna untuk semua layar tumpuk. */}
                <Stack
                  screenOptions={{
                    headerStyle: { backgroundColor: "#F2F1F8" },
                    headerTintColor: "#24223F",
                    headerTitleStyle: { fontWeight: "800" },
                    headerShadowVisible: false,
                    contentStyle: { backgroundColor: "#F2F1F8" },
                  }}
                >
                  <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                </Stack>
              </BottomSheetModalProvider>
            </AppUpdateProvider>
          </CloudSyncProvider>
        </AppDatabaseProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
