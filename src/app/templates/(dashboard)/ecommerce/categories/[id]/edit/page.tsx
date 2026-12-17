"use client";

import { Panel } from "@aideui/core";
import { useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeftLinear } from "@aideui/core/icons";
import {
  Breadcrumbs,
  Button,
  IconButton,
  TextField,
  TextArea,
  ConfirmationDialog,
  CloseIcon,
  CheckIcon,
  StyledLink,
} from "@aideui/core";
import { categoryKey, useShopRecords, type CategoryItem } from "../../../_shop-records";

const CATEGORY_LIST_PATH = "/templates/ecommerce/categories";
const CATEGORY_NAME_FIELD_ID = "edit-category-name";


export default function EditCategoryPage() {
  const { id } = useParams<{ id: string }>();
  const { categoryList } = useShopRecords();
  const category = categoryList.find((item) => item.id === id);
  if (!category) return <CategoryNotFound id={id} />;
  return <EditCategoryForm key={category.id} category={category} />;
}

function CategoryNotFound({ id }: { id: string }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Category Not Found</h1>
        <Breadcrumbs
          items={[
            { label: "Dashboard", href: "/templates/ecommerce" },
            { label: "Categories", href: CATEGORY_LIST_PATH },
            { label: "Not Found" },
          ]}
        />
      </div>
      <Panel variant="custom" role="alert" className="bg-background rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
        <h2 className="text-xl font-semibold text-fg-black">This category does not exist</h2>
        <p className="mt-2 text-sm text-fg-grey-700 [overflow-wrap:anywhere]">
          No category exists with ID &ldquo;{id}&rdquo;. It may have been deleted, so there is nothing to edit.
        </p>
        <div className="mt-4">
          <StyledLink color="blue" href={CATEGORY_LIST_PATH}>Back to Categories</StyledLink>
        </div>
      </Panel>
    </div>
  );
}

function EditCategoryForm({ category }: { category: CategoryItem }) {
  const router = useRouter();
  const { categoryList, setCategoryList, productList, setProductList } = useShopRecords();
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(category.description);
  const [nameError, setNameError] = useState("");

  const currentKey = categoryKey(category.name);
  const linkedProductCount = productList.filter((product) => categoryKey(product.category) === currentKey).length;
  const isRenaming = name.trim() !== category.name;

  function validateName() {
    const nextName = name.trim();
    if (!nextName) return "Category name is required.";
    const isDuplicate = categoryList.some(
      (item) => item.id !== category.id && categoryKey(item.name) === categoryKey(nextName)
    );
    return isDuplicate ? "A category with this name already exists." : "";
  }

  function requestSave(event: FormEvent) {
    event.preventDefault();
    const error = validateName();
    if (error) {
      setNameError(error);
      document.getElementById(CATEGORY_NAME_FIELD_ID)?.focus();
      return;
    }
    setIsSaveDialogOpen(true);
  }

  function saveCategory() {
    // The category list may have changed while the dialog was open.
    const error = validateName();
    if (error) {
      setNameError(error);
      setIsSaveDialogOpen(false);
      return;
    }
    const nextName = name.trim();
    const nextDescription = description.trim();
    setCategoryList((previous) =>
      previous.map((item) =>
        item.id === category.id ? { ...item, name: nextName, description: nextDescription } : item
      )
    );
    if (nextName !== category.name) {
      setProductList((previous) =>
        previous.map((product) =>
          categoryKey(product.category) === currentKey ? { ...product, category: nextName } : product
        )
      );
    }
    setIsSaveDialogOpen(false);
    router.push(`${CATEGORY_LIST_PATH}/${encodeURIComponent(category.id)}`);
  }

  const saveDescription = isRenaming && linkedProductCount > 0
    ? `Do you want to save changes? The ${linkedProductCount} ${linkedProductCount === 1 ? "product" : "products"} in this category will move to the new name. This action can't be undone`
    : "Do you want to save changes? This action can't be undone";

  return (
    <div className="flex flex-col gap-6">
      {isSaveDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <ConfirmationDialog
            title="Save Changes?"
            description={saveDescription}
            confirmLabel="Yes, Save"
            cancelLabel="Don't Save"
            color="green"
            onConfirm={saveCategory}
            onCancel={() => setIsSaveDialogOpen(false)}
          />
        </div>
      )}

      <form noValidate onSubmit={requestSave} className="flex flex-col gap-6" aria-label="Edit category">
        <div className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <IconButton
                type="button"
                variant="tertiary"
                color="blue"
                shape="circle"
                aria-label="Back to categories"
                onClick={() => router.push(CATEGORY_LIST_PATH)}
              >
                <ArrowLeftLinear size={16} />
              </IconButton>
              <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">
                Edit Category
              </h1>
            </div>
            <Breadcrumbs
              items={[
                { label: "Dashboard", href: "/templates/ecommerce" },
                { label: "Categories", href: CATEGORY_LIST_PATH },
                { label: "Edit Category" },
              ]}
            />
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="tertiary"
              iconLeft={<CloseIcon size={16} />}
              onClick={() => router.push(CATEGORY_LIST_PATH)}
            >
              Cancel
            </Button>
            <Button type="submit" iconLeft={<CheckIcon size={16} />}>
              Save
            </Button>
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-4 lg:flex-row lg:items-start">
          <Panel variant="custom" className="flex-1 bg-background rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
            <h3 className="text-lg font-semibold text-fg-black mb-5">
              General Information
            </h3>
            <TextField
              id={CATEGORY_NAME_FIELD_ID}
              label="Category Name"
              value={name}
              onChange={(value) => {
                setName(value);
                setNameError("");
              }}
              state={nameError ? "error" : "idle"}
              errorMessage={nameError}
              shape="pill"
            />
            {isRenaming && linkedProductCount > 0 && !nameError && (
              <p className="mt-2 text-sm text-fg-grey-700">
                {linkedProductCount} {linkedProductCount === 1 ? "product stays" : "products stay"} linked and will show the new name.
              </p>
            )}
            <div className="mt-4">
              <TextArea
                label="Description"
                value={description}
                onChange={setDescription}
                rows={6}
              />
            </div>
          </Panel>

          <Panel variant="custom" className="w-full lg:w-[266px] lg:shrink-0 bg-background rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
            <h3 className="text-lg font-semibold text-fg-black mb-5">Category</h3>
            <p className="text-sm text-fg-grey-700 mb-1.5">Photo preview</p>
            <div className="flex flex-col items-center gap-4 py-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={category.imageUrl}
                alt={category.name}
                className="w-[100px] h-[100px] rounded-xl object-cover"
              />
              <p className="text-sm text-center text-fg-grey-700 leading-5">
                Image upload isn&apos;t available in this demo. The current photo is kept when you save.
              </p>
            </div>
          </Panel>
        </div>
      </form>
    </div>
  );
}
