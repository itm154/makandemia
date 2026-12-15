import { useState, useMemo } from "preact/hooks";
import { Search } from "lucide-preact";
import { TextField } from "../../components/TextField";
import { RestaurantCard } from "../../components/RestaurantCard";
import { FilterBox, PRICE_BRACKETS } from "../../components/FilterBox";
import {IndividualRestaurant} from "../../components/IndividualRestaurant";

const RESTAURANTS = [
  {
    id: 1,
    name: "Gerai Kak Ani",
    image:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTNrRxAoEx1iVfVZQQSut4Hboxvfl15Hbo21SAeLdDWVtjm2xJSCDFzVWCp&s=10",
    priceRange: "RM 8 – RM 18",
    minPrice: 8,
    distance: "1.2 km",
    distanceKm: 1.2,
    rating: 4.7,
    category: "Nasi & Lauk",
  },
  {
    id: 2,
    name: "Depresso",
    image:
      "https://dynamic-media-cdn.tripadvisor.com/media/photo-o/17/2e/32/72/kedai-kopi-malaya.jpg?w=1200&h=1200&s=1",
    priceRange: "RM 6 – RM 16",
    minPrice: 6,
    distance: "450 m",
    distanceKm: 0.45,
    rating: 4.5,
    category: "Cafe & Kopi",
  },
  {
    id: 3,
    name: "Dapur aumm sedap dho",
    image:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRAcjcku7Pt5QK_0ALrVMS-Q4lGYwV1bNiOFl841aGxDorRjqmzq9CuyN_k&s=10",
    priceRange: "RM 15 – RM 32",
    minPrice: 15,
    distance: "2.8 km",
    distanceKm: 2.8,
    rating: 4.9,
    category: "Grilled",
  },
];

const CATEGORIES = ["Nasi & Lauk", "Cafe & Kopi", "Grilled"];

export function Browse() {
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("relevance");
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedPriceBrackets, setSelectedPriceBrackets] = useState([]);
  const [selected, setSelected] = useState(null);

  const toggleCategory = (category) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  };

  const togglePriceBracket = (bracketId) => {
    setSelectedPriceBrackets((prev) =>
      prev.includes(bracketId)
        ? prev.filter((id) => id !== bracketId)
        : [...prev, bracketId]
    );
  };

  const resetFilters = () => {
    setSortBy("relevance");
    setSelectedCategories([]);
    setSelectedPriceBrackets([]);
  };

  const filteredRestaurants = useMemo(() => {
    const filtered = RESTAURANTS.filter((r) => {
      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.includes(r.category);

      const matchesPrice =
        selectedPriceBrackets.length === 0 ||
        selectedPriceBrackets.some((bracketId) => {
          const bracket = PRICE_BRACKETS.find((b) => b.id === bracketId);
          const price = r.price ?? r.minPrice;
          return (
            bracket &&
            typeof price === "number" &&
            price >= bracket.min &&
            price <= bracket.max
          );
        });

      const matchesQuery =
        r.name.toLowerCase().includes(query.toLowerCase()) ||
        r.category.toLowerCase().includes(query.toLowerCase());

      return matchesCategory && matchesPrice && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "distance") return a.distanceKm - b.distanceKm;
      if (sortBy === "price") return a.minPrice - b.minPrice;
      if (sortBy === "rating") return b.rating - a.rating;
      return 0;
    });
  }, [query, sortBy, selectedCategories, selectedPriceBrackets]);

  if (selected) {
    return (
      <IndividualRestaurant
        restaurant={selected}
        onBack={() => setSelected(null)}
      />
    );
  }

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-1">
        <h1 class="text-2xl font-bold">Browse Restaurants</h1>
        <p class="text-tx-2 text-sm">
          Pick a place to view menu items and order.
        </p>
      </div>

      <div class="flex flex-col items-start gap-4 lg:flex-row">
        <div class="w-full shrink-0 lg:sticky lg:top-4 lg:w-72">
          <FilterBox
            categories={CATEGORIES}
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
          <div class="w-full sm:max-w-xs">
            <TextField
              id="restaurant-search"
              label="Search:"
              type="text"
              value={query}
              onInput={(e) => setQuery(e.currentTarget.value)}
            />
          </div>

          {filteredRestaurants.length > 0 ? (
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRestaurants.map((restaurant) => (
                <RestaurantCard
                  key={restaurant.id}
                  name={restaurant.name}
                  image={restaurant.image}
                  priceRange={restaurant.priceRange}
                  distance={restaurant.distance}
                  category={restaurant.category}
                  onSelect={() => setSelected(restaurant)}
                />
              ))}
            </div>
          ) : (
            <div class="border-ui-3 text-tx flex items-center gap-2 rounded-2xl border p-6 text-sm">
              <Search class="h-4 w-4" />
              <span>No restaurants match your filter.</span>
            </div>
          )}

          {selected && (
            <div class="bg-bg-2 border-ui-3 rounded-4xl border p-4 text-sm">
              Selected: <strong>{selected.name}</strong> ({selected.priceRange} •{" "}
              {selected.distance})
            </div>
          )}
        </div>
      </div>
    </div>
  );
}