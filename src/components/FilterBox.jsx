import { useState } from "preact/hooks";
import { Search, RotateCcw } from "lucide-preact";

const SORT_OPTIONS = [
  { id: "relevance", label: "Relevance" },
  { id: "distance", label: "Distance" },
  { id: "price", label: "Price" },
  { id: "rating", label: "Top Rated" },
];

export const PRICE_BRACKETS = [
  { id: "under-10", label: "Under RM 10", min: 0, max: 10 },
  { id: "10-20", label: "RM 10 – RM 20", min: 10, max: 20 },
  { id: "20-plus", label: "RM 20+", min: 20, max: Infinity },
];

export function FilterBox({
  categories = [],
  sortBy,
  onSortChange,
  selectedCategories,
  onToggleCategory,
  selectedPriceBrackets,
  onTogglePriceBracket,
  onReset,
}) {
  const [categorySearch, setCategorySearch] = useState("");

  const visibleCategories = categories.filter((cat) =>
    cat.toLowerCase().includes(categorySearch.toLowerCase())
  );

  const hasActiveFilters =
    sortBy !== "relevance" ||
    selectedCategories.length > 0 ||
    selectedPriceBrackets.length > 0;

  return (
    <aside class="bg-bg-2 border-ui-3 text-tx flex max-h-[calc(100vh-2rem)] w-full flex-col gap-5 overflow-y-auto rounded-4xl border p-5">
      <div class="flex items-center justify-between">
        <h2 class="text-xl font-bold">Filters</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            class="text-tx-2 hover:text-tx flex cursor-pointer items-center gap-1 text-xs font-medium transition"
          >
            <RotateCcw size={13} />
            Reset
          </button>
        )}
      </div>

      {/* Sort By */}
      <section class="bg-bg border-ui-3 flex flex-col gap-3 rounded-3xl border p-4">
        <h3 class="text-base font-semibold">Sort by</h3>
        <div class="flex flex-col gap-2.5">
          {SORT_OPTIONS.map((option) => (
            <label
              key={option.id}
              class="flex cursor-pointer items-center gap-2.5 text-sm font-medium select-none"
            >
              <input
                type="radio"
                name="sort-by"
                value={option.id}
                checked={sortBy === option.id}
                onChange={() => onSortChange(option.id)}
                class="accent-or h-4 w-4 cursor-pointer"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Category */}
      <section class="bg-bg border-ui-3 flex flex-col gap-3 rounded-3xl border p-4">
        <h3 class="text-base font-semibold">Category</h3>

        <div class="relative">
          <Search
            size={15}
            class="text-tx-2 pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          />
          <input
            type="text"
            value={categorySearch}
            onInput={(e) => setCategorySearch(e.currentTarget.value)}
            placeholder="Search"
            class="bg-bg-2 border-ui-3 text-tx placeholder:text-tx-3 focus:border-tx w-full rounded-xl border py-1.5 pr-3 pl-8 text-sm outline-none transition"
          />
        </div>

        <div class="flex max-h-48 flex-col gap-2.5 overflow-y-auto pr-1">
          {visibleCategories.length > 0 ? (
            visibleCategories.map((cat) => {
              const checked = selectedCategories.includes(cat);
              return (
                <label
                  key={cat}
                  class="flex cursor-pointer items-center gap-2.5 text-sm font-medium select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleCategory(cat)}
                    class="accent-or h-4 w-4 cursor-pointer rounded"
                  />
                  <span>{cat}</span>
                </label>
              );
            })
          ) : (
            <p class="text-tx-2 py-2 text-xs">No matching categories</p>
          )}
        </div>
      </section>

      {/* Fixed Price Brackets */}
      <section class="flex flex-col gap-2.5 px-1">
        <h3 class="text-base font-semibold">Price</h3>
        <div class="flex flex-col gap-2">
          {PRICE_BRACKETS.map((bracket) => {
            const active = selectedPriceBrackets.includes(bracket.id);
            return (
              <button
                key={bracket.id}
                type="button"
                onClick={() => onTogglePriceBracket(bracket.id)}
                class={`cursor-pointer rounded-2xl border px-3 py-2 text-left text-xs font-semibold tabular-nums transition ${
                  active
                    ? "bg-tx text-bg border-tx"
                    : "bg-bg border-ui-3 text-tx hover:bg-ui"
                }`}
              >
                {bracket.label}
              </button>
            );
          })}
        </div>
      </section>
    </aside>
  );
}