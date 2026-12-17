"use client";

import { Panel } from "@aideui/core";
import { useState, useMemo } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { PenLinear, PenNewSquareLinear } from "@aideui/core/icons";
import {
  Breadcrumbs,
  Button,
  DataTable,
  FilterGroup,
  FilterPanel,
  IconButton,
  StatusBadge,
  CellNumber,
  CellImageText,
  ToolbarSearchInput,
  ToolbarFilterButton,
  ToolbarShowSelect,
  StyledLink,
} from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { categoryKey, useShopRecords, type CategoryItem } from "../../_shop-records";
import { statusMap, type ProductInventoryItem } from "../../products/_inventory";
import { useLocalPage } from "@/app/templates/_shared/use-local-list";

const SHOW_PER_PAGE_OPTIONS = [
  { label: "5", value: "5" },
  { label: "10", value: "10" },
  { label: "25", value: "25" },
];

type ProductStatus = ProductInventoryItem["status"];
type StatusFilter = ProductStatus | "";

const STATUS_FILTER_OPTIONS: { label: string; value: StatusFilter }[] = [
  { label: "All statuses", value: "" },
  ...(Object.keys(statusMap) as ProductStatus[]).map((value) => ({ label: statusMap[value].label, value })),
];


const productHref = (product: ProductInventoryItem) => `/templates/ecommerce/products/${encodeURIComponent(product.id)}`;

function matchesSearch(product: ProductInventoryItem, query: string) {
  if (!query) return true;
  return [product.name, product.sku, product.variants].some((field) => field.toLowerCase().includes(query));
}

export default function CategoryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { categoryList } = useShopRecords();
  const category = categoryList.find((item) => item.id === id);
  if (!category) return <CategoryNotFound id={id} />;
  return <CategoryDetail key={category.id} category={category} />;
}

function CategoryNotFound({ id }: { id: string }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Category Not Found</h1>
        <Breadcrumbs
          items={[
            { label: "Dashboard", href: "/templates/ecommerce" },
            { label: "Categories", href: "/templates/ecommerce/categories" },
            { label: "Not Found" },
          ]}
        />
      </div>
      <Panel variant="custom" role="alert" className="bg-background rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
        <h2 className="text-xl font-semibold text-fg-black">This category does not exist</h2>
        <p className="mt-2 text-sm text-fg-grey-700 [overflow-wrap:anywhere]">
          No category exists with ID &ldquo;{id}&rdquo;. It may have been deleted.
        </p>
        <div className="mt-4">
          <StyledLink color="blue" href="/templates/ecommerce/categories">Back to Categories</StyledLink>
        </div>
      </Panel>
    </div>
  );
}

function StatusFilterPanel({ value, onApply, close }: {
  value: StatusFilter;
  onApply: (value: StatusFilter) => void;
  close: () => void;
}) {
  const [draft, setDraft] = useState<StatusFilter>(value);
  return (
    <FilterPanel
      title="Filter products"
      resetLabel="Reset"
      cancelLabel="Cancel"
      applyLabel="Apply"
      onReset={() => setDraft("")}
      onCancel={close}
      onApply={() => {
        onApply(draft);
        close();
      }}
    >
      <FilterGroup
        title="Status"
        defaultOpen
        content={{
          type: "radio",
          options: STATUS_FILTER_OPTIONS.map((option) => ({ ...option, checked: option.value === draft })),
          onSelect: (next) => setDraft(next as StatusFilter),
        }}
      />
    </FilterPanel>
  );
}

