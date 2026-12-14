export function RestaurantCard({
  name,
  image,
  priceRange,
  distance,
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
      class="group flex h-full cursor-pointer flex-col justify-between rounded-3xl border-2 border-neutral-900 bg-white p-5 text-black shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      {/* Top Section: Rounded Image + Name + Price Range */}
      <div>
        <div class="mb-5 aspect-square w-full overflow-hidden rounded-3xl border-2 border-neutral-900 bg-neutral-100">
          {image ? (
            <img
              src={image}
              alt={name || "Restaurant photo"}
              class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div class="flex h-full w-full items-center justify-center text-sm font-medium text-black">
              No image
            </div>
          )}
        </div>

        <h3 class="text-lg font-semibold leading-snug text-black">{name}</h3>
        <p class="mt-1 text-sm font-medium text-black">{priceRange}</p>
      </div>

      {/* Bottom Section: Distance (Left) & Category (Right) */}
      <div class="mt-8 flex items-center justify-between gap-2 pt-2 text-sm font-medium text-black">
        <span>{distance}</span>
        <span class="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-black">
          {category}
        </span>
      </div>
    </article>
  );
}