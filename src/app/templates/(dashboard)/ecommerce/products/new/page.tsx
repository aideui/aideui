"use client";

import { useRef, useState, type FormEvent } from "react";
import { useShopPhoto } from "../../_shop-photo";
import { useRouter } from "next/navigation";
import {
  TrashBinMinimalisticLinear,
  ArrowLeftLinear,
} from "@aideui/core/icons";
import {
  Breadcrumbs,
  Button,
  IconButton,
  TextField,
  TextArea,
  SelectOption,
  Checkbox,
  ConfirmationDialog,
  PlusIcon,
  CloseIcon,
  CheckIcon,
  Grid,
} from "@aideui/core";
import { createShopId, useShopRecords, type CategoryItem } from "../../_shop-records";
import type { ProductInventoryItem } from "../_inventory";
import {
  DUPLICATE_SKU_MESSAGE,
  isDuplicateSku,
  parseMoneyAmount,
  parseProductFields,
  parseWholeNumber,
  type ProductFieldErrors,
} from "../_product-fields";

const PRODUCT_LIST_PATH = "/templates/ecommerce/products";
const DEFAULT_PRODUCT_IMAGE_URL = "https://placehold.co/36x36/e2e8f0/64748b?text=P";

type NewProductStatus = Extract<ProductInventoryItem["status"], "draft" | "published">;

const STATUS_BADGES: Record<NewProductStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-fg-grey-500" },
  published: { label: "Published", className: "bg-fg-green" },
};

interface VariationRow {
  key: number;
  type: string;
  label: string;
  quantity: string;
}

type VariationRowErrors = Partial<Record<"type" | "label" | "quantity", string>>;

type NewProductErrors = ProductFieldErrors &
  Partial<Record<"category" | "discountPercent" | "vat", string>> & {
    variations?: Record<number, VariationRowErrors>;
  };

const FIELD_IDS = {
  name: "new-product-name",
  basePrice: "new-product-base-price",
  discountPercent: "new-product-discount",
  vat: "new-product-vat",
  sku: "new-product-sku",
  quantity: "new-product-quantity",
} as const;

function variationFieldId(rowKey: number, field: keyof VariationRowErrors) {
  return `new-product-variation-${rowKey}-${field}`;
}

function padTwo(value: number) {
  return String(value).padStart(2, "0");
}

function isPercentage(value: string) {
  const amount = parseMoneyAmount(value);
  return amount !== null && amount <= 100;
}

function isVariationFilled(row: VariationRow) {
  return Boolean(row.type || row.label.trim() || row.quantity.trim());
}

function variantLabel(count: number) {
  return `${count} ${count === 1 ? "Variant" : "Variants"}`;
}

interface NewProductInput {
  name: string;
  basePrice: string;
  sku: string;
  quantity: string;
  description: string;
  discountPercent: string;
  vat: string;
  categoryId: string;
  status: NewProductStatus;
  variations: VariationRow[];
}

function parseNewProduct(input: NewProductInput, categoryList: CategoryItem[], productList: ProductInventoryItem[]) {
  const { errors: baseErrors, changes } = parseProductFields(input);
  const errors: NewProductErrors = { ...baseErrors };
  if (!errors.sku && isDuplicateSku(productList, changes.sku)) {
    errors.sku = DUPLICATE_SKU_MESSAGE;
  }
  if (input.discountPercent.trim() && !isPercentage(input.discountPercent)) {
    errors.discountPercent = "Enter a percentage from 0 to 100.";
  }
  if (input.vat.trim() && !isPercentage(input.vat)) {
    errors.vat = "Enter a percentage from 0 to 100.";
  }
  const category = categoryList.find(item => item.id === input.categoryId);
  if (!category) errors.category = "Select a product category.";

  const filledVariations = input.variations.filter(isVariationFilled);
  const variationErrors: Record<number, VariationRowErrors> = {};
  for (const row of filledVariations) {
    const rowErrors: VariationRowErrors = {};
    if (!row.type) rowErrors.type = "Select a type.";
    if (!row.label.trim()) rowErrors.label = "Enter a variation.";
    if (parseWholeNumber(row.quantity) === null) rowErrors.quantity = "Enter a whole number of 0 or more.";
    if (Object.keys(rowErrors).length > 0) variationErrors[row.key] = rowErrors;
  }
  if (Object.keys(variationErrors).length > 0) errors.variations = variationErrors;

  return {
    errors,
    draft: {
      ...changes,
      description: input.description.trim(),
      category: category?.name ?? "",
      variants: variantLabel(filledVariations.length),
      status: input.status,
    },
  };
}

