import { supabase } from "@/integrations/supabase/client";

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  images: string[];
  description?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  seo_keywords?: string[];
  product_sizes?: ProductSize[];
  /** Optional override photo used instead of `images` on this product's page in the catalog PDF. */
  pdf_image_url?: string | null;
  /** A kit sold at one price: a single product_sizes row, no per-size pricing. */
  is_set?: boolean;
  /** Free-text contents of the kit, e.g. "1 vaso G + 2 vasos M". */
  set_items?: string | null;
};

/** Label and stored name of the single size row of a set. */
export const SET_SIZE_LABEL = "Kit";
export const SET_SIZE_NAME = `${SET_SIZE_LABEL} | Conjunto`;

export function validSalePrice(size: Pick<ProductSize, "base_price" | "sale_price">) {
  const regular = Number(size.base_price);
  const sale = size.sale_price == null ? null : Number(size.sale_price);
  return Number.isFinite(sale) && sale! > 0 && sale! < regular ? sale : null;
}

export function currentPrice(size: Pick<ProductSize, "base_price" | "sale_price">) {
  return validSalePrice(size) ?? Number(size.base_price);
}

const SIZE_CODES = ["P", "M", "G", "GG", "XG", "XXG"];

/** Size as shown on the site: code (P, M, G...) before the dash, then the measures. */
export function sizeDisplayLabel(
  size: { name?: string | null; size?: string | null },
  index: number,
  total: number,
) {
  const value = size.name ?? size.size ?? "";
  if (value === SET_SIZE_NAME) return SET_SIZE_LABEL;
  const separator = value.indexOf("|");
  if (separator >= 0)
    return `${value.slice(0, separator).trim()} — ${value.slice(separator + 1).trim()}`;
  const code =
    total === 1 ? "Único" : total <= SIZE_CODES.length ? SIZE_CODES[index] : String(index + 1);
  return value ? `${code} — ${value}` : code;
}

