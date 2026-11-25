/**
 * Noon FBN fees for the UAE and Saudi stores, transcribed from the Noon Seller Help Center
 * (referral fees from 10 Sep 2026, FBN outbound fees from 10 Sep 2026). Used by the BetterNoon profit calculator (https://betternoon.com/tools/noon-profit-calculator/),
 * so this repo and the calculator always show the same numbers. Plain TypeScript without imports, so Node.js 22.18+ can run it directly.
 */
export type Market = 'ae' | 'sa';
export const FEES_EFFECTIVE = '2026-09-10';
export const FEES_CHECKED = '2026-11-24';
export const FEE_SOURCES = {
  ae: 'https://helpcenter.noon.partners/en/category/fulfilled-by-noon-fbn/fulfilled-by-noon-fbn-fees-in-uae',
  sa: 'https://helpcenter.noon.partners/en/category/fulfilled-by-noon-fbn/fulfilled-by-noon-fbn-fees-in-ksa',
  outboundAe: 'https://helpcenter.noon.partners/en/category/fulfilled-by-noon-fbn/how-to-calculate-the-fbn-outbound-fee-and-the-inventory-removal-fee-in-uae',
  calculator: 'https://helpcenter.noon.partners/en/fees-revenue-calculator?tab=existing-product&country=ae',
};
export const MARKETS: Record<Market, { name: string; currency: 'AED' | 'SAR'; vat: number }> = {
  ae: { name: '阿联酋', currency: 'AED', vat: 0.05 },
  sa: { name: '沙特', currency: 'SAR', vat: 0.15 },
};
/** Every item sold pays at least this referral fee (1 AED / 1 SAR). */
export const MIN_REFERRAL_FEE = 1;

/**
 * flat: one rate. item: the whole item pays the rate of the band its price falls in.
 * portion: each part of the price pays its own band's rate (like income tax).
 */
export type Rule = { flat: number } | { item: [number, number][] } | { portion: [number, number][] };
export interface FeeCategory { id: string; label: string; ae: Rule; sa: Rule; note?: string }

const flat = (rate: number): Rule => ({ flat: rate });
const item = (limit: number, low: number, high: number): Rule => ({ item: [[limit, low], [Infinity, high]] });
const portion = (limit: number, low: number, high: number): Rule => ({ portion: [[limit, low], [Infinity, high]] });

/** Categories Chinese sellers list most often. Brand exceptions and product-subtype exceptions are not included. */
export const FEE_CATEGORIES: FeeCategory[] = [
  { id: 'home', label: '家居、厨房、卫浴、床品、家装、园艺', ae: flat(0.15), sa: flat(0.14) },
  { id: 'cleaning', label: '清洁与卫生用品', ae: item(50, 0.075, 0.14), sa: item(50, 0.08, 0.10) },
  { id: 'furniture', label: '家具', ae: portion(750, 0.15, 0.10), sa: portion(750, 0.15, 0.10) },
  { id: 'fashion', label: '服装、鞋', ae: flat(0.27), sa: flat(0.27) },
  { id: 'bags', label: '箱包（旅行箱除外）', ae: flat(0.25), sa: flat(0.25) },
  { id: 'luggage', label: '旅行箱', ae: flat(0.20), sa: flat(0.20) },
  { id: 'watches', label: '手表', ae: portion(5000, 0.15, 0.05), sa: portion(5000, 0.15, 0.05) },
  { id: 'eyewear', label: '眼镜', ae: flat(0.15), sa: flat(0.15) },
  { id: 'cosmetics', label: '彩妆', ae: item(50, 0.08, 0.15), sa: flat(0.15), note: '沙特按通用品牌（Generic）15% 计算；其他品牌为 10%。' },
  { id: 'personal-care', label: '护肤、美发、个人护理', ae: item(50, 0.08, 0.15), sa: flat(0.15), note: '沙特按通用品牌（Generic）15% 计算；其他品牌售价 50 SAR 以内 9%、以上 12.5%。' },
  { id: 'mobile-accessories', label: '手机配件', ae: flat(0.20), sa: item(50, 0.20, 0.15), note: '阿联酋按非头部品牌 20% 计算；头部品牌为 15%。' },
  { id: 'headphones', label: '耳机', ae: portion(250, 0.15, 0.08), sa: flat(0.20) },
  { id: 'wearables', label: '智能手表、手环', ae: flat(0.15), sa: flat(0.15) },
  { id: 'small-appliances', label: '小家电', ae: flat(0.13), sa: flat(0.15), note: '沙特按非头部品牌 15% 计算；头部品牌为 10%，部分电器另有费率。' },
  { id: 'baby', label: '母婴用品', ae: item(50, 0.08, 0.15), sa: item(50, 0.08, 0.15) },
  { id: 'toys', label: '玩具', ae: flat(0.14), sa: flat(0.14) },
  { id: 'pets', label: '宠物用品（宠物家具、玩具除外）', ae: flat(0.09), sa: flat(0.15) },
  { id: 'automotive', label: '汽车用品（影音、整车、车库设备除外）', ae: flat(0.12), sa: flat(0.12) },
  { id: 'sports', label: '运动（户外运动除外）', ae: flat(0.14), sa: flat(0.14) },
  { id: 'outdoor', label: '户外运动', ae: flat(0.15), sa: flat(0.14) },
  { id: 'stationery', label: '文具与办公用品', ae: flat(0.14), sa: flat(0.15) },
  { id: 'other', label: '其他类目', ae: flat(0.14), sa: flat(0.14) },
];

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Referral fee (VAT not included) for one item sold at `price`. */
export function referralFee(rule: Rule, price: number): number {
  let fee: number;
  if ('flat' in rule) fee = price * rule.flat;
  else if ('item' in rule) fee = price * rule.item.find(([limit]) => price <= limit)![1];
  else {
    fee = 0; let floor = 0;
    for (const [limit, rate] of rule.portion) { fee += Math.max(0, Math.min(price, limit) - floor) * rate; floor = limit; }
  }
  return round2(Math.max(MIN_REFERRAL_FEE, fee));
}