function hasErrors(errors: NewProductErrors) {
  return Object.keys(errors).length > 0;
}

function firstInvalidFieldId(errors: NewProductErrors, variations: VariationRow[]) {
  const orderedFields = ["name", "basePrice", "discountPercent", "vat", "sku", "quantity"] as const;
  const field = orderedFields.find(key => errors[key]);
  if (field) return FIELD_IDS[field];
  for (const row of variations) {
    const rowErrors = errors.variations?.[row.key];
    if (rowErrors?.label) return variationFieldId(row.key, "label");
    if (rowErrors?.quantity) return variationFieldId(row.key, "quantity");
  }
  return null;
}

export default function AddProductPage() {
  const router = useRouter();
  const photo = useShopPhoto();
  const { categoryList, productList, setProductList } = useShopRecords();
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [errors, setErrors] = useState<NewProductErrors>({});
  const hasSavedRef = useRef(false);
  const nextVariationKeyRef = useRef(2);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [vat, setVat] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [quantity, setQuantity] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<NewProductStatus>("draft");
  const [variations, setVariations] = useState<VariationRow[]>([
    { key: 0, type: "", label: "", quantity: "" },
    { key: 1, type: "", label: "", quantity: "" },
  ]);

  const currentInput: NewProductInput = {
    name, basePrice, sku, quantity, description, discountPercent, vat, categoryId, status, variations,
  };

  function updateVariation(rowKey: number, changes: Partial<Omit<VariationRow, "key">>) {
    setVariations(rows => rows.map(row => (row.key === rowKey ? { ...row, ...changes } : row)));
  }

  function addVariation() {
    const key = nextVariationKeyRef.current++;
    setVariations(rows => [...rows, { key, type: "", label: "", quantity: "" }]);
  }

  function removeVariation(rowKey: number) {
    setVariations(rows => rows.filter(row => row.key !== rowKey));
    setErrors(current => {
      if (!current.variations?.[rowKey]) return current;
      const remaining = { ...current.variations };
      delete remaining[rowKey];
      return { ...current, variations: Object.keys(remaining).length > 0 ? remaining : undefined };
    });
  }

  function requestSave(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const { errors: fieldErrors } = parseNewProduct(currentInput, categoryList, productList);
    setErrors(fieldErrors);
    if (hasErrors(fieldErrors)) {
      const fieldId = firstInvalidFieldId(fieldErrors, variations);
      if (fieldId) document.getElementById(fieldId)?.focus();
      return;
    }
    setIsSaveDialogOpen(true);
  }

  function saveProduct() {
    setIsSaveDialogOpen(false);
    if (hasSavedRef.current) return;
    const { errors: fieldErrors, draft } = parseNewProduct(currentInput, categoryList, productList);
    if (hasErrors(fieldErrors)) {
      setErrors(fieldErrors);
      return;
    }
    hasSavedRef.current = true;
    const now = new Date();
    const addedDate = `${now.getFullYear()}-${padTwo(now.getMonth() + 1)}-${padTwo(now.getDate())}`;
    const addedTime = `${padTwo(now.getHours())}:${padTwo(now.getMinutes())}`;
    const id = createShopId();
    const imageUrl = photo.save(DEFAULT_PRODUCT_IMAGE_URL);
    setProductList(items => [
      {
        id,
        ...draft,
        addedDate,
        addedTime,
        imageUrl,
      },
      ...items,
    ]);
    router.push(PRODUCT_LIST_PATH);
  }

  const categoryOptions = categoryList.map(item => ({ label: item.name, value: item.id }));
  const statusBadge = STATUS_BADGES[status];

  return (
    <div className="flex flex-col gap-6">
      <ConfirmationDialog
        open={isSaveDialogOpen}
        onOpenChange={open => { if (!open) setIsSaveDialogOpen(false); }}
        title="Save Product?"
        description="Do you want to save this product? This action can't be undone"
        confirmLabel="Yes, Save"
        cancelLabel="Don't Save"
        color="green"
        onConfirm={saveProduct}
      />

      <form noValidate onSubmit={requestSave} className="flex flex-col gap-6" aria-label="Add product">
        {/* Page Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <IconButton type="button" variant="tertiary" color="blue" shape="circle" aria-label="Back to products" onClick={() => router.push(PRODUCT_LIST_PATH)}>
                <ArrowLeftLinear size={16} />
              </IconButton>
              <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Add Product</h1>
            </div>
            <Breadcrumbs
              items={[
                { label: "Dashboard", href: "/templates/ecommerce" },
                { label: "Product", href: PRODUCT_LIST_PATH },
                { label: "Add Product" },
              ]}
            />
          </div>
          <div className="flex items-center gap-3">
            <Button type="button" variant="tertiary" iconLeft={<CloseIcon size={16} />} onClick={() => router.push(PRODUCT_LIST_PATH)}>
              Cancel
            </Button>
            <Button type="submit" iconLeft={<CheckIcon size={16} />}>
              Save
            </Button>
          </div>
        </div>

        {/* Form Content */}
        <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_280px]" data-testid="product-layout">
          {/* Main Content */}
          <div className="flex min-w-0 flex-col gap-2">
            {/* General Information */}
            <div className="bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
              <h3 className="text-lg font-semibold text-fg-black mb-3">General Information</h3>
              <TextField
                id={FIELD_IDS.name}
                label="Product Name"
                placeholder="Type product name here..."
                value={name}
                onChange={setName}
                state={errors.name ? "error" : "idle"}
                errorMessage={errors.name}
                locale="en"
                shape="pill"
              />
              <div className="mt-3">
                <TextArea
                  label="Description"
                  placeholder="Type product description here..."
                  value={description}
                  onChange={setDescription}
                  rows={6}
                />
              </div>
            </div>

            {/* Media */}
            <div className="bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
              <h3 className="text-lg font-semibold text-fg-black mb-3">Media</h3>
              <p className="text-sm text-fg-grey-700 mb-2">Photo</p>
              {photo.picker}
            </div>

            {/* Pricing */}
            <div className="bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
              <h3 className="text-lg font-semibold text-fg-black mb-3">Pricing</h3>
              <TextField
                id={FIELD_IDS.basePrice}
                label="Base Price"
                placeholder="Type base price..."
                inputMode="decimal"
                value={basePrice}
                onChange={setBasePrice}
                state={errors.basePrice ? "error" : "idle"}
                errorMessage={errors.basePrice}
                locale="en"
                shape="pill"
              />
              <Grid columns={{ base: 1, sm: 2 }} gap={8} className="mt-3">
                <SelectOption
                  label="Discount Type"
                  options={[{ label: "Select...", value: "default" }]}
                  placeholder="Select..."
                  emptyLabel="No options"
                  shape="pill"
                />
                <TextField
                  id={FIELD_IDS.discountPercent}
                  label="Discount Percentage (%)"
                  placeholder="Type discount percentage..."
                  inputMode="decimal"
                  value={discountPercent}
                  onChange={setDiscountPercent}
                  state={errors.discountPercent ? "error" : "idle"}
                  errorMessage={errors.discountPercent}
                  locale="en"
                  shape="pill"
                />
                <SelectOption
                  label="Tax Class"
                  options={[{ label: "Select...", value: "default" }]}
                  placeholder="Select..."
                  emptyLabel="No options"
                  shape="pill"
                />
                <TextField
                  id={FIELD_IDS.vat}
                  label="VAT Amount (%)"
                  placeholder="Type VAT amount..."
                  inputMode="decimal"
                  value={vat}
                  onChange={setVat}
                  state={errors.vat ? "error" : "idle"}
                  errorMessage={errors.vat}
                  locale="en"
                  shape="pill"
                />
              </Grid>
            </div>

            {/* Inventory */}
            <div className="bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
              <h3 className="text-lg font-semibold text-fg-black mb-3">Inventory</h3>
              <Grid columns={{ base: 1, lg: 3 }} gap={8}>
                <TextField
                  id={FIELD_IDS.sku}
                  label="SKU"
                  placeholder="Type product SKU here..."
                  value={sku}
                  onChange={setSku}
                  state={errors.sku ? "error" : "idle"}
                  errorMessage={errors.sku}
                  locale="en"
                  shape="pill"
                />
                <TextField
                  label="Barcode"
                  placeholder="Product barcode..."
                  value={barcode}
                  onChange={setBarcode}
                  locale="en"
                  shape="pill"
                />
                <TextField
                  id={FIELD_IDS.quantity}
                  label="Quantity"
                  placeholder="Type product quantity here..."
                  inputMode="numeric"
                  value={quantity}
                  onChange={setQuantity}
                  state={errors.quantity ? "error" : "idle"}
                  errorMessage={errors.quantity}
                  locale="en"
                  shape="pill"
                />
              </Grid>
            </div>

            {/* Variation */}
            <div className="bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
              <h3 className="text-lg font-semibold text-fg-black mb-3">Variation</h3>
              {variations.map((row, rowIndex) => {
                const rowErrors = errors.variations?.[row.key];
                return (
                  <div key={row.key} className={`grid grid-cols-1 gap-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto] ${rowIndex > 0 ? "mt-2" : ""}`}>
                    <div className="min-w-0"><SelectOption
                      label={rowIndex === 0 ? "Variation Type" : undefined}
                      options={[
                        { label: "Size", value: "size" },
                        { label: "Color", value: "color" },
                      ]}
                      value={row.type || undefined}
                      onChange={type => updateVariation(row.key, { type })}
                      placeholder="Select..."
                      emptyLabel="No options"
                      state={rowErrors?.type ? "error" : "idle"}
                      errorMessage={rowErrors?.type}
                      shape="pill"
                    /></div>
                    <div className="min-w-0"><TextField
                      id={variationFieldId(row.key, "label")}
                      label={rowIndex === 0 ? "Variation" : undefined}
                      aria-label={rowIndex === 0 ? undefined : `Variation ${rowIndex + 1}`}
                      placeholder="Variation..."
                      value={row.label}
                      onChange={label => updateVariation(row.key, { label })}
                      state={rowErrors?.label ? "error" : "idle"}
                      errorMessage={rowErrors?.label}
                      locale="en"
                      shape="pill"
                    /></div>
                    <div className="min-w-0"><TextField
                      id={variationFieldId(row.key, "quantity")}
                      label={rowIndex === 0 ? "Quantity" : undefined}
                      aria-label={rowIndex === 0 ? undefined : `Variation ${rowIndex + 1} quantity`}
                      placeholder="Quantity..."
                      inputMode="numeric"
                      value={row.quantity}
                      onChange={value => updateVariation(row.key, { quantity: value })}
                      state={rowErrors?.quantity ? "error" : "idle"}
                      errorMessage={rowErrors?.quantity}
                      locale="en"
                      shape="pill"
                    /></div>
                    <div className="flex items-end"><div className={`flex items-end ${rowIndex === 0 ? "pb-0" : ""}`}>
                      <IconButton type="button" variant="tertiary" size="md" aria-label={`Remove variation ${rowIndex + 1}`} onClick={() => removeVariation(row.key)}>
                        <TrashBinMinimalisticLinear size={16} />
                      </IconButton>
                    </div></div>
                  </div>
                );
              })}
              <div className="mt-3">
                <Button
                  type="button"
                  variant="primary"
                  iconLeft={<PlusIcon size={16} />}
                  onClick={addVariation}
                >
                  Add Variant
                </Button>
              </div>
            </div>

            {/* Shipping */}
            <div className="bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
              <h3 className="text-lg font-semibold text-fg-black mb-3">Shipping</h3>
              <div className="mb-3 flex items-center gap-2">
                <Checkbox checked color="blue" />
                <span className="text-sm text-fg-blue">This is a physical product</span>
              </div>
              <Grid columns={{ base: 1, sm: 2, "2xl": 4 }} gap={8}>
                <TextField label="Weight" placeholder="Product weight..." locale="en" shape="pill" />
                <TextField label="Height" placeholder="Height (cm)..." locale="en" shape="pill" />
                <TextField label="Length" placeholder="Length (cm)..." locale="en" shape="pill" />
                <TextField label="Width" placeholder="Width (cm)..." locale="en" shape="pill" />
              </Grid>
            </div>
          </div>

          {/* Sidebar */}
          <div className="flex min-w-0 flex-col gap-2">
            <div className="bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
              <h3 className="text-lg font-semibold text-fg-black mb-3">Category</h3>
              <SelectOption
                label="Product Category"
                options={categoryOptions}
                value={categoryId || undefined}
                onChange={setCategoryId}
                placeholder="Select..."
                emptyLabel="No categories"
                state={errors.category ? "error" : "idle"}
                errorMessage={errors.category}
                shape="pill"
              />
              <div className="mt-3">
                <SelectOption
                  label="Product Tags"
                  options={[{ label: "Select...", value: "default" }]}
                  placeholder="Select..."
                  emptyLabel="No options"
                  shape="pill"
                />
              </div>
            </div>

            <div className="bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-fg-black">Status</h3>
                <span className={`inline-flex h-6 px-2.5 rounded-full ${statusBadge.className} text-white text-xs font-medium items-center`}>
                  {statusBadge.label}
                </span>
              </div>
              <SelectOption
                label="Product Status"
                options={[
                  { label: "Draft", value: "draft" },
                  { label: "Published", value: "published" },
                ]}
                value={status}
                onChange={value => setStatus(value === "published" ? "published" : "draft")}
                emptyLabel="No options"
                shape="pill"
              />
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