export function productPriceRange(product: Pick<Product, "product_sizes">) {
  const sizes = (product.product_sizes ?? []).filter((size) => Number(size.base_price) > 0);
  if (!sizes.length) return null;
  const prices = sizes.map(currentPrice);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function formatBRL(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function productDescriptionToText(description: string | null | undefined): string {
  if (!description) return "";

  return description
    .replace(/\\r\\n|\\n|\\r/g, "\n")
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/p\s*>|<\/li\s*>|<\/h[1-6]\s*>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
export type ProductSize = {
  id: string;
  product_id: string;
  name: string;
  /**
   * The original size value imported from WooCommerce CSV.
   * May be identical to `name` but is kept for backward compatibility.
   */
  size?: string;
  base_price: number;
  sale_price: number | null;
  sort_order: number;
  /** When set, this size also gets its own card on listings (same product page). */
  card_name?: string | null;
  card_image?: string | null;
};

export type ProductOption = {
  id: string;
  name: string;
  sort_order: number;
};

export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Public category URLs may preserve a legacy SEO slug independently of the label. */
export function categorySlug(category: string): string {
  const slug = slugify(category);
  return slug === "vasos" ? "vasos-de-concreto" : slug;
}

export async function fetchProductsByCategory(category: string, limit = 8): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select(
      "id, slug, name, category, images, is_set, product_sizes(id, product_id, name, size, base_price, sale_price, sort_order)",
    )
    .eq("category", category)
    .eq("active", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []) as Product[];
}

export async function fetchProductsBySlugs(slugs: string[]): Promise<Product[]> {
  if (slugs.length === 0) return [];
  const { data, error } = await supabase
    .from("products")
    .select(
      "id, slug, name, category, images, product_sizes(id, product_id, name, size, base_price, sale_price, sort_order)",
    )
    .in("slug", slugs)
    .eq("active", true);
  if (error) throw error;
  const order = new Map(slugs.map((slug, index) => [slug, index]));
  return ((data ?? []) as Product[]).sort(
    (a, b) => (order.get(a.slug) ?? 999) - (order.get(b.slug) ?? 999),
  );
}

export type CategoryCard = {
  name: string;
  slug: string;
  count: number;
  image: string | null;
};

export async function fetchCategoryCards(categories: readonly string[]): Promise<CategoryCard[]> {
  const { data, error } = await supabase
    .from("products")
    .select("category, images")
    .in("category", [...categories])
    .eq("active", true)
    .order("created_at", { ascending: false });
  if (error) throw error;

  return categories.map((name) => {
    const products = (data ?? []).filter((product) => product.category === name);
    const image = products.find((product) => product.images?.[0])?.images?.[0] ?? null;
    return { name, slug: categorySlug(name), count: products.length, image };
  });
}

export async function fetchCategories(): Promise<string[]> {
  const { data, error } = await supabase
    .from("products")
    .select("category")
    .eq("active", true)
    .not("category", "is", null);
  if (error) throw error;
  const set = new Set<string>();
  for (const r of data ?? []) {
    if (r.category) set.add(r.category);
  }
  return Array.from(set).sort();
}

export async function fetchCategoryCover(category: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("categories")
    .select("cover_image")
    .eq("name", category)
    .maybeSingle();

  if (error) throw error;
  return data?.cover_image ?? null;
}

export type ProductWithSizes = Product & {
  product_sizes: ProductSize[];
  product_finishes?: ProductOption[];
  product_colors?: ProductOption[];
};

async function resolveCategoryBySlug(slugOrName: string): Promise<string | null> {
  const { data } = await supabase
    .from("products")
    .select("category")
    .eq("active", true)
    .not("category", "is", null);
  const normalized = slugify(slugOrName);
  const match = (data ?? [])
    .map((r) => r.category as string)
    .find((c) => c && (slugify(c) === normalized || categorySlug(c) === normalized));
  return match ?? null;
}

export async function fetchProductsWithSizes(params: {
  category?: string;
  search?: string;
}): Promise<ProductWithSizes[]> {
  let matchedCategory: string | null = null;
  if (params.category) {
    matchedCategory = await resolveCategoryBySlug(params.category);
    if (!matchedCategory) return [];
  }

  const run = (sizeColumns: string) => {
    let q = supabase
      .from("products")
      .select(
        `id, slug, name, category, images, description, is_set, set_items, product_sizes(${sizeColumns}), product_finishes(id, name, sort_order), product_colors(id, name, sort_order)`,
      )
      .eq("active", true);
    if (matchedCategory) q = q.eq("category", matchedCategory);
    if (params.search) q = q.ilike("name", `%${params.search}%`);
    return matchedCategory
      ? q.order("created_at", { ascending: false }).order("name")
      : q.order("name");
  };

  const baseColumns = "id, product_id, name, size, base_price, sale_price, sort_order";
  let { data, error } = await run(`${baseColumns}, card_name, card_image`);
  // Until the card_name/card_image migration is applied, fall back to the old column set so
  // no listing page breaks.
  if (error) ({ data, error } = await run(baseColumns));
  if (error) throw error;
  return (data ?? []) as unknown as ProductWithSizes[];
}

/**
 * Products with a catalog-PDF override photo set. A separate, narrow query — kept apart
 * from `fetchProductsWithSizes` (used by every product listing) so a not-yet-migrated
 * `pdf_image_url` column can never break those pages, only this one feature.
 */
export async function fetchProductPdfImages(): Promise<
  Array<{ id: string; pdf_image_url: string | null }>
> {
  const { data, error } = await supabase
    .from("products")
    .select("id, pdf_image_url")
    .not("pdf_image_url", "is", null);
  if (error) {
    const message = error.message?.toLowerCase() ?? "";
    if (
      error.code === "PGRST204" ||
      message.includes("pdf_image_url") ||
      message.includes("schema cache") ||
      message.includes("could not find")
    ) {
      return [];
    }
    throw error;
  }
  return (data ?? []) as Array<{ id: string; pdf_image_url: string | null }>;
}

export type ProductDetail = ProductWithSizes & {
  product_finishes: ProductOption[];
  product_colors: ProductOption[];
};

/**
 * The product's YouTube link lives in its own query so a database without the `video_url`
 * column yet can never break the product page.
 */
export async function fetchProductVideoUrl(slug: string): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("video_url")
      .eq("slug", slug)
      .eq("active", true)
      .maybeSingle();
    if (error) return null;
    return ((data as { video_url?: string | null } | null)?.video_url ?? "").trim() || null;
  } catch {
    return null;
  }
}

