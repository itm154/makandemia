import { useEffect, useMemo, useState } from "preact/hooks";
import { useLocation } from "preact-iso";

import { Search } from "lucide-preact";

import { FilterBox, PRICE_BRACKETS } from "../../components/FilterBox";
import { RestaurantCard } from "../../components/RestaurantCard";
import { TextField } from "../../components/TextField";
import { fetchVendors } from "../../lib/vendors";

export function Browse() {
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("relevance");
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedPriceBrackets, setSelectedPriceBrackets] = useState([]);

  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { route } = useLocation();

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchVendors();
        if (!cancelled) setRestaurants(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleCategory = (category) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category],
    );
  };

  const togglePriceBracket = (bracketId) => {
    setSelectedPriceBrackets((prev) =>
      prev.includes(bracketId)
        ? prev.filter((id) => id !== bracketId)
        : [...prev, bracketId],
    );
  };

  const resetFilters = () => {
    setSortBy("relevance");
    setSelectedCategories([]);
    setSelectedPriceBrackets([]);
  };

  const categories = useMemo(
    () => [...new Set(restaurants.map((r) => r.category).filter(Boolean))],
    [restaurants],
  );

  const filteredRestaurants = useMemo(() => {
    const filtered = restaurants.filter((r) => {
      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.includes(r.category);

      const avgPrice =
        typeof r.minPrice === "number" && typeof r.maxPrice === "number"
          ? (r.minPrice + r.maxPrice) / 2
          : null;

      const matchesPrice =
        selectedPriceBrackets.length === 0 ||
        (avgPrice !== null &&
          selectedPriceBrackets.some((bracketId) => {
            const bracket = PRICE_BRACKETS.find((b) => b.id === bracketId);
            return (
              bracket && avgPrice >= bracket.min && avgPrice <= bracket.max
            );
          }));

      const matchesQuery =
        r.name.toLowerCase().includes(query.toLowerCase()) ||
        (r.category?.toLowerCase().includes(query.toLowerCase()) ?? false);

      return matchesCategory && matchesPrice && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "price") {
        if (a.minPrice === null) return 1;
        if (b.minPrice === null) return -1;
        return a.minPrice - b.minPrice;
      }
      return 0;
    });
  }, [restaurants, query, sortBy, selectedCategories, selectedPriceBrackets]);

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-col items-start gap-4 lg:flex-row">
        <div class="w-full shrink-0 lg:sticky lg:top-4 lg:w-72">
          <FilterBox
            categories={categories}
            sortBy={sortBy}
            onSortChange={setSortBy}
            selectedCategories={selectedCategories}
            onToggleCategory={toggleCategory}
            selectedPriceBrackets={selectedPriceBrackets}
            onTogglePriceBracket={togglePriceBracket}
            onReset={resetFilters}
          />
        </div>

        <div class="flex min-w-0 flex-1 flex-col gap-4">
          <div class="relative">
            <Search
              size={15}
              class="text-tx-2 pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            />
            <TextField
              id="category-search"
              value={query}
              onInput={(e) => setQuery(e.currentTarget.value)}
              placeholder="Search"
              class="pl-8"
            />
          </div>

          {loading ? (
            <p class="text-tx-2 text-sm">Loading restaurants...</p>
          ) : error ? (
            <div class="border-ui-3 text-tx rounded-2xl border p-6 text-sm">
              Failed to load restaurants: {error}
            </div>
          ) : filteredRestaurants.length > 0 ? (
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRestaurants.map((restaurant) => (
                <RestaurantCard
                  key={restaurant.id}
                  name={restaurant.name}
                  image={restaurant.image}
                  priceRange={restaurant.priceRange}
                  category={restaurant.category ?? "Uncategorized"}
                  onSelect={() => route(`/restaurant/${restaurant.id}`)}
                />
              ))}
            </div>
          ) : (
            <div class="border-ui-3 text-tx flex items-center gap-2 rounded-2xl border p-6 text-sm">
              <Search class="h-4 w-4" />
              <span>No restaurants match your filter.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
