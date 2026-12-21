import { useEffect, useMemo, useState } from "preact/hooks";
import { deleteFoodItem, fetchVendorById } from "../../lib/vendors";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useToast } from "../../context/ToastContext";
import { useLocation } from "preact-iso";

import { NotFound } from "../_404";

import { Button } from "../../components/Buttons";
import { ConfirmModal } from "../../components/ConfirmModal";
import { TextField } from "../../components/TextField";

import { ArrowLeft, Search, Plus, Trash } from "lucide-preact";

import { FoodCard } from "../../components/FoodCard";
import { FoodItemModal } from "./FoodItemModal";

export function Restaurant({ id }) {
  const { user, role } = useAuth();
  const { showToast } = useToast();
  const {
    byItemId: cartByItem,
    busyItemId,
    error: cartError,
    increment,
    decrement,
  } = useCart();
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [deleting, setDeleting] = useState(false);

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

  const isOwner = Boolean(
    user && role === "vendor" && vendor?.user_id === user.id,
  );

  const filteredItems = useMemo(() => {
    const q = query.toLowerCase();
    const filtered = (vendor?.food_items ?? []).filter((item) => {
      if (!isOwner && !item.is_available) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.category?.toLowerCase().includes(q) ?? false) ||
        (item.description?.toLowerCase().includes(q) ?? false)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "price") {
        return Number(a.price) - Number(b.price);
      }
      return a.name.localeCompare(b.name);
    });
  }, [vendor, query, sortBy, isOwner]);

  if (loading) return <p class="text-tx-2 text-sm">Loading...</p>;
  if (error || !vendor) return <NotFound />;

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      await deleteFoodItem(deletingItem.id);
      setVendor((prev) => ({
        ...prev,
        food_items: (prev.food_items ?? []).filter(
          (i) => i.id !== deletingItem.id,
        ),
      }));
      showToast(`Deleted "${deletingItem.name}".`);
      setDeletingItem(null);
    } catch (err) {
      showToast(err.message || "Delete failed.", {
        variant: "error",
        duration: 4000,
      });
      setDeletingItem(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div class="mx-auto flex max-w-6xl flex-col gap-4">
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
        <div class="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4">
          <div class="text-tx flex min-w-0 flex-1 flex-col">
            <h1 class="text-2xl font-bold">{vendor.name}</h1>
            {vendor.address && <p class="text-sm">{vendor.address}</p>}
          </div>
          {vendor.category && (
            <span class="text-tx bg-bg border-ui-3 shrink-0 rounded-full px-3 py-1 text-xs font-semibold">
              {vendor.category}
            </span>
          )}
        </div>
      </div>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div class="relative min-w-0 flex-1">
          <Search
            size={15}
            class="text-tx-2 pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          />
          <TextField
            id="menu-search"
            value={query}
            onInput={(e) => setQuery(e.currentTarget.value)}
            placeholder="Search"
            class="pl-8"
          />
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <Button
            variant={sortBy === "name" ? "primary" : "secondary"}
            class="text-sm"
            onClick={() => setSortBy("name")}
          >
            Name
          </Button>
          <Button
            variant={sortBy === "price" ? "primary" : "secondary"}
            class="text-sm"
            onClick={() => setSortBy("price")}
          >
            Price
          </Button>
        </div>
      </div>

      {cartError && <p class="text-re text-sm">{cartError}</p>}

      {filteredItems.length > 0 || isOwner ? (
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {isOwner && (
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setFoodModalOpen(true);
              }}
              class="bg-bg border-ui-3 hover:border-gr flex flex-row overflow-hidden rounded-2xl border text-left transition-colors hover:cursor-pointer"
            >
              <div class="bg-bg-2 m-auto flex h-full min-h-32 w-32 shrink-0">
                <Plus class="m-auto" size={32} />
              </div>
              <div class="m-auto flex min-w-0 flex-1 flex-col justify-between p-4">
                <h1 class="text-xl select-none">Add more items</h1>
              </div>
            </button>
          )}
          {filteredItems.map((item) => (
            <FoodCard
              key={item.id}
              name={item.name}
              description={item.description}
              image={item.image}
              category={item.category}
              price={item.price}
              available={item.is_available}
              {...(isOwner
                ? {
                    onEdit: () => {
                      setEditingItem(item);
                      setFoodModalOpen(true);
                    },
                    onDelete: () => setDeletingItem(item),
                  }
                : {
                    quantity: cartByItem[item.id]?.quantity ?? 0,
                    busy: busyItemId === item.id,
                    onIncrement: () => increment(item.id),
                    onDecrement: () => decrement(item.id),
                  })}
            />
          ))}
        </div>
      ) : (
        <div class="border-ui-3 text-tx flex items-center gap-2 rounded-2xl border p-6 text-sm">
          <Search class="h-4 w-4" />
          <span>No items match your search.</span>
        </div>
      )}
      {isOwner && (
        <>
          <FoodItemModal
            open={foodModalOpen}
            item={editingItem}
            vendorId={vendor.id}
            userId={user.id}
            onClose={() => {
              setFoodModalOpen(false);
              setEditingItem(null);
            }}
            onSaved={(saved) =>
              setVendor((prev) => {
                const items = prev.food_items ?? [];
                const exists = items.some((i) => i.id === saved.id);
                return {
                  ...prev,
                  food_items: exists
                    ? items.map((i) => (i.id === saved.id ? saved : i))
                    : [...items, saved],
                };
              })
            }
          />
          <ConfirmModal
            open={Boolean(deletingItem)}
            title="Delete Food Item"
            description={`Are you sure you want to permanently delete "${deletingItem?.name}"?`}
            confirmLabel="Delete"
            loadingLabel="Deleting..."
            confirmIcon={Trash}
            loading={deleting}
            onConfirm={handleConfirmDelete}
            onClose={() => setDeletingItem(null)}
          />
        </>
      )}
    </div>
  );
}
