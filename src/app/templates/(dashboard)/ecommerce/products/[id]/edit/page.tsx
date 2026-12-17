"use client";

import { useState, type FormEvent } from "react";
import { notFound, useParams, useRouter } from "next/navigation";
import { productDescription, statusMap, type ProductInventoryItem } from "../../_inventory";
import {
  DUPLICATE_SKU_MESSAGE,
  isDuplicateSku,
  parseProductFields,
  type ProductFieldErrors,
} from "../../_product-fields";
import { useShopRecords } from "../../../_shop-records";
import { ArrowLeftLinear } from "@aideui/core/icons";
import {
  Breadcrumbs,
  Button,
  IconButton,
  TextField,
  TextArea,
  StatusBadge,
  ConfirmationDialog,
  CloseIcon,
  CheckIcon,
} from "@aideui/core";

const PRODUCT_LIST_PATH = "/templates/ecommerce/products";

const FIELD_IDS = {
  name: "edit-product-name",
  basePrice: "edit-product-base-price",
  sku: "edit-product-sku",
  quantity: "edit-product-quantity",
} as const;

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const { productList } = useShopRecords();
  const product = productList.find(row => row.id === id);
  if (!product) notFound();
  // Keyed by id so switching products never carries over unsaved edits.
  return <EditProductForm key={product.id} product={product} />;
}

function EditProductForm({ product }: { product: ProductInventoryItem }) {
  const router = useRouter();
  const { productList, setProductList } = useShopRecords();
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [errors, setErrors] = useState<ProductFieldErrors>({});

  const [name, setName] = useState(product.name);
  const [description, setDescription] = useState(productDescription(product));
  const [basePrice, setBasePrice] = useState(product.price.toFixed(2));
  const [sku, setSku] = useState(product.sku);
  const [quantity, setQuantity] = useState(String(product.stock));

  function validate() {
    const { errors: fieldErrors, changes } = parseProductFields({ name, basePrice, sku, quantity });
    if (!fieldErrors.sku && isDuplicateSku(productList, changes.sku, product.id)) {
      fieldErrors.sku = DUPLICATE_SKU_MESSAGE;
    }
    return { fieldErrors, changes };
  }

  function requestSave(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const { fieldErrors } = validate();
    setErrors(fieldErrors);
    const firstInvalidField = (["name", "basePrice", "sku", "quantity"] as const).find(key => fieldErrors[key]);
    if (firstInvalidField) {
      document.getElementById(FIELD_IDS[firstInvalidField])?.focus();
      return;
    }
    setIsSaveDialogOpen(true);
  }

  function saveProduct() {
    setIsSaveDialogOpen(false);
    const { fieldErrors, changes } = validate();
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }
    const savedDescription = description.trim();
    setProductList(items =>
      items.map(item => (item.id === product.id ? { ...item, ...changes, description: savedDescription } : item)),
    );
    router.push(PRODUCT_LIST_PATH);
  }

  return (
    <div className="flex flex-col gap-6">
      <ConfirmationDialog
        open={isSaveDialogOpen}
        onOpenChange={open => { if (!open) setIsSaveDialogOpen(false); }}
        title="Save Changes?"
        description="Do you want to save changes? This action can't be undone"
        confirmLabel="Yes, Save"
        cancelLabel="Don't Save"
        color="green"
        onConfirm={saveProduct}
      />

      <form noValidate onSubmit={requestSave} className="flex flex-col gap-6" aria-label="Edit product">
        {/* Page Header */}
        <div className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <IconButton
                type="button"
                variant="tertiary"
                color="blue"
                shape="circle"
                aria-label="Back to products"
                onClick={() => router.push(PRODUCT_LIST_PATH)}
              >
                <ArrowLeftLinear size={16} />
              </IconButton>
              <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">
                Edit Product
              </h1>
            </div>
            <Breadcrumbs
              items={[
                { label: "Dashboard", href: "/templates/ecommerce" },
                { label: "Product", href: PRODUCT_LIST_PATH },
                { label: "Edit Product" },
              ]}
            />
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="tertiary"
              iconLeft={<CloseIcon size={16} />}
              onClick={() => router.push(PRODUCT_LIST_PATH)}
            >
              Cancel
            </Button>
            <Button type="submit" iconLeft={<CheckIcon size={16} />}>
              Save
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
          {/* Main */}
          <div className="flex min-w-0 flex-col gap-2">
            <div className="bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
              <h3 className="text-lg font-semibold text-fg-black mb-3">
                General Information
              </h3>
              <TextField
                id={FIELD_IDS.name}
                label="Product Name"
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
                  value={description}
                  onChange={setDescription}
                  rows={6}
                />
              </div>
            </div>

            <div className="bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
              <h3 className="text-lg font-semibold text-fg-black mb-3">Pricing</h3>
              <TextField
                id={FIELD_IDS.basePrice}
                label="Base Price"
                inputMode="decimal"
                value={basePrice}
                onChange={setBasePrice}
                state={errors.basePrice ? "error" : "idle"}
                errorMessage={errors.basePrice}
                locale="en"
                shape="pill"
              />
            </div>

            <div className="bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
              <h3 className="text-lg font-semibold text-fg-black mb-3">Inventory</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <TextField
                  id={FIELD_IDS.sku}
                  label="SKU"
                  value={sku}
                  onChange={setSku}
                  state={errors.sku ? "error" : "idle"}
                  errorMessage={errors.sku}
                  locale="en"
                  shape="pill"
                />
                <TextField
                  id={FIELD_IDS.quantity}
                  label="Quantity"
                  inputMode="numeric"
                  value={quantity}
                  onChange={setQuantity}
                  state={errors.quantity ? "error" : "idle"}
                  errorMessage={errors.quantity}
                  locale="en"
                  shape="pill"
                />
              </div>
            </div>
          </div>

          {/* Sidebar: read-only record details */}
          <div className="flex min-w-0 flex-col gap-2">
            <div className="bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
              <h3 className="text-lg font-semibold text-fg-black mb-3">Product Details</h3>
              <dl className="flex flex-col gap-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-fg-grey-700">ID</dt>
                  <dd className="font-medium text-fg-black">{product.id}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-fg-grey-700">Category</dt>
                  <dd className="font-medium text-fg-black">{product.category || "Unassigned"}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-fg-grey-700">Status</dt>
                  <dd><StatusBadge {...statusMap[product.status]} /></dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-fg-grey-700">
                These details are read-only here.
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
