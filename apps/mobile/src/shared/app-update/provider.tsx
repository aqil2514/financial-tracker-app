import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Alert } from "react-native";
import { router, type Href } from "expo-router";
import {
  cleanUpDownloadedUpdate,
  downloadAndInstallUpdate,
  fetchAvailableUpdate,
  isSelfUpdateSupported,
  openUpdateInBrowser,
  type DownloadProgress,
} from "./native";
import type { AndroidUpdateManifest } from "./version";

export type AppUpdateState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "up-to-date" }
  | { status: "available"; update: AndroidUpdateManifest }
  | {
      status: "downloading";
      update: AndroidUpdateManifest;
      progress: DownloadProgress;
    }
  | { status: "installer-opened"; update: AndroidUpdateManifest }
  | { status: "error"; message: string; update: AndroidUpdateManifest | null };

type AppUpdateContextValue = {
  state: AppUpdateState;
  supported: boolean;
  checkNow: () => Promise<void>;
  install: () => Promise<void>;
};

const AppUpdateContext = createContext<AppUpdateContextValue | null>(null);

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function updateOf(state: AppUpdateState): AndroidUpdateManifest | null {
  return "update" in state ? state.update : null;
}

export function AppUpdateProvider({ children }: { children: ReactNode }) {
  const supported = isSelfUpdateSupported();
  const [state, setStateValue] = useState<AppUpdateState>({ status: "idle" });
  // Mirrors `state` so callbacks read the latest value without re-creating themselves.
  const stateRef = useRef<AppUpdateState>(state);
  const setState = useCallback((next: AppUpdateState) => {
    stateRef.current = next;
    setStateValue(next);
  }, []);

  const checkNow = useCallback(async () => {
    if (!supported) return;
    setState({ status: "checking" });
    try {
      const update = await fetchAvailableUpdate();
      setState(
        update ? { status: "available", update } : { status: "up-to-date" },
      );
    } catch (error) {
      setState({ status: "error", message: errorMessage(error), update: null });
    }
  }, [supported, setState]);

  const install = useCallback(async () => {
    const update = updateOf(stateRef.current);
    if (!supported || !update || stateRef.current.status === "downloading")
      return;

    setState({
      status: "downloading",
      update,
      progress: { downloaded: 0, total: null },
    });
    try {
      await downloadAndInstallUpdate(update, (progress) =>
        setState({ status: "downloading", update, progress }),
      );
      // Android shows its own install screen. If the user cancels there, they can tap again.
      setState({ status: "installer-opened", update });
    } catch (error) {
      setState({ status: "error", message: errorMessage(error), update });
      Alert.alert("Gagal memasang pembaruan", errorMessage(error), [
        { text: "Tutup", style: "cancel" },
        {
          text: "Unduh lewat browser",
          onPress: () =>
            void openUpdateInBrowser(update).catch(() => undefined),
        },
      ]);
    }
  }, [supported, setState]);

  // One quiet check per app launch. Never installs without the user saying yes.
  const hasCheckedRef = useRef(false);
  useEffect(() => {
    if (!supported || hasCheckedRef.current) return;
    hasCheckedRef.current = true;
    cleanUpDownloadedUpdate();

    (async () => {
      try {
        const update = await fetchAvailableUpdate();
        if (!update) {
          setState({ status: "up-to-date" });
          return;
        }
        setState({ status: "available", update });
        Alert.alert(
          `Versi ${update.version} tersedia`,
          "Unduh dan pasang pembaruan sekarang? Data di HP tetap aman.",
          [
            { text: "Nanti", style: "cancel" },
            {
              text: "Perbarui",
              onPress: () => {
                router.push("/settings" as Href);
                void install();
              },
            },
          ],
        );
      } catch (error) {
        // Offline at launch etc. is not worth a popup; Settings shows it on a manual check.
        console.warn("[app-update] gagal cek pembaruan:", error);
        setState({ status: "idle" });
      }
    })();
  }, [supported, install, setState]);

  const value = useMemo(
    () => ({ state, supported, checkNow, install }),
    [state, supported, checkNow, install],
  );
  return (
    <AppUpdateContext.Provider value={value}>
      {children}
    </AppUpdateContext.Provider>
  );
}

export function useAppUpdate(): AppUpdateContextValue {
  const value = useContext(AppUpdateContext);
  if (!value)
    throw new Error("useAppUpdate harus dipakai di dalam AppUpdateProvider.");
  return value;
}
