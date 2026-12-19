import { useEffect, useState } from "preact/hooks";
import {
  createVendor,
  deleteVendor,
  fetchVendorByUserId,
  updateVendor,
  uploadVendorImage,
} from "../lib/vendors";
import { useAuth } from "../context/AuthContext";

import { TextField } from "./TextField";
import { TextArea } from "./TextArea";
import { Button } from "./Buttons";

import { Pencil, Trash } from "lucide-preact";

export function VendorForm() {
  const { user } = useAuth();
  const [vendor, setVendor] = useState(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [address, setAddress] = useState("");
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function loadVendor() {
      try {
        const vendorInfo = await fetchVendorByUserId(user.id);
        if (cancelled) return;
        setVendor(vendorInfo);
        setName(vendorInfo?.name ?? "");
        setAddress(vendorInfo?.address ?? "");
        setCategory(vendorInfo?.category ?? "");
      } catch (err) {
        if (!cancelled) setStatus(`Error: ${err.message}`);
      }
    }

    loadVendor();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const nameChanged = name.trim() !== (vendor?.name ?? "");
  const categoryChanged = category.trim() !== (vendor?.category ?? "");
  const addressChanged = address.trim() !== (vendor?.address ?? "");
  const imageChanged = !!file;
  const hasChanges =
    nameChanged || categoryChanged || addressChanged || imageChanged;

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
      const imageUrl = file ? await uploadVendorImage(user.id, file) : null;

      if (vendor) {
        const updates = {};
        if (nameChanged) updates.name = name.trim();
        if (categoryChanged) updates.category = category.trim() || null;
        if (addressChanged) updates.address = address.trim() || null;
        if (imageUrl) updates.images = imageUrl;

        const data = await updateVendor(vendor.id, updates);
        setVendor(data);
        setName(data.name ?? "");
        setCategory(data.category ?? "");
        setAddress(data.address ?? "");
        setStatus("Restaurant updated.");
      } else {
        const data = await createVendor({
          userId: user.id,
          name,
          category,
          address,
          imageUrl,
        });
        setVendor(data);
        setName(data.name ?? "");
        setCategory(data.category ?? "");
        setAddress(data.address ?? "");
        setStatus("Restaurant created.");
      }

      setFile(null);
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
      setName("");
      setCategory("");
      setAddress("");
      setFile(null);
      setStatus("Restaurant deleted.");
    } catch (err) {
      setStatus(`Error: ${err.message}`);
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
        value={name}
        onInput={(e) => setName(e.currentTarget.value)}
      />
      <TextField
        id="restaurantCategory"
        label="Category:"
        value={category}
        onInput={(e) => setCategory(e.currentTarget.value)}
      />
      <TextArea
        id="restaurantAddress"
        label="Address:"
        value={address}
        onInput={(e) => setAddress(e.currentTarget.value)}
      />
      <TextField
        id="restaurantImage"
        type="file"
        label="Image:"
        accept="image/*"
        onChange={(e) => setFile(e.currentTarget.files?.[0] ?? null)}
      />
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
          onClick={handleDelete}
        >
          <Trash />
          Delete Restaurant
        </Button>
      )}
      {status && <p>{status}</p>}
    </form>
  );
}