export async function fetchProductBySlug(slug: string): Promise<ProductDetail | null> {
  const withSeo = await supabase
    .from("products")
    .select(
      "id, slug, name, category, images, description, is_set, set_items, meta_title, meta_description, seo_keywords, product_sizes(id, product_id, name, size, base_price, sale_price, sort_order), product_finishes(id, name, sort_order), product_colors(id, name, sort_order)",
    )
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();
  if (!withSeo.error) return (withSeo.data as ProductDetail | null) ?? null;
  const message = withSeo.error.message.toLowerCase();
  if (
    !message.includes("meta_title") &&
    !message.includes("meta_description") &&
    !message.includes("seo_keywords") &&
    !message.includes("is_set") &&
    !message.includes("set_items")
  ) {
    throw withSeo.error;
  }
  const fallback = await supabase
    .from("products")
    .select(
      "id, slug, name, category, images, description, product_sizes(id, product_id, name, size, base_price, sale_price, sort_order), product_finishes(id, name, sort_order), product_colors(id, name, sort_order)",
    )
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();
  if (fallback.error) throw fallback.error;
  return (fallback.data as ProductDetail | null) ?? null;
}

export function parseDims(str: string): {
  altura: string;
  largura: string;
  comprimento: string;
} | null {
  // Exemplo: "30x40x50cm" -> { altura: "30cm", largura: "40cm", comprimento: "50cm" }
  const dims = str.match(/(\d+)\D*(\d+)\D*(\d+)\D*/);
  if (!dims) return null;

  return {
    altura: `${dims[1]}cm`,
    largura: `${dims[2]}cm`,
    comprimento: `${dims[3]}cm`,
  };
}

export type ListingCardProduct<T extends Product = Product> = T & {
  /** Unique React key: a product can appear in more than one card. */
  cardKey: string;
  /** Size the card opens on the product page (undefined = the product's default size). */
  cardSizeId?: string;
};

/**
 * Listings show one card per product, plus one extra card for every size (after the
 * first) that has a card name. The extra card has its own name/photo/price but links to
 * the same product page, opened on that size; the main card drops that size from its
 * price range.
 */
export function expandSizeCards<T extends Product>(products: T[]): ListingCardProduct<T>[] {
  return products.flatMap((product) => {
    const sizes = [...(product.product_sizes ?? [])].sort((a, b) => a.sort_order - b.sort_order);
    const extras = sizes.slice(1).filter((size) => size.card_name?.trim());
    if (extras.length === 0) return [{ ...product, cardKey: product.id }];
    const main: ListingCardProduct<T> = {
      ...product,
      cardKey: product.id,
      product_sizes: sizes.filter((size) => !extras.includes(size)),
    };
    const extraCards = extras.map((size): ListingCardProduct<T> => {
      const image = size.card_image?.trim();
      const images = product.images ?? [];
      return {
        ...product,
        name: size.card_name!.trim(),
        images: image ? [image, ...images.filter((item) => item !== image)] : images,
        product_sizes: [size],
        cardKey: `${product.id}:${size.id}`,
        cardSizeId: size.id,
      };
    });
    return [main, ...extraCards];
  });
}
