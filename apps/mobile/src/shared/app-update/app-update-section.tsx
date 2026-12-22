import { Pressable, Text, View } from "react-native";
import { getInstalledVersion } from "./native";
import { useAppUpdate } from "./provider";
import { plainNotes } from "./version";

function megabytes(bytes: number) {
  return (bytes / (1024 * 1024)).toFixed(1);
}

function SectionButton({
  label,
  onPress,
  disabled,
  primary,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      className={`items-center rounded-md px-3 py-2.5 disabled:opacity-50 ${
        primary
          ? "bg-[#24223F] active:opacity-80"
          : "border border-neutral-300 active:bg-neutral-100"
      }`}
      onPress={onPress}
      disabled={disabled}
    >
      <Text
        className={primary ? "font-semibold text-white" : "text-neutral-900"}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Settings block: installed version, manual check, and download/install progress. */
export function AppUpdateSection() {
  const { state, supported, checkNow, install } = useAppUpdate();
  const installed = getInstalledVersion() ?? "-";
  const busy = state.status === "checking" || state.status === "downloading";
  const update = "update" in state ? state.update : null;

  return (
    <View className="gap-3">
      <Text className="text-lg font-semibold text-neutral-900">
        Pembaruan aplikasi
      </Text>
      <Text className="text-sm text-neutral-600">
        Versi terpasang: {installed}.{" "}
        {supported
          ? "Aplikasi mengecek versi baru setiap dibuka dan selalu bertanya dulu sebelum memasang."
          : "Pembaruan otomatis hanya aktif di APK rilis Android."}
      </Text>

      {state.status === "up-to-date" && (
        <Text className="text-sm text-neutral-900">Sudah versi terbaru.</Text>
      )}
      {update && state.status !== "downloading" && (
        <View className="gap-1 rounded-md bg-emerald-50 p-3">
          <Text className="font-medium text-emerald-800">
            Versi {update.version} tersedia
          </Text>
          {update.notes && (
            <Text className="text-xs text-emerald-900" numberOfLines={8}>
              {plainNotes(update.notes)}
            </Text>
          )}
        </View>
      )}
      {state.status === "downloading" && (
        <Text className="text-sm text-neutral-900">
          Mengunduh versi {state.update.version}...{" "}
          {megabytes(state.progress.downloaded)}
          {state.progress.total
            ? ` / ${megabytes(state.progress.total)}`
            : ""}{" "}
          MB
        </Text>
      )}
      {state.status === "installer-opened" && (
        <Text className="text-sm text-neutral-600">
          Layar pemasangan Android sudah dibuka. Kalau Android meminta izin
          &quot;Instal aplikasi tidak dikenal&quot;, izinkan untuk Kantong Warna
          lalu tekan Pasang lagi.
        </Text>
      )}
      {state.status === "error" && (
        <Text className="text-sm text-red-600">{state.message}</Text>
      )}

      {supported && (
        <View className="gap-2">
          {update && (
            <SectionButton
              primary
              label={
                state.status === "downloading"
                  ? "Mengunduh..."
                  : `Pasang versi ${update.version}`
              }
              onPress={() => void install()}
              disabled={busy}
            />
          )}
          <SectionButton
            label={
              state.status === "checking" ? "Memeriksa..." : "Periksa pembaruan"
            }
            onPress={() => void checkNow()}
            disabled={busy}
          />
        </View>
      )}
    </View>
  );
}
