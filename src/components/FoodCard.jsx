import { Button } from "./Buttons";

import { Plus, Minus, Trash2 } from "lucide-preact";

const formatMoney = (value) =>
  value != null && !Number.isNaN(Number(value))
    ? `RM${Number(value).toFixed(2)}`
    : null;

export function FoodCard({
  name,
  description,
  image,
  price,
  subtotal,
  category,
  available = true,
  quantity = 0,
  busy = false,
  onIncrement,
  onDecrement,
  onRemove,
}) {
  const formattedPrice = formatMoney(price);
  const formattedSubtotal = formatMoney(subtotal);

  return (
    <div class="bg-bg border-ui-3 flex flex-row overflow-hidden rounded-2xl border">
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
          {!available && <p class="text-re text-sm">Unavailable</p>}
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="min-w-0">
            {formattedSubtotal ? (
              <div class="flex flex-wrap items-baseline gap-x-2">
                <span class="text-sm font-semibold tabular-nums">
                  {formattedSubtotal}
                </span>
                {formattedPrice && (
                  <span class="text-tx-2 text-xs tabular-nums">
                    {formattedPrice} each
                  </span>
                )}
              </div>
            ) : (
              formattedPrice && (
                <span class="text-sm font-semibold tabular-nums">
                  {formattedPrice}
                </span>
              )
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
                <span class="min-w-4 text-center text-sm font-medium tabular-nums">
                  {quantity}
                </span>
              </>
            )}
            <Button
              variant="secondary"
              class="h-8 w-8 p-0"
              disabled={busy || !available}
              onClick={onIncrement}
              aria-label={`Add one ${name || "item"}`}
            >
              <Plus size={16} />
            </Button>
            {onRemove && (
              <Button
                variant="secondary"
                class="text-re h-8 w-8 p-0"
                disabled={busy}
                onClick={onRemove}
                aria-label={`Remove ${name || "item"} from cart`}
              >
                <Trash2 size={16} />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
