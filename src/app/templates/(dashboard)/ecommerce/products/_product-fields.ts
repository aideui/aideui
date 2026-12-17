export type ProductFieldErrors = Partial<Record<"name" | "basePrice" | "sku" | "quantity", string>>;

export const DUPLICATE_SKU_MESSAGE = "A product with this SKU already exists.";

export interface ProductFieldInput {
  name: string;
  basePrice: string;
  sku: string;
  quantity: string;
}

const MONEY_PATTERN = /^\d+(\.\d{1,2})?$/;
const WHOLE_NUMBER_PATTERN = /^\d+$/;

/** Non-negative amount with up to two decimals whose value in cents is a safe integer; null otherwise. */
export function parseMoneyAmount(value: string): number | null {
  const trimmed = value.trim();
  if (!MONEY_PATTERN.test(trimmed)) return null;
  const [wholePart, fractionPart = ""] = trimmed.split(".");
  const cents = Number(wholePart) * 100 + Number(fractionPart.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents)) return null;
  return cents / 100;
}

/** True when another product (not `excludeId`) already uses this SKU, ignoring case and surrounding spaces. */
export function isDuplicateSku(
  products: ReadonlyArray<{ id: string; sku: string }>,
  sku: string,
  excludeId?: string,
) {
  const normalizedSku = sku.trim().toLowerCase();
  return products.some(item => item.id !== excludeId && item.sku.trim().toLowerCase() === normalizedSku);
}

/** Whole number of 0 or more; null when blank, malformed or beyond safe integer range. */
export function parseWholeNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!WHOLE_NUMBER_PATTERN.test(trimmed)) return null;
  const quantity = Number(trimmed);
  return Number.isSafeInteger(quantity) ? quantity : null;
}

export function parseProductFields(fields: ProductFieldInput) {
  const name = fields.name.trim();
  const sku = fields.sku.trim();
  const price = parseMoneyAmount(fields.basePrice);
  const stock = parseWholeNumber(fields.quantity);
  const errors: ProductFieldErrors = {};
  if (!name) errors.name = "Enter a product name.";
  if (price === null) errors.basePrice = "Enter a non-negative price with up to two decimal places.";
  if (!sku) errors.sku = "Enter a SKU.";
  if (stock === null) errors.quantity = "Enter a whole number of 0 or more.";
  return { errors, changes: { name, price: price ?? 0, sku, stock: stock ?? 0 } };
}
