export function RestaurantCard({
  name,
  image,
  priceRange,
  category,
  onSelect,
}) {
  return (
    <article
      onClick={onSelect}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={(e) => {
        if (onSelect && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelect();
        }
      }}
      class="group card flex h-full cursor-pointer flex-col justify-between overflow-hidden transition hover:-translate-y-0.5"
    >
      {/* Top Section: Rounded Image + Name + Price Range */}
      <div class="relative aspect-square w-full overflow-hidden">
        {image ? (
          <img
            src={image}
            alt={name || "Restaurant photo"}
            class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div class="text-tx flex h-full w-full items-center justify-center text-sm font-medium">
            No image
          </div>
        )}
        {category && (
          <span class="text-tx bg-bg border-ui-3 absolute top-3 left-3 rounded-full border px-3 py-1 text-xs font-semibold">
            {category}
          </span>
        )}
      </div>

      <div class="m-4">
        <h3 class="text-tx text-lg leading-snug font-semibold">{name}</h3>
        <p class="text-tx mt-1 text-sm font-medium">{priceRange}</p>
      </div>
    </article>
  );
}
