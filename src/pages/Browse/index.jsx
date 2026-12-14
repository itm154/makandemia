import { useState } from "preact/hooks";
import { Search } from "lucide-preact";
import { Button } from "../../components/Buttons";
import { TextField } from "../../components/TextField";
import { RestaurantCard } from "../../components/RestaurantCard";

const RESTAURANTS = [
  {
    id: 1,
    name: "Gerai Kak Ani",
    image:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTNrRxAoEx1iVfVZQQSut4Hboxvfl15Hbo21SAeLdDWVtjm2xJSCDFzVWCp&s=10",
    priceRange: "RM 8 – RM 18",
    distance: "1.2 km",
    category: "Nasi & Lauk",
  },
  {
    id: 2,
    name: "Depresso",
    image:
      "https://dynamic-media-cdn.tripadvisor.com/media/photo-o/17/2e/32/72/kedai-kopi-malaya.jpg?w=1200&h=1200&s=1",
    priceRange: "RM 6 – RM 16",
    distance: "450 m",
    category: "Cafe & Kopi",
  },
  {
    id: 3,
    name: "Dapur aumm sedap dho",
    image:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRAcjcku7Pt5QK_0ALrVMS-Q4lGYwV1bNiOFl841aGxDorRjqmzq9CuyN_k&s=10",
    priceRange: "RM 15 – RM 32",
    distance: "2.8 km",
    category: "Grilled",
  },
];

const CATEGORIES = ["All", "Nasi & Lauk", "Cafe & Kopi", "Grilled"];

export function Browse() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [selected, setSelected] = useState(null);

  const filteredRestaurants = RESTAURANTS.filter((r) => {
    const matchesCategory =
      activeCategory === "All" || r.category === activeCategory;
    const matchesQuery =
      r.name.toLowerCase().includes(query.toLowerCase()) ||
      r.category.toLowerCase().includes(query.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  return (
    <div class="flex flex-col gap-6">
      <div class="flex flex-col gap-1">
        <h1 class="text-2xl font-bold">Browse Restaurants</h1>
        <p class="text-sm text-neutral-600">
          Pick a place to view menu items and order.
        </p>
      </div>

      {/* Search & Category Filters */}
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div class="w-full sm:max-w-xs">
          <TextField
            id="restaurant-search"
            label="Search:"
            type="text"
            value={query}
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
        </div>

        <div class="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <Button
              key={cat}
              variant={activeCategory === cat ? "primary" : "secondary"}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {/* Restaurant Card Grid */}
      {filteredRestaurants.length > 0 ? (
        <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
        <div class="flex items-center gap-2 rounded-2xl border border-neutral-200 p-6 text-sm text-neutral-600">
          <Search class="h-4 w-4" />
          <span>No restaurants match your filter.</span>
        </div>
      )}

      {selected && (
        <div class="rounded-2xl border border-neutral-300 bg-neutral-50 p-4 text-sm">
          Selected: <strong>{selected.name}</strong> ({selected.priceRange} •{" "}
          {selected.distance})
        </div>
      )}
    </div>
  );
}