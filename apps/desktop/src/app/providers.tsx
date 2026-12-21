"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NuqsAdapter } from "nuqs/adapters/next/app";

import { useAutoUpdateCheck } from "@/shared/app-update/use-auto-update-check";
import { useAutoPullSync } from "@/shared/cloud-sync/use-pull-sync";

function CloudSyncBootstrap() {
  useAutoPullSync();
  useAutoUpdateCheck();
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <NuqsAdapter>
      <QueryClientProvider client={queryClient}>
        <CloudSyncBootstrap />
        {children}
      </QueryClientProvider>
    </NuqsAdapter>
  );
}
