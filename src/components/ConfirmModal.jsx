import { X } from "lucide-preact";

import { Button } from "./Buttons";
import { Modal } from "./Modal";

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  loadingLabel = "Loading...",
  confirmVariant = "destructive",
  confirmIcon: ConfirmIcon = null,
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal open={open} title={title} onClose={onClose} disableClose={loading}>
      <p class="text-tx-2 text-sm">{description}</p>

      <div class="flex flex-row gap-2 pt-1">
        <Button
          variant={confirmVariant}
          type="button"
          disabled={loading}
          onClick={onConfirm}
        >
          {ConfirmIcon && <ConfirmIcon />}
          {loading ? loadingLabel : confirmLabel}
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
