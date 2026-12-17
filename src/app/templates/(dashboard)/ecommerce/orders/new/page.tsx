"use client";

import { Panel } from "@aideui/core";
import { useRef, useState } from "react";
import { useShopPhoto } from "../../_shop-photo";
import { useRouter } from "next/navigation";
import {
  Breadcrumbs,
  Button,
  IconButton,
  TextField,
  TextArea,
  SelectOption,
  ConfirmationDialog,
  CloseIcon,
  CheckIcon,
} from "@aideui/core";
import {
  DangerTriangleLinear,
  ArrowLeftLinear,
} from "@aideui/core/icons";
import { useShopRecords } from "../../_shop-records";
import {
  buildNewOrder,
  formatMoney,
  nextOrderId,
  orderCategoryOptions,
  orderPaymentOptions,
  orderShippingOptions,
  parsePriceToCents,
  parseQuantity,
  reserveOrderId,
  validateNewOrder,
  type NewOrderErrors,
  type NewOrderInput,
} from "../_orders";

const ORDERS_HREF = "/templates/ecommerce/orders";

const emptyOrderInput: NewOrderInput = {
  productName: "",
  description: "",
  category: "",
  price: "",
  quantity: "1",
  customerName: "",
  customerEmail: "",
  customerPhone: "",
  shippingAddress: "",
  paymentMethod: "",
  shippingMethod: "",
};

