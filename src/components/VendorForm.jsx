import { useEffect, useState } from "preact/hooks";

import { Pencil, Trash } from "lucide-preact";

import { useAuth } from "../context/AuthContext";
import { useFormChanges } from "../hooks/useFormChanges";
import {
  createVendor,
  deleteVendor,
  fetchVendorByUserId,
  updateVendor,
  uploadVendorImage,
} from "../lib/vendors";

import { Button } from "./Buttons";
import { ConfirmModal } from "./ConfirmModal";
import { TextArea } from "./TextArea";
import { TextField } from "./TextField";

const EMPTY_VENDOR = { name: "", category: "", address: "", file: null };

export function VendorForm() {
  const { user } = useAuth();
  const [vendor, setVendor] = useState(null);
  const { values, changed, changes, hasChanges, setField, reset } =
    useFormChanges(EMPTY_VENDOR, { trim: ["name", "category", "address"] });
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function loadVendor() {
      try {
        const vendorInfo = await fetchVendorByUserId(user.id);
        if (cancelled) return;
        setVendor(vendorInfo);
        reset({
          name: vendorInfo?.name ?? "",
          category: vendorInfo?.category ?? "",
          address: vendorInfo?.address ?? "",
          file: null,
        });
      } catch (err) {
        if (!cancelled) setStatus(`Error: ${err.message}`);
      }
    }

    loadVendor();
    return () => {
      cancelled = true;
    };
  }, [user?.id, reset]);

  async function handleSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!user) {
      setStatus("Error: sign in first");
      return;
    }
    if (vendor && !hasChanges) return;

    setSaving(true);
    setStatus(vendor ? "Updating..." : "Saving...");

    try {
      const imageUrl = values.file
        ? await uploadVendorImage(user.id, values.file)
        : null;

      if (vendor) {
        const updates = {};
        if (changed.name) updates.name = changes.name;
        if (changed.category) updates.category = changes.category || null;
        if (changed.address) updates.address = changes.address || null;
        if (imageUrl) updates.images = imageUrl;

        const data = await updateVendor(vendor.id, updates);
        setVendor(data);
        reset({
          name: data.name ?? "",
          category: data.category ?? "",
          address: data.address ?? "",
          file: null,
        });
        setStatus("Restaurant updated.");
      } else {
        const data = await createVendor({
          userId: user.id,
          name: values.name,
          category: values.category,
          address: values.address,
          imageUrl,
        });
        setVendor(data);
        reset({
          name: data.name ?? "",
          category: data.category ?? "",
          address: data.address ?? "",
          file: null,
        });
        setStatus("Restaurant created.");
      }

      form.reset();
    } catch (err) {
      setStatus(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!vendor) return;
    setSaving(true);
    setStatus("Deleting...");

    try {
      await deleteVendor(vendor.id);
      setVendor(null);
      reset(EMPTY_VENDOR);
      setStatus("Restaurant deleted.");
      setConfirmDeleteOpen(false);
    } catch (err) {
      setStatus(`Error: ${err.message}`);
      setConfirmDeleteOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} class="flex flex-col gap-4">
      <h1 class="mt-4 text-3xl">My Restaurant</h1>
      <TextField
        required
        id="restaurantName"
        label="Name:"
        value={values.name}
        onInput={(e) => setField("name", e.currentTarget.value)}
      />
      <TextField
        id="restaurantCategory"
        label="Category:"
        value={values.category}
        onInput={(e) => setField("category", e.currentTarget.value)}
      />
      <TextArea
        id="restaurantAddress"
        label="Address:"
        value={values.address}
        onInput={(e) => setField("address", e.currentTarget.value)}
      />
      <TextField
        id="restaurantImage"
        type="file"
        label="Image:"
        accept="image/*"
        onChange={(e) => setField("file", e.currentTarget.files?.[0] ?? null)}
      />
      <div class="flex flex-col gap-2">
        <Button type="submit" disabled={saving || (vendor && !hasChanges)}>
          <Pencil />
          {vendor
            ? saving
              ? "Updating..."
              : "Update Restaurant"
            : saving
              ? "Creating..."
              : "Create My Restaurant"}
        </Button>
        {vendor && (
          <Button
            variant="destructive"
            type="button"
            disabled={saving}
            onClick={() => setConfirmDeleteOpen(true)}
          >
            <Trash />
            Delete Restaurant
          </Button>
        )}
      </div>
      {status && <p>{status}</p>}
      <ConfirmModal
        open={confirmDeleteOpen}
        title="Delete Restaurant"
        description={`Are you sure you want to permanently delete "${vendor?.name}"?`}
        confirmLabel="Delete"
        loadingLabel="Deleting..."
        confirmIcon={Trash}
        loading={saving}
        onConfirm={handleDelete}
        onClose={() => setConfirmDeleteOpen(false)}
      />
    </form>
  );
}
