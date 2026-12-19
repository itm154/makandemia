import { useEffect, useState } from "preact/hooks";
import { fetchVendorById } from "../../lib/vendors";
import { useLocation } from "preact-iso";

import { NotFound } from "../_404";

import { Button } from "../../components/Buttons";

import { ArrowLeft } from "lucide-preact";

export function Restaurant({ id }) {
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { route } = useLocation();

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchVendorById(id);
        if (!cancelled) setVendor(data);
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
  }, [id]);

  if (loading) return <p class="text-tx-2 text-sm">Loading...</p>;
  if (error || !vendor) return <NotFound />;

  const items = (vendor.food_items ?? []).filter((i) => i.is_available);

  return (
    <div class="mx-auto flex max-w-4xl flex-col gap-4">
      <div class="bg-bg-2 relative h-64 w-full overflow-hidden rounded-3xl">
        {vendor.images && (
          <img
            src={vendor.images}
            alt={vendor.name}
            class="h-full w-full object-cover"
          />
        )}
        <div class="from-bg-2/80 via-bg-2/30 pointer-events-none absolute inset-0 bg-linear-to-t to-transparent" />
        <Button
          variant="secondary"
          class="absolute top-4 left-4 w-fit"
          onClick={() => route("/")}
        >
          <ArrowLeft />
          Back to Browse
        </Button>
        <div class="text-tx absolute bottom-4 left-4 flex flex-col">
          <h1 class="text-2xl font-bold">{vendor.name}</h1>
          {vendor.address && <p class="text-sm">{vendor.address}</p>}
        </div>
        <span class="text-tx bg-bg border-ui-3 absolute right-4 bottom-4 rounded-full px-3 py-1 text-xs font-semibold">
          {vendor.category}
        </span>
      </div>

      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} class="border-ui-3 rounded-2xl border p-4">
            <h2 class="font-semibold">{item.name}</h2>
            {item.description && (
              <p class="text-tx-2 text-sm">{item.description}</p>
            )}
            <p class="mt-2 font-medium">${Number(item.price).toFixed(2)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