function CategoryDetail({ category }: { category: CategoryItem }) {
  const router = useRouter();
  const { productList } = useShopRecords();
  const [showPerPage, setShowPerPage] = useState("5");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");

  const linkedProducts = useMemo(() => {
    const key = categoryKey(category.name);
    return productList.filter((product) => categoryKey(product.category) === key);
  }, [productList, category.name]);

  const query = search.trim().toLowerCase();
  const visibleProducts = useMemo(
    () => linkedProducts.filter((product) => (!status || product.status === status) && matchesSearch(product, query)),
    [linkedProducts, status, query]
  );
  const isFiltered = Boolean(query || status);

  const pagination = useLocalPage(visibleProducts, Number(showPerPage));

  function changeFilter(update: () => void) {
    update();
    pagination.onPageChange(1);
  }

  function resetFilters() {
    changeFilter(() => {
      setSearch("");
      setStatus("");
    });
  }

  const columns: ColumnDef<ProductInventoryItem>[] = useMemo(
    () => [
      {
        key: "product",
        header: "Product",
        width: "w-60",
        render: (row) => (
          <Link href={productHref(row)} className="block">
            <CellImageText src={row.imageUrl} title={row.name} subtitle={`SKU ${row.sku} · ${row.variants}`} />
          </Link>
        ),
      },
      {
        key: "stock",
        header: "Stock",
        valueKind: "number",
        width: "w-[120px]",
        render: (row) => <CellNumber value={String(row.stock)} />,
      },
      {
        key: "price",
        header: "Price",
        valueKind: "number",
        width: "w-[120px]",
        render: (row) => <CellNumber value={`$${row.price.toFixed(2)}`} />,
      },
      {
        key: "status",
        header: "Status",
        width: "w-[140px]",
        render: (row) => {
          const meta = statusMap[row.status];
          return <StatusBadge label={meta.label} color={meta.color} />;
        },
      },
      {
        key: "actions",
        header: "",
        width: "w-[64px]",
        render: (row) => (
          <IconButton
            variant="ghost"
            shape="square"
            size="sm"
            aria-label={`Edit product ${row.name}`}
            onClick={() => router.push(`${productHref(row)}/edit`)}
          >
            <PenLinear size={16} />
          </IconButton>
        ),
      },
    ],
    [router]
  );

  const emptyState = isFiltered ? (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      <p className="text-sm text-fg-grey-700">
        No products in this category match the current search or status filter.
      </p>
      <Button variant="tertiary" onClick={resetFilters}>Reset filters</Button>
    </div>
  ) : (
    <p className="py-6 text-center text-sm text-fg-grey-700">
      No products are assigned to this category yet.
    </p>
  );

  const statusLabel = status ? `Status: ${statusMap[status].label}` : "Status";

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
        <div className="flex flex-col gap-1">
          <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Category Details</h1>
          <Breadcrumbs
            items={[
              { label: "Dashboard", href: "/templates/ecommerce" },
              { label: "Categories", href: "/templates/ecommerce/categories" },
              { label: category.name },
            ]}
          />
        </div>
        <div className="flex items-center gap-3">
          <Button
            iconLeft={<PenNewSquareLinear size={16} />}
            onClick={() => router.push(`/templates/ecommerce/categories/${encodeURIComponent(category.id)}/edit`)}
          >
            Edit
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col items-stretch gap-4 lg:flex-row lg:items-start">
        {/* Left: Category Info */}
        <Panel variant="custom" className="w-full lg:w-[320px] lg:shrink-0 bg-background rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-5">
          <img
            src={category.imageUrl}
            alt={category.name}
            className="w-full h-[280px] rounded-xl object-cover"
          />
          <h3 className="text-display-l font-semibold text-fg-black mt-5 [overflow-wrap:anywhere]">{category.name}</h3>
          <p className="text-sm text-fg-grey-700 mt-2 leading-5 [overflow-wrap:anywhere]">
            {category.description || "No description"}
          </p>
          <div className="h-px bg-fg-grey-200 my-4" />
          <div className="flex flex-col gap-3">
            <div>
              <p className="text-sm text-fg-grey-700">Products</p>
              <p className="text-sm font-medium text-fg-black mt-0.5">{linkedProducts.length.toLocaleString("en-US")}</p>
            </div>
            <div>
              <p className="text-sm text-fg-grey-700">Stock across products</p>
              <p className="text-sm font-medium text-fg-black mt-0.5">{category.stock}</p>
            </div>
            <div>
              <p className="text-sm text-fg-grey-700">Recorded sales</p>
              <p className="text-sm font-medium text-fg-black mt-0.5">{category.sales}</p>
              <p className="text-xs text-fg-grey-700 mt-1 leading-4">
                Category-level figure from the sample record. Per-product sales history isn&apos;t part of this demo.
              </p>
            </div>
            <div>
              <p className="text-sm text-fg-grey-700">Added</p>
              <p className="text-sm font-medium text-fg-black mt-0.5">{category.added}</p>
            </div>
          </div>
        </Panel>

        {/* Right: Products in Category */}
        <div className="flex-1 min-w-0">
          <p className="mb-4 text-sm text-fg-grey-700" aria-live="polite">
            {isFiltered
              ? `${visibleProducts.length} of ${linkedProducts.length} products in this category match.`
              : `${linkedProducts.length} ${linkedProducts.length === 1 ? "product" : "products"} assigned to this category in the product list.`}
          </p>
          <div className="mb-4 flex items-center justify-between gap-3 max-xl:flex-col max-xl:items-stretch">
            <ToolbarSearchInput
              placeholder="Search name or SKU..."
              ariaLabel="Search products in this category"
              value={search}
              onChange={(value) => changeFilter(() => setSearch(value))}
            />
            <div className="flex items-center gap-3">
              <ToolbarFilterButton
                label={statusLabel}
                panel={(close) => (
                  <StatusFilterPanel value={status} close={close} onApply={(next) => changeFilter(() => setStatus(next))} />
                )}
              />
              <ToolbarShowSelect
                locale="en"
                value={showPerPage}
                options={SHOW_PER_PAGE_OPTIONS}
                onChange={(value) => {
                  setShowPerPage(value);
                  pagination.onPageChange(1);
                }}
              />
            </div>
          </div>

          <DataTable<ProductInventoryItem>
            getRowKey={(row) => row.id}
            locale="en"
            columns={columns}
            emptyState={emptyState}
            {...pagination}
          />
        </div>
      </div>
    </div>
  );
}
