import { isEmailAddress } from "@aideui/core";

export type OrderStatus = "processing" | "shipped" | "delivered" | "canceled";

export interface OrderItem {
  id: string;
  product: string;
  date: string;
  customer: string;
  email: string;
  total: number;
  payment: string;
  status: OrderStatus;
  imageUrl: string;
  /** Captured by the New order form; seeded orders omit these and fall back to `NOT_PROVIDED` or a single unit. */
  quantity?: number;
  unitPrice?: number;
  phone?: string;
  shippingAddress?: string;
  shippingMethod?: string;
  category?: string;
  description?: string;
}

const ORDER_THUMBNAIL_URL = "https://placehold.co/40x40/f8f8f8/333";

export const initialOrderList: OrderItem[] = [
  { id: "#302012", product: "Handmade Pouch", date: "2023-01-12", customer: "John Bushman", email: "Johnb@example.com", total: 121, payment: "Mastercard", status: "processing", imageUrl: "https://placehold.co/40x40/f8f8f8/333" },
  { id: "#302011", product: "Smartwatch E2", date: "2023-01-12", customer: "Ilham Budi A", email: "ilahmbudi@example.com", total: 590, payment: "Visa", status: "processing", imageUrl: "https://placehold.co/40x40/f8f8f8/333" },
  { id: "#302002", product: "Smartwatch E1", date: "2023-01-11", customer: "Mohammad Karim", email: "m_karim@example.com", total: 125, payment: "Transfer", status: "shipped", imageUrl: "https://placehold.co/40x40/f8f8f8/333" },
  { id: "#301901", product: "Headphone G1 Pro", date: "2023-01-10", customer: "Linda Blair", email: "lindablair@example.com", total: 348, payment: "Paypal", status: "delivered", imageUrl: "https://placehold.co/40x40/f8f8f8/333" },
  { id: "#301900", product: "iPhone X", date: "2023-01-09", customer: "Josh Adam", email: "josh_adam@example.com", total: 607, payment: "Visa", status: "canceled", imageUrl: "https://placehold.co/40x40/f8f8f8/333" },
  { id: "#301881", product: "Puma Shoes", date: "2023-01-05", customer: "Sin Tae", email: "sin_tae@example.com", total: 234, payment: "Visa", status: "delivered", imageUrl: "https://placehold.co/40x40/f8f8f8/333" },
  { id: "#301643", product: "Imac 2021", date: "2023-01-01", customer: "Rajesh Masri", email: "rajesh_m@example.com", total: 760, payment: "Transfer", status: "processing", imageUrl: "https://placehold.co/40x40/f8f8f8/333" },
  { id: "#301600", product: "Nike Shoes", date: "2022-12-24", customer: "Fajar Surya", email: "fsurya@example.com", total: 400, payment: "Mastercard", status: "delivered", imageUrl: "https://placehold.co/40x40/f8f8f8/333" },
  { id: "#301555", product: "Lego Car", date: "2022-12-02", customer: "Francis Greg", email: "francisg@example.com", total: 812, payment: "Paypal", status: "canceled", imageUrl: "https://placehold.co/40x40/f8f8f8/333" },
  { id: "#301002", product: "Skincare Alia 1", date: "2022-12-02", customer: "Linda Blair", email: "lindablair@example.com", total: 123, payment: "Paypal", status: "delivered", imageUrl: "https://placehold.co/40x40/f8f8f8/333" },
];

/** Legacy documented route `/orders/1` (and `/orders/1/invoice`) maps to the first seeded order. */
const LEGACY_FIRST_ROW_ID = "1";

export const NOT_PROVIDED = "Not provided";