/** Readable rate, e.g. “15%”, “≤50 时 8%，以上 15%”, “≤750 的部分 15%，超出部分 10%”. */
export function describeRule(rule: Rule, currency: string): string {
  const pct = (rate: number) => `${Math.round(rate * 1000) / 10}%`;
  if ('flat' in rule) return pct(rule.flat);
  const [[limit, low], [, high]] = 'item' in rule ? rule.item : rule.portion;
  return 'item' in rule ? `售价 ≤${limit} ${currency} 时 ${pct(low)}，以上 ${pct(high)}` : `≤${limit} ${currency} 的部分 ${pct(low)}，超出部分 ${pct(high)}`;
}

/** FBN size tiers: longest, median and shortest side limits (cm), packaging weight (kg), maximum shipping weight (kg). */
export const SIZE_TIERS = [
  { id: 'small-envelope', label: '小信封件', sides: [20, 15, 1], packaging: 0.02, maxWeight: 0.1 },
  { id: 'standard-envelope', label: '标准信封件', sides: [33, 23, 2.5], packaging: 0.04, maxWeight: 0.5 },
  { id: 'large-envelope', label: '大信封件', sides: [33, 23, 5], packaging: 0.04, maxWeight: 1 },
  { id: 'standard-parcel', label: '标准包裹', sides: [45, 34, 26], packaging: 0.1, maxWeight: 12 },
  { id: 'oversize', label: '超大件', sides: [130, 34, 26], packaging: 0.24, maxWeight: 30 },
] as const;
export type SizeTier = (typeof SIZE_TIERS)[number]['id'];

/** [upper weight in kg, fee when the sale price is at most 25, fee above 25]. */
type Slab = [number, number, number];
const OUTBOUND: Record<Market, Record<SizeTier, Slab[]>> = {
  ae: {
    'small-envelope': [[0.1, 5.5, 7.5]],
    'standard-envelope': [[0.1, 6, 8], [0.25, 6.2, 8.2], [0.5, 6.5, 8.5]],
    'large-envelope': [[1, 7, 9]],
    'standard-parcel': [[0.25, 7.2, 9.2], [0.5, 7.5, 9.5], [1, 8.5, 10.5], [1.5, 9, 11], [2, 9.5, 11.5], [3, 10.5, 12.5]],
    oversize: [[1, 10.5, 12.5], [2, 11.5, 13.5], [3, 12.5, 14.5], [4, 13.5, 15.5], [5, 14.5, 16.5]],
  },
  sa: {
    'small-envelope': [[0.1, 5.5, 7.5]],
    'standard-envelope': [[0.1, 6, 8], [0.25, 6.2, 8.2], [0.5, 6.5, 8.5]],
    'large-envelope': [[1, 7, 9]],
    'standard-parcel': [[0.25, 7.2, 9.2], [0.5, 7.5, 9.5], [1, 8, 10], [1.5, 8.5, 11.5], [2, 9, 12], [3, 10, 13]],
    oversize: [[1, 10, 14], [2, 11, 15], [3, 12, 16], [4, 13, 17], [5, 14, 18]],
  },
};
/** Oversize parcels above 10 kg use fixed 5 kg bands up to 30 kg. */
const OVERSIZE_HEAVY: Record<Market, Slab[]> = {
  ae: [[15, 24.5, 26.5], [20, 29.5, 31.5], [25, 34.5, 36.5], [30, 39.5, 41.5]],
  sa: [[15, 24, 28], [20, 29, 33], [25, 34, 38], [30, 39, 43]],
};

