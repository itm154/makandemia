import { Trash, X } from "lucide-preact";
import { Button } from "./Buttons";
import { Modal } from "./Modal";

export function ConfirmDeleteModal({
  open,
  title,
  description,
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal open={open} title={title} onClose={onClose} disableClose={loading}>
      <p class="text-tx-2 text-sm">{description}</p>

      <div class="flex flex-row gap-2 pt-1">
        <Button
          variant="destructive"
          type="button"
          disabled={loading}
          onClick={onConfirm}
        >
          <Trash />
          {loading ? "Deleting..." : "Delete"}
        </Button>
        <Button
          variant="secondary"
          type="button"
          disabled={loading}
          onClick={onClose}
        >
          <X />
          Cancel
        </Button>
      </div>
    </Modal>
  );
}
