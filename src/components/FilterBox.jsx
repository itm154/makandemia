import { useState } from "preact/hooks";

import { RotateCcw, Search } from "lucide-preact";

import { Button } from "./Buttons";
import { Checkbox } from "./Checkbox";
import { RadioGroup } from "./RadioGroup";
import { TextField } from "./TextField";

const SORT_OPTIONS = [
  { value: "relevance", label: "Relevance" },
  { value: "price", label: "Price" },
];

export const PRICE_BRACKETS = [
  { id: "under-10", label: "$", min: 0, max: 10 },
  { id: "10-20", label: "$$", min: 10, max: 20 },
  { id: "20-plus", label: "$$$", min: 20, max: Infinity },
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
    cat.toLowerCase().includes(categorySearch.toLowerCase()),
  );

  const hasActiveFilters =
    sortBy !== "relevance" ||
    selectedCategories.length > 0 ||
    selectedPriceBrackets.length > 0;

  return (
    <aside class="card flex max-h-[calc(100vh-2rem)] w-full flex-col gap-3 overflow-y-auto p-4">
      <div class="flex items-center justify-between">
        <h1 class="text-2xl font-bold">Filters</h1>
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
      <section class="flex flex-col gap-2">
        <h3 class="text-lg font-semibold">Sort by</h3>
        <RadioGroup
          name="sort-by"
          columns={1}
          options={SORT_OPTIONS}
          value={sortBy}
          onChange={(e) => onSortChange(e.currentTarget.value)}
        />
      </section>

      <hr class="border-ui-3" />

      {/* Category */}
      <section class="flex flex-col gap-2">
        <h3 class="text-lg font-semibold">Category</h3>

        <div class="relative">
          <Search
            size={15}
            class="text-tx-2 pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          />
          <TextField
            id="category-search"
            value={categorySearch}
            onInput={(e) => setCategorySearch(e.currentTarget.value)}
            placeholder="Search"
            class="pl-9"
          />
        </div>

        <div class="flex max-h-48 flex-col gap-2 overflow-y-auto pr-1">
          {visibleCategories.length > 0 ? (
            visibleCategories.map((cat) => (
              <Checkbox
                key={cat}
                id={`category-${cat}`}
                label={cat}
                checked={selectedCategories.includes(cat)}
                onChange={() => onToggleCategory(cat)}
              />
            ))
          ) : (
            <p class="text-tx-2 py-2 text-xs">No matching categories</p>
          )}
        </div>
      </section>

      <hr class="border-ui-3" />

      {/* Fixed Price Brackets */}
      <section class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Price</h3>
        <div class="grid grid-cols-3 gap-2">
          {PRICE_BRACKETS.map((bracket) => {
            const active = selectedPriceBrackets.includes(bracket.id);
            return (
              <Button
                key={bracket.id}
                type="button"
                variant={active ? "primary" : "secondary"}
                onClick={() => onTogglePriceBracket(bracket.id)}
                class="w-full"
              >
                {bracket.label}
              </Button>
            );
          })}
        </div>
      </section>
    </aside>
  );
}
