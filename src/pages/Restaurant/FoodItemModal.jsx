import { useEffect, useState } from "preact/hooks";

import { Plus, Save, X } from "lucide-preact";

import { Button } from "../../components/Buttons";
import { Checkbox } from "../../components/Checkbox";
import { Modal } from "../../components/Modal";
import { TextArea } from "../../components/TextArea";
import { TextField } from "../../components/TextField";
import { useToast } from "../../context/ToastContext";
import { useFormChanges } from "../../hooks/useFormChanges";
import {
  createFoodItem,
  updateFoodItem,
  uploadFoodImage,
} from "../../lib/vendors";

const EMPTY_ITEM = {
  name: "",
  category: "",
  description: "",
  price: "",
  isAvailable: true,
  file: null,
};

export function FoodItemModal({
  open,
  item = null,
  vendorId,
  userId,
  onClose,
  onSaved,
}) {
  const isEdit = Boolean(item);
  const { values, hasChanges, setField, reset } = useFormChanges(EMPTY_ITEM, {
    trim: ["name", "category", "description"],
    normalize: {
      price: (v) => (v === "" ? "" : Number(v)),
    },
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const { showToast } = useToast();

  useEffect(() => {
    if (!open) return;
    reset({
      name: item?.name ?? "",
      category: item?.category ?? "",
      description: item?.description ?? "",
      price: item?.price != null ? String(item.price) : "",
      isAvailable: item?.is_available ?? true,
      file: null,
    });
    setError("");
  }, [open, item, reset]);

  const parsedPrice = Number(values.price);
  const priceInvalid =
    values.price === "" ||
    Number.isNaN(parsedPrice) ||
    parsedPrice < 0 ||
    parsedPrice > 99999999.99;
  const canSubmit =
    values.name.trim().length > 0 &&
    !priceInvalid &&
    (isEdit ? hasChanges : Boolean(values.file));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit || !vendorId || !userId) return;

    setError("");
    setSaving(true);
    try {
      const imageUrl = values.file
        ? await uploadFoodImage(userId, values.file)
        : null;

      if (isEdit) {
        const updates = {
          name: values.name.trim(),
          category: values.category.trim() || null,
          description: values.description.trim() || null,
          price: parsedPrice,
          is_available: values.isAvailable,
        };
        if (imageUrl) updates.image = imageUrl;

        const updated = await updateFoodItem(item.id, updates);
        onSaved({ ...item, ...updated });
        showToast(`Updated "${updated.name}".`);
      } else {
        const created = await createFoodItem({
          vendorId,
          name: values.name,
          category: values.category,
          description: values.description,
          price: parsedPrice,
          isAvailable: values.isAvailable,
          imageUrl,
        });
        onSaved(created);
        showToast(`Added "${created.name}".`);
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? "Edit Food Item" : "Add Food Item"}
      onClose={onClose}
      disableClose={saving}
    >
      <form onSubmit={handleSubmit} class="flex flex-col gap-4">
        <TextField
          id="food-name"
          label="Name:"
          type="text"
          required
          value={values.name}
          onInput={(e) => setField("name", e.currentTarget.value)}
        />

        <TextField
          id="food-category"
          label="Category:"
          type="text"
          maxLength={120}
          value={values.category}
          onInput={(e) => setField("category", e.currentTarget.value)}
        />

        <TextField
          id="food-price"
          label="Price (RM):"
          type="number"
          min="0"
          max="99999999.99"
          step="0.01"
          required
          value={values.price}
          onInput={(e) => setField("price", e.currentTarget.value)}
        />

        <TextArea
          id="food-description"
          label="Description:"
          value={values.description}
          onInput={(e) => setField("description", e.currentTarget.value)}
        />

        <TextField
          id="food-image"
          label={isEdit ? "Image (optional):" : "Image:"}
          type="file"
          accept="image/*"
          required={!isEdit}
          onChange={(e) => setField("file", e.currentTarget.files?.[0] ?? null)}
        />

        <Checkbox
          id="food-available"
          label="Available"
          checked={values.isAvailable}
          onChange={(e) => setField("isAvailable", e.currentTarget.checked)}
        />

        {error && <div class="text-re text-sm">{error}</div>}

        <div class="flex flex-row gap-2 pt-1">
          <Button
            variant="primary"
            type="submit"
            disabled={saving || !canSubmit}
          >
            {isEdit ? <Save /> : <Plus />}
            {saving
              ? isEdit
                ? "Saving..."
                : "Adding..."
              : isEdit
                ? "Save"
                : "Add Item"}
          </Button>
          <Button
            variant="secondary"
            type="button"
            disabled={saving}
            onClick={onClose}
          >
            <X />
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}
