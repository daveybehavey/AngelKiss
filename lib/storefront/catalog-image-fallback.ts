import type { ProductCategory } from "@/lib/admin/products";

/**
 * Local marketing images served from `public/marketing/…` when a product has no
 * primary image in Supabase yet. Uploaded `product_images` always override these.
 * Only map images that accurately depict the product (never fall back to an
 * unrelated craft-fair booth photo).
 */

const FROG_CROCHET_PRODUCT = {
  path: "/marketing/products/product-01.jpg",
  alt: "Crochet frog with a small plant in a cozy handmade setup"
} as const;

function isFrogListing(product: {
  slug: string;
  name: string;
  category: ProductCategory;
}): boolean {
  if (product.category !== "handmade_crochet_knit") {
    return false;
  }
  return /\bfrog\b/i.test(product.name.trim());
}

/**
 * Picks a local placeholder for known product shapes so you do not need to
 * copy the URL slug from admin.
 */
export function getLocalCatalogImageForProduct(product: {
  slug: string;
  name: string;
  category: ProductCategory;
}): { url: string; alt: string } | null {
  if (isFrogListing(product)) {
    return { url: FROG_CROCHET_PRODUCT.path, alt: FROG_CROCHET_PRODUCT.alt };
  }
  return null;
}
