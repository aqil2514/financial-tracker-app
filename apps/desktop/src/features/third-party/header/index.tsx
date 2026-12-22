"use client";

import { ArrowLeftRight, Plus } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { useThirdPartyDialog } from "../dialog";

export function ThirdPartyHeader() {
  const { openDialog } = useThirdPartyDialog();

  return (
    <PageHeader
      title="Dana pihak ketiga"
      description="Uang milik orang lain yang tersimpan di akun Anda"
      actions={
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => openDialog("record")}>
            <Plus className="size-4" />
            Catat titip / ambil
          </Button>
          <Button variant="outline" onClick={() => openDialog("transfer")}>
            <ArrowLeftRight className="size-4" />
            Pindahkan
          </Button>
          <Button variant="outline" onClick={() => openDialog("create-account")}>
            Tambah akun
          </Button>
        </div>
      }
    />
  );
}