export function sizeTier(dimensionsCm: [number, number, number], shippingWeightKg: number) {
  const [longest, median, shortest] = [...dimensionsCm].sort((a, b) => b - a);
  return SIZE_TIERS.find(tier => longest! <= tier.sides[0] && median! <= tier.sides[1] && shortest! <= tier.sides[2]
    && shippingWeightKg + tier.packaging <= tier.maxWeight + 1e-9) ?? null;
}

/**
 * FBN outbound fee per unit (VAT not included). Shipping weight = item weight + the tier's packaging weight, rounded to the
 * nearest 50 g. Returns null for extra-oversize and bulky items, whose current fees Noon does not publish in the table.
 */
export function fbnOutboundFee(market: Market, dimensionsCm: [number, number, number], weightKg: number, price: number) {
  const tier = sizeTier(dimensionsCm, weightKg);
  if (!tier) return null;
  const shipping = Math.round((weightKg + tier.packaging) * 20) / 20;
  const column = (market === 'ae' ? price <= 25 : price < 25) ? 1 : 2;
  const slabs = OUTBOUND[market][tier.id];
  const within = slabs.find(slab => shipping <= slab[0] + 1e-9);
  let fee: number;
  if (within) fee = within[column];
  else if (tier.id === 'standard-parcel') fee = slabs.at(-1)![column] + Math.ceil(shipping - 3 - 1e-9);
  else if (shipping <= 10 + 1e-9) fee = slabs.at(-1)![column] + Math.ceil(shipping - 5 - 1e-9);
  else {
    const heavy = OVERSIZE_HEAVY[market];
    const band = heavy.find(slab => shipping <= slab[0] + 1e-9);
    fee = band ? band[column] : heavy.at(-1)![column] + Math.ceil(shipping - 30 - 1e-9);
  }
  return { tier, shippingWeightKg: shipping, fee: round2(fee) };
}

export interface ProfitInput {
  market: Market; price: number; category: FeeCategory; fulfillmentFee: number;
  costCny: number; freightCny: number; otherCny: number; cnyPerUnit: number;
  /** Pay VAT on Noon's fees as a cost (true unless the seller is VAT registered and reclaims it). */
  feeVat: boolean;
}

/** Profit for one item. Referral fee is taken on the VAT-inclusive sale price, the conservative reading of Noon's terms. */
export function profit(input: ProfitInput) {
  const { vat } = MARKETS[input.market];
  const net = input.price / (1 + vat);
  const salesVat = input.price - net;
  const referral = referralFee(input.category[input.market], input.price);
  const feesVat = input.feeVat ? (referral + input.fulfillmentFee) * vat : 0;
  const goods = (input.costCny + input.freightCny + input.otherCny) * input.cnyPerUnit;
  const result = net - referral - input.fulfillmentFee - feesVat - goods;
  return {
    net: round2(net), salesVat: round2(salesVat), referral, fulfillment: round2(input.fulfillmentFee), feesVat: round2(feesVat),
    goods: round2(goods), profit: round2(result), margin: input.price > 0 ? result / input.price : 0, roi: goods > 0 ? result / goods : null,
  };
}

/** Lowest sale price (to 0.01) that reaches the target margin on the sale price, or null when no price under 100,000 does. */
export function priceForMargin(input: Omit<ProfitInput, 'price' | 'fulfillmentFee'>, targetMargin: number, fulfillmentFor: (price: number) => number) {
  const margin = (price: number) => profit({ ...input, price, fulfillmentFee: fulfillmentFor(price) }).margin;
  let low = 0.01, high = 100000;
  if (margin(high) < targetMargin) return null;
  for (let step = 0; step < 60; step += 1) {
    const middle = (low + high) / 2;
    if (margin(middle) >= targetMargin) high = middle; else low = middle;
  }
  return Math.ceil(high * 100) / 100;
}
