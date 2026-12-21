import { useEffect, useState } from "preact/hooks";
import { Plus, Save, X } from "lucide-preact";
import { Button } from "../../components/Buttons";
import { Checkbox } from "../../components/Checkbox";
import { Modal } from "../../components/Modal";
import { TextArea } from "../../components/TextArea";
import { TextField } from "../../components/TextField";
import { useToast } from "../../context/ToastContext";
import {
  createFoodItem,
  updateFoodItem,
  uploadFoodImage,
} from "../../lib/vendors";

export function FoodItemModal({
  open,
  item = null,
  vendorId,
  userId,
  onClose,
  onSaved,
}) {
  const isEdit = Boolean(item);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const { showToast } = useToast();

  useEffect(() => {
    if (!open) return;
    setName(item?.name ?? "");
    setCategory(item?.category ?? "");
    setDescription(item?.description ?? "");
    setPrice(item?.price != null ? String(item.price) : "");
    setIsAvailable(item?.is_available ?? true);
    setFile(null);
    setError("");
  }, [open, item]);

  const parsedPrice = Number(price);
  const priceInvalid =
    price === "" ||
    Number.isNaN(parsedPrice) ||
    parsedPrice < 0 ||
    parsedPrice > 99999999.99;
  const canSubmit =
    name.trim().length > 0 && !priceInvalid && (isEdit || Boolean(file));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit || !vendorId || !userId) return;

    setError("");
    setSaving(true);
    try {
      const imageUrl = file ? await uploadFoodImage(userId, file) : null;

      if (isEdit) {
        const updates = {
          name: name.trim(),
          category: category.trim() || null,
          description: description.trim() || null,
          price: parsedPrice,
          is_available: isAvailable,
        };
        if (imageUrl) updates.image = imageUrl;

        const updated = await updateFoodItem(item.id, updates);
        onSaved({ ...item, ...updated });
        showToast(`Updated "${updated.name}".`);
      } else {
        const created = await createFoodItem({
          vendorId,
          name,
          category,
          description,
          price: parsedPrice,
          isAvailable,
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
          value={name}
          onInput={(e) => setName(e.currentTarget.value)}
        />

        <TextField
          id="food-category"
          label="Category:"
          type="text"
          maxLength={120}
          value={category}
          onInput={(e) => setCategory(e.currentTarget.value)}
        />

        <TextField
          id="food-price"
          label="Price (RM):"
          type="number"
          min="0"
          max="99999999.99"
          step="0.01"
          required
          value={price}
          onInput={(e) => setPrice(e.currentTarget.value)}
        />

        <TextArea
          id="food-description"
          label="Description:"
          value={description}
          onInput={(e) => setDescription(e.currentTarget.value)}
        />

        <TextField
          id="food-image"
          label={isEdit ? "Image (optional):" : "Image:"}
          type="file"
          accept="image/*"
          required={!isEdit}
          onChange={(e) => setFile(e.currentTarget.files?.[0] ?? null)}
        />

        <Checkbox
          id="food-available"
          label="Available"
          checked={isAvailable}
          onChange={(e) => setIsAvailable(e.currentTarget.checked)}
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
