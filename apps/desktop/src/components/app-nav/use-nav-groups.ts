"use client";

import {
  useRetailkuMappingIssues,
  useRetailkuPaymentAccounts,
  useRetailkuSettings,
} from "@/shared/retailku";
import { assetsNavGroup, dataNavGroup, retailkuNavGroup, type NavGroup } from "./nav-config";

/**
 * Grup menu dropdown + badge Retailku. Logika Retailku dipindah apa
 * adanya dari sidebar lama:
 * - prefetch akun pembayaran Retailku (best-effort, non-blocking) supaya
 *   halaman mapping langsung punya data segar;
 * - badge jumlah mapping yang akunnya sudah dinonaktifkan sebagai payment
 *   method (deteksi dini, lihat "Stabilitas retailku_account_id" di
 *   retailku-account-mapping.md).
 */
export function useNavGroups(): { groups: NavGroup[]; retailkuIssueCount: number } {
  const { data: retailkuSettings } = useRetailkuSettings();
  const isRetailkuConnected = !!retailkuSettings?.mcpUrl && !!retailkuSettings?.apiKey;

  useRetailkuPaymentAccounts();
  const { deactivatedMappings } = useRetailkuMappingIssues();

  const groups = isRetailkuConnected
    ? [assetsNavGroup, dataNavGroup, retailkuNavGroup]
    : [assetsNavGroup, dataNavGroup];

  return { groups, retailkuIssueCount: deactivatedMappings.length };
}
