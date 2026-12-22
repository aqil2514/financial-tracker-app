"use client";

import { useId, useState, type ReactNode } from "react";
import { Copy, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

async function copyToClipboard(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success("Disalin ke clipboard");
  } catch {
    toast.error("Gagal menyalin");
  }
}

/** Isian URL/token dengan tombol salin; `secret` menambah tombol lihat. */
export function SecretField({
  label,
  value,
  onChange,
  hint,
  placeholder,
  secret,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint: ReactNode;
  placeholder?: string;
  secret?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          type={secret && !revealed ? "password" : "text"}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          className="min-w-0 flex-1"
        />
        {secret && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`${revealed ? "Sembunyikan" : "Tampilkan"} ${label}`}
            onClick={() => setRevealed(!revealed)}
          >
            {revealed ? <EyeOff /> : <Eye />}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Salin ${label}`}
          disabled={!value}
          onClick={() => copyToClipboard(value)}
        >
          <Copy />
        </Button>
      </div>
      <p className="text-muted-foreground text-[13px]">{hint}</p>
    </div>
  );
}
