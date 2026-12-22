import { useEffect } from "preact/hooks";

import { X } from "lucide-preact";

import { Button } from "./Buttons";

export function Modal({
  open,
  title,
  onClose,
  disableClose = false,
  class: className = "",
  children,
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !disableClose) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, disableClose, onClose]);

  if (!open) return null;

  return (
    <div
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={() => !disableClose && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        class={`bg-bg-2 flex w-full max-w-md flex-col gap-4 rounded-4xl p-6 ${className}`}
      >
        <div class="flex items-center justify-between">
          {title && <h2 class="text-2xl font-semibold">{title}</h2>}
          <Button
            onClick={onClose}
            variant="secondary"
            type="button"
            disabled={disableClose}
          >
            <X />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
