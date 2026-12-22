"use client";

import { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";

import type { Category } from "@/lib/db";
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
import { useCategories } from "@/hooks/resources/use-categories";
import { getDb } from "@/lib/db";
import { useQuery } from "@tanstack/react-query";
import { useDeleteCategory } from "./use-delete-category";

function useTransactionCountByCategory(categoryId: string) {
  return useQuery({
    queryKey: ["categories", "transaction-count", categoryId],
    queryFn: async () => {
      const db = await getDb();
      const [{ count }] = await db.select<{ count: number }[]>(
        "SELECT COUNT(*) as count FROM transactions WHERE category_id = $1",
        [categoryId]
      );
      return count;
    },
  });
}

export function DeleteCategoryDialog({ category }: { category: Category }) {
  const [open, setOpen] = useState(false);
  const [childAction, setChildAction] = useState<RelationAction>("unassign");
  const [targetParentId, setTargetParentId] = useState<string | null>(null);
  const [transactionAction, setTransactionAction] = useState<RelationAction>("unassign");
  const [targetCategoryId, setTargetCategoryId] = useState<string | null>(null);

  const { data: categories } = useCategories();
  const { data: transactionCount } = useTransactionCountByCategory(category.id);
  const deleteCategory = useDeleteCategory();

  useEffect(() => {
    if (open) {
      setChildAction("unassign");
      setTargetParentId(null);
      setTransactionAction("unassign");
      setTargetCategoryId(null);
    }
  }, [open]);

  const children = useMemo(
    () => (categories ?? []).filter((c) => c.parent_id === category.id),
    [categories, category.id]
  );
  const otherCategoriesSameType = useMemo(
    () =>
      (categories ?? []).filter(
        (c) => c.id !== category.id && c.type === category.type
      ),
    [categories, category.id, category.type]
  );

  const hasChildren = children.length > 0;
  const hasTransactions = (transactionCount ?? 0) > 0;
  const hasAnyRelation = hasChildren || hasTransactions;

  const isTargetParentValid =
    targetParentId != null &&
    otherCategoriesSameType.some((c) => String(c.id) === targetParentId);
  const isTargetCategoryValid =
    targetCategoryId != null &&
    otherCategoriesSameType.some((c) => String(c.id) === targetCategoryId);

  function handleConfirm() {
    deleteCategory.mutate(
      {
        id: category.id,
        childAction: hasChildren ? childAction : undefined,
        targetParentId:
          hasChildren && childAction === "reassign" && isTargetParentValid
            ? (targetParentId ?? undefined)
            : undefined,
        transactionAction: hasTransactions ? transactionAction : undefined,
        targetCategoryId:
          hasTransactions && transactionAction === "reassign" && isTargetCategoryValid
            ? (targetCategoryId ?? undefined)
            : undefined,
      },
      { onSuccess: () => setOpen(false) }
    );
  }

  const canConfirm =
    (!hasChildren || childAction === "unassign" || (childAction === "reassign" && isTargetParentValid)) &&
    (!hasTransactions ||
      transactionAction === "unassign" ||
      (transactionAction === "reassign" && isTargetCategoryValid));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Hapus kategori" />}>
        <Trash2 className="text-destructive size-4" />
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hapus kategori &quot;{category.name}&quot;?</DialogTitle>
          <DialogDescription>
            {hasAnyRelation
              ? "Kategori ini masih terpakai. Pilih apa yang terjadi pada data terkait."
              : "Tindakan ini tidak bisa dibatalkan."}
          </DialogDescription>
        </DialogHeader>

        {hasChildren && (
          <RelationChoice
            label={`${children.length} sub-kategori`}
            unassignLabel="Jadikan mandiri"
            reassignLabel="Pindahkan ke induk lain"
            action={childAction}
            onActionChange={setChildAction}
            targetPlaceholder="Pilih kategori induk tujuan..."
            options={otherCategoriesSameType}
            targetId={targetParentId}
            onTargetChange={setTargetParentId}
          />
        )}

        {hasTransactions && (
          <RelationChoice
            label={`${transactionCount} transaksi`}
            unassignLabel="Lepas ke Tanpa kategori"
            reassignLabel="Pindahkan ke kategori lain"
            action={transactionAction}
            onActionChange={setTransactionAction}
            targetPlaceholder="Pilih kategori tujuan..."
            options={otherCategoriesSameType}
            targetId={targetCategoryId}
            onTargetChange={setTargetCategoryId}
          />
        )}

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => setOpen(false)}
            disabled={deleteCategory.isPending}
          >
            Batal
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={!canConfirm || deleteCategory.isPending}
          >
            {deleteCategory.isPending ? "Menghapus..." : "Hapus kategori"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
