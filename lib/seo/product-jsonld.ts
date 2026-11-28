import type { CatalogItem } from "@/lib/catalog/types";
import { CANONICAL_ORIGIN } from "./constants";
import { itemPrices } from "../catalog/pricing";

export function productJsonLd(item: CatalogItem) {
  const url = `${CANONICAL_ORIGIN}/products/${item.slug}`;
  const prices = itemPrices(item);
  const price = prices.find((candidate) => candidate.currency === "MYR") ?? prices[0];
  const images = item.media
    .filter((media) => media.mediaType === "image")
    .map((media) => new URL(media.src, CANONICAL_ORIGIN).toString());

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    url,
    mainEntityOfPage: url,
    name: item.name,
    description: item.description,
    sku: item.slug,
    brand: {
      "@type": "Brand",
      name: "ITEMS"
    },
    ...(images.length > 0 ? { image: images } : {}),
    ...(price
      ? {
          offers: {
            "@type": "Offer",
            url,
            seller: { "@type": "Organization", name: "ITEMS", url: CANONICAL_ORIGIN },
            price: price.cents / 100,
            priceCurrency: price.currency,
            availability: item.stockCount === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition"
          }
        }
      : {})
  };
}

export function serializeJsonLd(value: object) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
