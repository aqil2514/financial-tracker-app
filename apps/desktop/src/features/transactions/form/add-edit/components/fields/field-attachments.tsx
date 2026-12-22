import { AttachmentUploader } from "@/shared/attachments/attachment-uploader";
import { PendingAttachmentUploader } from "@/shared/attachments/pending-attachment-uploader";
import { useTransactionFormFields } from "../../context/transaction-form-fields-context";

export function FieldAttachments() {
  const { transactionId, pendingAttachments, onPendingAttachmentsChange, isPending } =
    useTransactionFormFields();

  if (transactionId != null) return <AttachmentUploader transactionId={transactionId} />;
  if (!onPendingAttachmentsChange) return null;

  return (
    <PendingAttachmentUploader
      pendingAttachments={pendingAttachments ?? []}
      onChange={onPendingAttachmentsChange}
      disabled={isPending}
    />
  );
}
