import { DeletePeriodDialog, EditPeriodDialog } from "./dialogs";
import { CategoryPeriodList } from "./list";

/** `CategoryPeriodDialogProvider` dipasang di halaman, karena tombol tambahnya
 * ada di header. */
export function CategoryPeriodSection() {
  return (
    <>
      <CategoryPeriodList />
      <EditPeriodDialog />
      <DeletePeriodDialog />
    </>
  );
}
