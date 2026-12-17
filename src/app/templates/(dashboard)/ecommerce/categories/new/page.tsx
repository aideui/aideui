"use client";

import { Panel } from "@aideui/core";
import { useRef, useState, type FormEvent } from "react";
import { useShopPhoto } from "../../_shop-photo";
import { useRouter } from "next/navigation";
import {
  ArrowLeftLinear,
} from "@aideui/core/icons";
import {
  Breadcrumbs,
  Button,
  IconButton,
  TextField,
  TextArea,
  ConfirmationDialog,
  CloseIcon,
  CheckIcon,
} from "@aideui/core";
import { categoryKey, createShopId, useShopRecords, type CategoryItem } from "../../_shop-records";

const CATEGORY_LIST_PATH = "/templates/ecommerce/categories";
const CATEGORY_NAME_FIELD_ID = "new-category-name";
const DEFAULT_CATEGORY_IMAGE_URL = "https://placehold.co/36x36/e2e8f0/64748b?text=C";

type CategoryFieldErrors = Partial<Record<"name", string>>;

function formatAddedDate(date: Date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function parseCategoryFields(fields: { name: string; description: string }, existing: CategoryItem[]) {
  const name = fields.name.trim();
  const description = fields.description.trim();
  const errors: CategoryFieldErrors = {};
  if (!name) errors.name = "Enter a category name.";
  else if (existing.some(item => categoryKey(item.name) === categoryKey(name))) {
    errors.name = "A category with this name already exists.";
  }
  return { errors, values: { name, description } };
}

export default function AddCategoryPage() {
  const router = useRouter();
  const photo = useShopPhoto();
  const { categoryList, setCategoryList } = useShopRecords();
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [errors, setErrors] = useState<CategoryFieldErrors>({});
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const hasSavedRef = useRef(false);

  function requestSave(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const { errors: fieldErrors } = parseCategoryFields({ name, description }, categoryList);
    setErrors(fieldErrors);
    if (fieldErrors.name) {
      document.getElementById(CATEGORY_NAME_FIELD_ID)?.focus();
      return;
    }
    setIsSaveDialogOpen(true);
  }

  function saveCategory() {
    setIsSaveDialogOpen(false);
    if (hasSavedRef.current) return;
    const { errors: fieldErrors, values } = parseCategoryFields({ name, description }, categoryList);
    if (fieldErrors.name) {
      setErrors(fieldErrors);
      return;
    }
    hasSavedRef.current = true;
    const added = formatAddedDate(new Date());
    const id = createShopId();
    const imageUrl = photo.save(DEFAULT_CATEGORY_IMAGE_URL);
    setCategoryList(items => [
      {
        id,
        name: values.name,
        description: values.description,
        sales: "0",
        added,
        imageUrl,
      },
      ...items,
    ]);
    router.push(CATEGORY_LIST_PATH);
  }

  return (
    <div className="flex flex-col gap-6">
      <ConfirmationDialog
        open={isSaveDialogOpen}
        onOpenChange={open => { if (!open) setIsSaveDialogOpen(false); }}
        title="Save Category?"
        description="Do you want to save this category? This action can't be undone"
        confirmLabel="Yes, Save"
        cancelLabel="Don't Save"
        color="green"
        onConfirm={saveCategory}
      />

      <form noValidate onSubmit={requestSave} className="flex flex-col gap-6" aria-label="Add category">
        {/* Page Header */}
        <div className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <IconButton type="button" variant="tertiary" color="blue" shape="circle" aria-label="Back to categories" onClick={() => router.push(CATEGORY_LIST_PATH)}>
                <ArrowLeftLinear size={16} />
              </IconButton>
              <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Add Category</h1>
            </div>
            <Breadcrumbs
              items={[
                { label: "Dashboard", href: "/templates/ecommerce" },
                { label: "Categories", href: CATEGORY_LIST_PATH },
                { label: "Add Category" },
              ]}
            />
          </div>
          <div className="flex items-center gap-3">
            <Button type="button" variant="tertiary" iconLeft={<CloseIcon size={16} />} onClick={() => router.push(CATEGORY_LIST_PATH)}>
              Cancel
            </Button>
            <Button type="submit" iconLeft={<CheckIcon size={16} />}>
              Save
            </Button>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex flex-col items-stretch gap-4 lg:flex-row lg:items-start">
          {/* Left: General Information */}
          <Panel variant="custom" className="flex-1 bg-background rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
            <h3 className="text-lg font-semibold text-fg-black mb-5">General Information</h3>
            <TextField
              id={CATEGORY_NAME_FIELD_ID}
              label="Category Name"
              placeholder="Type category name here..."
              value={name}
              onChange={setName}
              state={errors.name ? "error" : "idle"}
              errorMessage={errors.name}
              locale="en"
              shape="pill"
            />
            <div className="mt-4">
              <TextArea
                label="Description"
                placeholder="Type category description here..."
                value={description}
                onChange={setDescription}
                rows={6}
              />
            </div>
          </Panel>

          {/* Right: Category Photo */}
          <Panel variant="custom" className="w-full lg:w-[266px] lg:shrink-0 bg-background rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
            <h3 className="text-lg font-semibold text-fg-black mb-5">Category</h3>
            <p className="text-sm text-fg-grey-700 mb-1.5">Photo</p>
            {photo.picker}
          </Panel>
        </div>
      </form>
    </div>
  );
}
