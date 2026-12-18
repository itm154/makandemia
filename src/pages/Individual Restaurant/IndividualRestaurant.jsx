import { useState, useMemo, useRef } from "preact/hooks";
import { ArrowLeft, Search, Star, MapPin, Plus } from "lucide-preact";
import { Button } from "../../components/Buttons";

const FALLBACK_MENU = [
  {
    section: "Gepuk",
    items: [
      {
        id: "gepuk-1",
        name: "Ayam Gepuk Original",
        price: 12.5,
        description: "Smashed crispy chicken with fiery sambal, tempeh, and tofu.",
        image:
          "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: "gepuk-2",
        name: "Ayam Gepuk Cheese",
        price: 14.0,
        description: "Crispy smashed chicken topped with melted cheese and sambal.",
        image:
          "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: "gepuk-3",
        name: "Daging Gepuk Pedas",
        price: 16.5,
        description: "Tender spiced beef pounded with aromatic chili paste.",
        image:
          "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
      },
    ],
  },
  {
    section: "Sides",
    items: [
      {
        id: "sides-1",
        name: "Tempeh & Tahu Goreng",
        price: 4.5,
        description: "Golden fried fermented soy and tofu slices.",
        image:
          "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: "sides-2",
        name: "Nasi Putih Panas",
        price: 2.5,
        description: "Steaming fragrant white rice.",
        image:
          "https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&w=800&q=80",
      },
    ],
  },
  {
    section: "Drinks",
    items: [
      {
        id: "drinks-1",
        name: "Teh O Ais Limau",
        price: 3.5,
        description: "Chilled black tea with fresh calamansi lime.",
        image:
          "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: "drinks-2",
        name: "Sirap Bandung Ais",
        price: 4.0,
        description: "Rose syrup drink swirled with evaporated milk and ice.",
        image:
          "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80",
      },
    ],
  },
];

export function IndividualRestaurant({ restaurant, onBack, onAddToCart }) {
  const [menuQuery, setMenuQuery] = useState("");
  const [activeSection, setActiveSection] = useState("");
  const sectionRefs = useRef({});

  const menuSections = useMemo(() => {
    const baseSections =
      restaurant?.menu && restaurant.menu.length > 0
        ? restaurant.menu
        : FALLBACK_MENU;

    const trimmed = menuQuery.trim().toLowerCase();
    if (!trimmed) return baseSections;

    return baseSections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter(
          (item) =>
            item.name.toLowerCase().includes(trimmed) ||
            item.description.toLowerCase().includes(trimmed)
        ),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [restaurant, menuQuery]);

  const jumpToSection = (sectionName) => {
    setActiveSection(sectionName);
    const el = sectionRefs.current[sectionName];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (!restaurant) {
    return (
      <div class="bg-bg-2 border-ui-3 flex flex-col items-start gap-4 rounded-4xl border p-6">
        <p class="text-tx text-sm">No restaurant selected.</p>
        {onBack && (
          <Button variant="secondary" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to Browse
          </Button>
        )}
      </div>
    );
  }

  return (
    <div class="flex flex-col gap-6">
      {onBack && (
        <div>
          <Button variant="secondary" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to Browse
          </Button>
        </div>
      )}

      {/* Restaurant Header */}
      <section class="bg-bg-2 border-ui-3 flex flex-col gap-5 rounded-4xl border p-5 sm:flex-row sm:items-center">
        <div class="border-ui-3 bg-bg aspect-square w-36 shrink-0 overflow-hidden rounded-3xl border sm:w-44">
          {restaurant.image ? (
            <img
              src={restaurant.image}
              alt={restaurant.name || "Restaurant image"}
              class="h-full w-full object-cover"
            />
          ) : (
            <div class="text-tx-2 flex h-full w-full items-center justify-center text-xs font-medium">
              Restaurant Image
            </div>
          )}
        </div>

        <div class="flex flex-col gap-2">
          <h1 class="text-tx font-serif text-2xl font-bold sm:text-3xl">
            {restaurant.name}
          </h1>
          <p class="text-tx-2 flex items-center gap-1.5 text-sm">
            <MapPin size={15} />
            <span>{restaurant.address || "Jalan SS2, Petaling Jaya"}</span>
          </p>
          <p class="text-tx flex items-center gap-1.5 text-sm font-medium tabular-nums">
            <Star size={15} class="text-ye" />
            <span>{restaurant.rating ?? "4.8"}</span>
            {restaurant.priceRange && (
              <span class="text-tx-2">• {restaurant.priceRange}</span>
            )}
          </p>
        </div>
      </section>

      {/* Search Menu + Section Jump Tabs */}
      <div class="bg-bg border-ui-3 sticky top-2 z-10 flex flex-col gap-3 rounded-3xl border p-3 md:flex-row md:items-center md:justify-between">
        <div class="relative w-full md:max-w-xs">
          <Search
            size={15}
            class="text-tx-2 pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          />
          <input
            type="text"
            value={menuQuery}
            onInput={(e) => setMenuQuery(e.currentTarget.value)}
            placeholder="Search menu"
            class="bg-bg-2 border-ui-3 text-tx placeholder:text-tx-3 focus:border-tx w-full rounded-xl border py-2 pr-3 pl-8 text-sm outline-none transition"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2 border-t border-ui-3 pt-2 md:border-t-0 md:pt-0">
          {menuSections.map((sec) => {
            const count =
              typeof sec.totalCount === "number"
                ? sec.totalCount
                : sec.items.length;
            const isActive = activeSection === sec.section;

            return (
              <button
                key={sec.section}
                type="button"
                onClick={() => jumpToSection(sec.section)}
                class={`cursor-pointer rounded-xl px-3 py-1.5 text-sm font-medium tabular-nums transition ${
                  isActive
                    ? "bg-tx text-bg"
                    : "text-tx hover:bg-ui"
                }`}
              >
                {sec.section}({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Menu Sections */}
      {menuSections.length > 0 ? (
        <div class="flex flex-col gap-8">
          {menuSections.map((sec) => (
            <section
              key={sec.section}
              ref={(el) => {
                sectionRefs.current[sec.section] = el;
              }}
              class="scroll-mt-24 flex flex-col gap-4"
            >
              <h2 class="text-tx font-serif text-xl font-bold">
                {sec.section}
              </h2>

              <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
                {sec.items.map((item) => (
                  <div
                    key={item.id}
                    class="bg-bg-2 border-ui-3 flex items-stretch justify-between gap-4 rounded-4xl border p-4"
                  >
                    <div class="flex min-w-0 flex-1 flex-col justify-between gap-2">
                      <div>
                        <h3 class="text-tx text-base font-semibold leading-snug">
                          {item.name}
                        </h3>
                        <p class="text-tx mt-0.5 text-sm font-semibold tabular-nums">
                          RM {Number(item.price).toFixed(2)}
                        </p>
                      </div>
                      <p class="text-tx-2 text-xs leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div class="border-ui-3 bg-bg relative aspect-square w-24 shrink-0 overflow-hidden rounded-3xl border sm:w-28">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          class="h-full w-full object-cover"
                        />
                      ) : (
                        <div class="text-tx-2 flex h-full w-full items-center justify-center text-xs">
                          Food img
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => onAddToCart?.(item, restaurant)}
                        aria-label={`Add ${item.name}`}
                        class="bg-bg text-tx border-ui-3 hover:bg-ui absolute right-2 bottom-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border shadow-xs transition"
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div class="bg-bg-2 border-ui-3 text-tx-2 rounded-3xl border p-6 text-sm">
          No menu items match "{menuQuery}".
        </div>
      )}
    </div>
  );
}