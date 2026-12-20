import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type PageHeaderProps = {
  title: ReactNode;
  actions?: ReactNode;
};

// Tema Kantong Warna: judul tebal di atas latar ungu muda, tanpa garis bawah.
export function PageHeader({ title, actions }: PageHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{ paddingTop: insets.top + 6 }}
      className="flex-row items-center justify-between bg-neutral-50 px-5 pb-3"
    >
      {typeof title === "string" ? (
        <Text className="text-[26px] font-extrabold text-neutral-900">{title}</Text>
      ) : (
        title
      )}
      {actions}
    </View>
  );
}
