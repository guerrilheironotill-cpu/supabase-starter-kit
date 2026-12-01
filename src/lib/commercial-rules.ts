export type LeadInterest = "final" | "professional" | "reseller";
export type CustomerType = LeadInterest;
export type CommercialStatus = "pending" | "approved" | "suspended";
export type ProfessionalType =
  "architect" | "landscaper" | "interior_designer" | "gardener" | "other";

export const PROFESSIONAL_DISCOUNT = 0.15;
export const RESELLER_TIERS = [
  { minimum: 5_000, discount: 0.2 },
  { minimum: 10_000, discount: 0.25 },
  { minimum: 20_000, discount: 0.3 },
] as const;

export function normalizeLeadInterest(value: string | null | undefined): LeadInterest {
  if (value === "architect" || value === "professional") return "professional";
  if (value === "reseller") return "reseller";
  return "final";
}

export function discountedPrice(price: number, discount: number) {
  return Math.round(Number(price) * (1 - discount) * 100) / 100;
}

/**
 * Commercial partner discounts always start from the regular product price.
 * A public promotional price must never be combined with a professional or
 * reseller discount.
 */
export function commercialDiscountBase(basePrice: number, finishExtra = 0) {
  return Math.round((Number(basePrice) + Number(finishExtra)) * 100) / 100;
}

type DiscountableItem = {
  price: number;
  quantity: number;
  /** Regular (non-promotional) unit price, extras included. Falls back to `price`. */
  regularPrice?: number | null;
};

/**
 * Quote discount. A percentage is applied on each item's regular price; if the
 * promotional price is already lower, the promotional price stands (the customer
 * never pays more than the price shown on the site). A fixed amount comes off the subtotal.
 */
export function quoteDiscountAmount(
  items: DiscountableItem[],
  type: "percentage" | "fixed",
  value: number,
) {
  const safeValue = Math.max(0, Number(value) || 0);
  const subtotal = items.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0),
    0,
  );
  if (type === "fixed") return Math.round(Math.min(safeValue, Math.max(0, subtotal)) * 100) / 100;
  const rate = Math.min(safeValue, 100) / 100;
  const amount = items.reduce((sum, item) => {
    const price = Number(item.price) || 0;
    const regular = Number(item.regularPrice) > 0 ? Number(item.regularPrice) : price;
    const target = Math.min(price, discountedPrice(regular, rate));
    return sum + (price - target) * (Number(item.quantity) || 0);
  }, 0);
  return Math.round(amount * 100) / 100;
}

export function resellerDiscountForSubtotal(subtotal: number) {
  let discount = 0;
  for (const tier of RESELLER_TIERS) if (subtotal >= tier.minimum) discount = tier.discount;
  return discount;
}

export function authorizedCommercialDiscount(
  customerType: CustomerType,
  commercialStatus: CommercialStatus,
  productSubtotal: number,
) {
  if (commercialStatus !== "approved") return 0;
  if (customerType === "professional") return PROFESSIONAL_DISCOUNT;
  if (customerType === "reseller") return resellerDiscountForSubtotal(productSubtotal);
  return 0;
}

export type ResellerQuantityRow = {
  quantity: number;
  /** Reseller discount reached by this quantity (0 when none applies). */
  discount: number;
  /** True when the public promotional price is already lower than the discounted price. */
  promoApplies: boolean;
  unitPrice: number;
  total: number;
};

/**
 * Progressive reseller table by quantity. The tier is picked from the regular-price subtotal
 * (quantity x regular price); the promotional price stands when it is lower.
 * Rows run from 1 unit up to the first quantity that reaches the top tier.
 */
export function resellerQuantityTable(
  regularUnit: number,
  promoUnit: number,
  maxRows = 30,
): ResellerQuantityRow[] {
  const regular = Number(regularUnit) || 0;
  const promo = Number(promoUnit) > 0 ? Number(promoUnit) : regular;
  if (regular <= 0) return [];
  const topDiscount = RESELLER_TIERS[RESELLER_TIERS.length - 1].discount;
  const rows: ResellerQuantityRow[] = [];
  for (let quantity = 1; quantity <= maxRows; quantity += 1) {
    const discount = resellerDiscountForSubtotal(regular * quantity);
    const discounted = discountedPrice(regular, discount);
    const promoApplies = promo <= discounted;
    const unitPrice = promoApplies ? promo : discounted;
    rows.push({
      quantity,
      discount,
      promoApplies,
      unitPrice,
      total: Math.round(unitPrice * quantity * 100) / 100,
    });
    if (discount >= topDiscount) break;
  }
  return rows;
}