export default function AddOrderPage() {
  const router = useRouter();
  const photo = useShopPhoto();
  const { orderList, setOrderList } = useShopRecords();
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [input, setInput] = useState<NewOrderInput>(emptyOrderInput);
  const [errors, setErrors] = useState<NewOrderErrors>({});
  const hasSavedRef = useRef(false);

  const updateField = (field: keyof NewOrderInput) => (value: string) => {
    setInput(current => ({ ...current, [field]: value }));
    setErrors(current => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const fieldState = (field: keyof NewOrderInput) => ({
    state: errors[field] ? ("error" as const) : ("idle" as const),
    errorMessage: errors[field],
  });

  const priceCents = parsePriceToCents(input.price);
  const quantity = parseQuantity(input.quantity);
  const totalPreview =
    priceCents !== undefined && quantity !== undefined && Number.isSafeInteger(priceCents * quantity)
      ? formatMoney((priceCents * quantity) / 100)
      : "—";
  const errorCount = Object.keys(errors).length;

  function requestSave() {
    const fieldErrors = validateNewOrder(input);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length === 0) setIsSaveModalOpen(true);
  }

  function saveOrder() {
    setIsSaveModalOpen(false);
    if (hasSavedRef.current) return;
    const result = buildNewOrder(input, nextOrderId(orderList), new Date());
    if (!result.order) {
      setErrors(result.errors);
      return;
    }
    const order = { ...result.order, imageUrl: photo.save(result.order.imageUrl) };
    hasSavedRef.current = true;
    reserveOrderId(order.id);
    setOrderList(list => (list.some(item => item.id === order.id) ? list : [order, ...list]));
    router.push(ORDERS_HREF);
  }

  const leave = () => router.push(ORDERS_HREF);

  return (
    <>
      {isSaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <ConfirmationDialog
            title="Save Changes?"
            description="Do you want to save this order? This action can't be undone"
            color="blue"
            icon={<DangerTriangleLinear size={24} color={"var(--fg-blue-500)"} />}
            confirmLabel="Yes, Save"
            cancelLabel="Don't Save"
            onConfirm={saveOrder}
            onCancel={() => setIsSaveModalOpen(false)}
          />
        </div>
      )}

      <div className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <IconButton aria-label="Back to orders" variant="tertiary" color="blue" shape="circle" onClick={leave}>
              <ArrowLeftLinear size={16} />
            </IconButton>
            <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Add Order</h1>
          </div>
          <Breadcrumbs
            items={[
              { label: "Dashboard", href: "/templates/ecommerce" },
              { label: "Orders", href: ORDERS_HREF },
              { label: "Add Order" },
            ]}
          />
        </div>
        <div className="flex items-center gap-3">
          <Button variant="tertiary" iconLeft={<CloseIcon size={16} />} onClick={leave}>
            Cancel
          </Button>
          <Button iconLeft={<CheckIcon size={16} />} onClick={requestSave}>
            Save
          </Button>
        </div>
      </div>

      {errorCount > 0 && (
        <p role="alert" className="mt-4 text-sm font-medium text-fg-red">
          {errorCount === 1 ? "1 field needs attention" : `${errorCount} fields need attention`} before this order can be saved.
        </p>
      )}

      <div className="mt-6 flex flex-col items-stretch gap-4 lg:flex-row lg:items-start">
        {/* Left - main form */}
        <div className="flex-1 flex flex-col gap-4">
          {/* Product Information */}
          <Panel variant="custom" className="rounded-card outline outline-1 outline-fg-grey-200 bg-background p-6">
            <h3 className="text-lg font-semibold text-fg-black mb-5">
              Product Information
            </h3>

            <div className="flex flex-col gap-4">
              <TextField
                label="Product Name"
                placeholder="Enter product name"
                value={input.productName}
                onChange={updateField("productName")}
                {...fieldState("productName")}
              />
              <TextArea
                label="Description"
                placeholder="Enter product description"
                value={input.description}
                onChange={updateField("description")}
                rows={4}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectOption
                  label="Category"
                  options={orderCategoryOptions}
                  value={input.category}
                  placeholder="Select category"
                  onChange={updateField("category")}
                  {...fieldState("category")}
                />
                <TextField
                  label="Price"
                  placeholder="$0.00"
                  value={input.price}
                  onChange={updateField("price")}
                  {...fieldState("price")}
                />
              </div>
              <TextField
                label="Quantity"
                placeholder="1"
                value={input.quantity}
                onChange={updateField("quantity")}
                {...fieldState("quantity")}
              />
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-fg-grey-700">Order Total</span>
                <span className="font-semibold text-fg-black">{totalPreview}</span>
              </div>
            </div>
          </Panel>

          {/* Customer Information */}
          <Panel variant="custom" className="rounded-card outline outline-1 outline-fg-grey-200 bg-background p-6">
            <h3 className="text-lg font-semibold text-fg-black mb-5">
              Customer Information
            </h3>

            <div className="flex flex-col gap-4">
              <TextField
                label="Customer Name"
                placeholder="Enter customer name"
                value={input.customerName}
                onChange={updateField("customerName")}
                {...fieldState("customerName")}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  label="Email"
                  placeholder="customer@email.com"
                  value={input.customerEmail}
                  onChange={updateField("customerEmail")}
                  {...fieldState("customerEmail")}
                />
                <TextField
                  label="Phone Number"
                  placeholder="+1 000 000 0000"
                  value={input.customerPhone}
                  onChange={updateField("customerPhone")}
                  {...fieldState("customerPhone")}
                />
              </div>
            </div>
          </Panel>

          {/* Shipping Details */}
          <Panel variant="custom" className="rounded-card outline outline-1 outline-fg-grey-200 bg-background p-6">
            <h3 className="text-lg font-semibold text-fg-black mb-5">
              Shipping Details
            </h3>

            <div className="flex flex-col gap-4">
              <TextArea
                label="Shipping Address"
                placeholder="Enter full shipping address"
                value={input.shippingAddress}
                onChange={updateField("shippingAddress")}
                rows={3}
                {...fieldState("shippingAddress")}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectOption
                  label="Payment Method"
                  options={orderPaymentOptions}
                  value={input.paymentMethod}
                  placeholder="Select payment"
                  onChange={updateField("paymentMethod")}
                  {...fieldState("paymentMethod")}
                />
                <SelectOption
                  label="Shipping Method"
                  options={orderShippingOptions}
                  value={input.shippingMethod}
                  placeholder="Select shipping"
                  onChange={updateField("shippingMethod")}
                  {...fieldState("shippingMethod")}
                />
              </div>
            </div>
          </Panel>
        </div>

        {/* Right sidebar - Product Image */}
        <Panel variant="custom" className="w-full lg:w-[266px] lg:shrink-0 rounded-card outline outline-1 outline-fg-grey-200 bg-background p-6">
          <h3 className="text-lg font-semibold text-fg-black mb-5">
            Product Image
          </h3>
          {photo.picker}
        </Panel>
      </div>
    </>
  );
}
