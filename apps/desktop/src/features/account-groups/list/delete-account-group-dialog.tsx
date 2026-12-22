"use client";

import { useEffect, useMemo, useState } from "react";

import type { AccountGroup } from "@/lib/db";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RelationChoice, type RelationAction } from "@/components/relation-choice";
import { Trash2 } from "lucide-react";
import { useAccounts } from "@/hooks/resources/use-accounts";
import { useAccountGroups } from "@/hooks/resources/use-account-groups";
import { useDeleteAccountGroup } from "./use-delete-account-group";

export function DeleteAccountGroupDialog({ group }: { group: AccountGroup }) {
  const [open, setOpen] = useState(false);
  const [memberAction, setMemberAction] = useState<RelationAction>("unassign");
  const [targetGroupId, setTargetGroupId] = useState<string | null>(null);

  const { data: accounts } = useAccounts();
  const { data: groups } = useAccountGroups();
  const deleteGroup = useDeleteAccountGroup();

  useEffect(() => {
    if (open) {
      setMemberAction("unassign");
      setTargetGroupId(null);
    }
  }, [open]);

  const memberCount = useMemo(
    () => accounts?.filter((account) => account.group_id === group.id).length ?? 0,
    [accounts, group.id]
  );
  const otherGroups = useMemo(
    () => (groups ?? []).filter((g) => g.id !== group.id),
    [groups, group.id]
  );
  const isTargetGroupValid =
    targetGroupId != null && otherGroups.some((g) => String(g.id) === targetGroupId);

  function handleConfirm() {
    deleteGroup.mutate(
      {
        id: group.id,
        memberAction: memberCount > 0 ? memberAction : undefined,
        targetGroupId:
          memberCount > 0 && memberAction === "reassign" && isTargetGroupValid
            ? (targetGroupId ?? undefined)
            : undefined,
      },
      { onSuccess: () => setOpen(false) }
    );
  }

  const canConfirm =
    memberCount === 0 ||
    memberAction === "unassign" ||
    (memberAction === "reassign" && isTargetGroupValid);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Hapus grup" />}>
        <Trash2 className="text-destructive size-4" />
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hapus grup &quot;{group.name}&quot;?</DialogTitle>
          <DialogDescription>
            {memberCount === 0
              ? "Tindakan ini tidak bisa dibatalkan."
              : `Grup ini punya ${memberCount} akun. Akunnya tidak ikut terhapus.`}
          </DialogDescription>
        </DialogHeader>

        {memberCount > 0 && (
          <RelationChoice
            label="Akun-akun tersebut"
            unassignLabel="Lepas ke Tanpa grup"
            reassignLabel="Pindahkan ke grup lain"
            action={memberAction}
            onActionChange={setMemberAction}
            targetPlaceholder="Pilih grup tujuan..."
            options={otherGroups}
            targetId={targetGroupId}
            onTargetChange={setTargetGroupId}
          />
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={deleteGroup.isPending}>
            Batal
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={!canConfirm || deleteGroup.isPending}
          >
            {deleteGroup.isPending ? "Menghapus..." : "Hapus grup"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