export const orderSlug = (order: OrderItem) => order.id.replace(/^#/, "");

export const orderHref = (order: OrderItem) => `/templates/ecommerce/orders/${orderSlug(order)}`;

export function findOrderByRouteId(
  routeId: string | string[] | undefined,
  orderList: OrderItem[] = initialOrderList,
): OrderItem | undefined {
  const raw = Array.isArray(routeId) ? routeId[0] : routeId;
  if (!raw) return undefined;
  const routeSlug = raw.replace(/^(#|%23)/i, "");
  // Resolve the legacy alias by identity so deleting the seeded order never exposes another one.
  const slug = routeSlug === LEGACY_FIRST_ROW_ID ? orderSlug(initialOrderList[0]) : routeSlug;
  return orderList.find(order => orderSlug(order) === slug);
}

export const formatMoney = (value: number) =>
  `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const statusLabel = (status: OrderStatus) => status.charAt(0).toUpperCase() + status.slice(1);

export const invoiceIdFor = (order: OrderItem) => `INV${orderSlug(order)}`;

export interface OrderLine {
  key: string;
  name: string;
  priceLine: string;
  total: string;
  imageUrl: string;
}

/** Orders carry a single product; seeded orders have no breakdown, so their line is one unit at the order total. */
export function orderLines(order: OrderItem): OrderLine[] {
  const quantity = order.quantity ?? 1;
  const unitPrice = order.unitPrice ?? order.total;
  return [
    {
      key: orderSlug(order),
      name: order.product,
      priceLine: `${quantity} x ${formatMoney(unitPrice)}`,
      total: formatMoney(order.total),
      imageUrl: order.imageUrl.replace("/40x40/", "/64x64/"),
    },
  ];
}

export const orderSummaryLines = (order: OrderItem) => [{ label: "Subtotal", value: formatMoney(order.total) }];

export const orderPaymentOptions = [
  { label: "Bank Transfer", value: "Transfer" },
  { label: "Visa", value: "Visa" },
  { label: "Mastercard", value: "Mastercard" },
  { label: "Paypal", value: "Paypal" },
];

export const orderShippingOptions = [
  { label: "Regular", value: "Regular" },
  { label: "Express", value: "Express" },
  { label: "Same Day", value: "Same Day" },
];

export const orderCategoryOptions = [
  { label: "Electronics", value: "Electronics" },
  { label: "Clothing", value: "Clothing" },
  { label: "Accessories", value: "Accessories" },
  { label: "Home & Garden", value: "Home & Garden" },
];

export interface NewOrderInput {
  productName: string;
  description: string;
  category: string;
  price: string;
  quantity: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  paymentMethod: string;
  shippingMethod: string;
}

export type NewOrderErrors = Partial<Record<keyof NewOrderInput, string>>;

const PRICE_PATTERN = /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/;
const QUANTITY_PATTERN = /^[1-9]\d*$/;
const PHONE_PATTERN = /^\+?[\d\s().-]+$/;

/** Parses "$1,234.5" style input to integer cents; returns undefined for anything that is not a positive amount. */
export function parsePriceToCents(raw: string): number | undefined {
  const text = raw.trim().replace(/^\$\s*/, "");
  const match = PRICE_PATTERN.exec(text);
  if (!match) return undefined;
  const [whole, fraction = ""] = text.replace(/,/g, "").split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : undefined;
}

export function parseQuantity(raw: string): number | undefined {
  const text = raw.trim();
  if (!QUANTITY_PATTERN.test(text)) return undefined;
  const quantity = Number(text);
  return Number.isSafeInteger(quantity) ? quantity : undefined;
}

const isAllowed = (value: string, options: { value: string }[]) => options.some(option => option.value === value);

export function validateNewOrder(input: NewOrderInput): NewOrderErrors {
  const errors: NewOrderErrors = {};
  if (!input.productName.trim()) errors.productName = "Enter a product name.";
  if (input.category && !isAllowed(input.category, orderCategoryOptions)) errors.category = "Select a listed category.";

  const priceCents = parsePriceToCents(input.price);
  if (priceCents === undefined) errors.price = "Enter a price above $0 with up to two decimal places.";
  const quantity = parseQuantity(input.quantity);
  if (quantity === undefined) errors.quantity = "Enter a whole number of 1 or more.";
  if (priceCents !== undefined && quantity !== undefined && !Number.isSafeInteger(priceCents * quantity)) {
    errors.quantity = "The order total is too large. Lower the quantity or price.";
  }

  if (!input.customerName.trim()) errors.customerName = "Enter the customer's name.";
  const email = input.customerEmail.trim();
  if (!email) errors.customerEmail = "Enter the customer's email.";
  else if (!isEmailAddress(email)) errors.customerEmail = "Enter a valid email address.";
  const phone = input.customerPhone.trim();
  if (phone && (!PHONE_PATTERN.test(phone) || phone.replace(/\D/g, "").length < 7)) {
    errors.customerPhone = "Enter a valid phone number or leave it blank.";
  }

  if (!input.shippingAddress.trim()) errors.shippingAddress = "Enter a shipping address.";
  if (!isAllowed(input.paymentMethod, orderPaymentOptions)) errors.paymentMethod = "Select a payment method.";
  if (!isAllowed(input.shippingMethod, orderShippingOptions)) errors.shippingMethod = "Select a shipping method.";
  return errors;
}

/** Order numbers are never reissued within a session, even after the newest order is deleted. */
let highestIssuedOrderNumber = 0;

const orderNumber = (order: OrderItem) => {
  const slug = orderSlug(order);
  return /^\d+$/.test(slug) ? Number(slug) : 0;
};

export function nextOrderId(orderList: OrderItem[]): string {
  const highest = Math.max(highestIssuedOrderNumber, ...initialOrderList.map(orderNumber), ...orderList.map(orderNumber));
  return `#${highest + 1}`;
}

/** Records an issued ID so later `nextOrderId` calls skip it; call once per committed order. */
export function reserveOrderId(id: string) {
  const slug = id.replace(/^#/, "");
  if (/^\d+$/.test(slug)) highestIssuedOrderNumber = Math.max(highestIssuedOrderNumber, Number(slug));
}

export const localIsoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export type NewOrderResult = { errors: NewOrderErrors; order?: undefined } | { errors: Record<string, never>; order: OrderItem };

/** Validates the form and builds a processing order whose total is exactly quantity x unit price in cents. */
export function buildNewOrder(input: NewOrderInput, id: string, date: Date): NewOrderResult {
  const errors = validateNewOrder(input);
  const priceCents = parsePriceToCents(input.price);
  const quantity = parseQuantity(input.quantity);
  if (Object.keys(errors).length > 0 || priceCents === undefined || quantity === undefined) return { errors };

  const optional = (value: string) => value.trim() || undefined;
  const order: OrderItem = {
    id,
    product: input.productName.trim(),
    date: localIsoDate(date),
    customer: input.customerName.trim(),
    email: input.customerEmail.trim(),
    total: (priceCents * quantity) / 100,
    payment: input.paymentMethod,
    status: "processing",
    imageUrl: ORDER_THUMBNAIL_URL,
    quantity,
    unitPrice: priceCents / 100,
    phone: optional(input.customerPhone),
    shippingAddress: input.shippingAddress.trim(),
    shippingMethod: input.shippingMethod,
    category: optional(input.category),
    description: optional(input.description),
  };
  return { errors: {}, order };
}
