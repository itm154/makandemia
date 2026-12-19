import { Button } from "./Buttons";

import { Plus, Minus } from "lucide-preact";

export function FoodCard({
  name,
  description,
  image,
  price,
  category,
  quantity = 0,
  busy = false,
  onIncrement,
  onDecrement,
}) {
  const formattedPrice =
    price != null && !Number.isNaN(Number(price))
      ? `RM${Number(price).toFixed(2)}`
      : null;

  return (
    <div class="border-ui-3 flex flex-row overflow-hidden rounded-2xl border">
      {image ? (
        <img
          class="min-h-32 w-32 shrink-0 self-stretch object-cover"
          src={image}
          alt={name || "Food photo"}
        />
      ) : (
        <div class="bg-bg-2 flex min-h-32 w-32 shrink-0 items-center justify-center self-stretch">
          <p class="text-tx-2 text-sm">No image</p>
        </div>
      )}
      <div class="flex min-w-0 flex-1 flex-col justify-between gap-2 p-4">
        <div class="min-w-0">
          <h2 class="truncate text-lg">{name}</h2>
          {description && (
            <p class="text-tx-2 line-clamp-2 text-sm">{description}</p>
          )}
        </div>
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            {formattedPrice && (
              <span class="text-sm font-semibold">{formattedPrice}</span>
            )}
          </div>
          <div class="flex shrink-0 items-center gap-2">
            {quantity > 0 && (
              <>
                <Button
                  variant="secondary"
                  class="h-8 w-8 p-0"
                  disabled={busy}
                  onClick={onDecrement}
                  aria-label={`Remove one ${name || "item"}`}
                >
                  <Minus size={16} />
                </Button>
                <span class="min-w-4 text-center text-sm font-medium">
                  {quantity}
                </span>
              </>
            )}
            <Button
              variant="secondary"
              class="h-8 w-8 p-0"
              disabled={busy}
              onClick={onIncrement}
              aria-label={`Add one ${name || "item"}`}
            >
              <Plus size={16} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
