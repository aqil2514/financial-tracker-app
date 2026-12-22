"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type RelationAction = "unassign" | "reassign";

/** Pilihan nasib data terkait saat sesuatu dihapus: dilepas, atau dipindahkan
 * ke tujuan yang dipilih. */
export function RelationChoice({
  label,
  unassignLabel,
  reassignLabel,
  action,
  onActionChange,
  targetPlaceholder,
  options,
  targetId,
  onTargetChange,
}: {
  label: string;
  unassignLabel: string;
  reassignLabel: string;
  action: RelationAction;
  onActionChange: (action: RelationAction) => void;
  targetPlaceholder: string;
  options: { id: string; name: string }[];
  targetId: string | null;
  onTargetChange: (id: string | null) => void;
}) {
  const choices: { value: RelationAction; label: string }[] = [
    { value: "unassign", label: unassignLabel },
    { value: "reassign", label: reassignLabel },
  ];

  return (
    <div role="group" aria-label={label} className="space-y-2">
      <p className="text-sm font-bold">{label}</p>
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => (
          <button
            key={choice.value}
            type="button"
            aria-pressed={action === choice.value}
            disabled={choice.value === "reassign" && options.length === 0}
            onClick={() => onActionChange(choice.value)}
            className={cn(
              "focus-visible:ring-ring/50 min-h-12 flex-[1_1_160px] rounded-2xl border-2 px-3 text-sm font-bold outline-none focus-visible:ring-3 disabled:opacity-50",
              action === choice.value ? "border-primary bg-accent" : "border-border"
            )}
          >
            {choice.label}
          </button>
        ))}
      </div>
      {action === "reassign" && (
        <Select value={targetId ?? ""} onValueChange={onTargetChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder={targetPlaceholder}>
              {(value: string | null) => options.find((option) => option.id === value)?.name ?? targetPlaceholder}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
