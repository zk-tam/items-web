import type { MetadataRoute } from "next";
import { listArtists, listProducts } from "@/lib/db/items-repository";
import { CANONICAL_ORIGIN } from "@/lib/seo/constants";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, artists] = await Promise.all([listProducts(), listArtists()]);
  const paths = [
    "/",
    "/artists",
    "/about",
    "/shipping-returns",
    "/privacy",
    ...products.map((product) => `/products/${product.slug}`),
    ...artists.map((artist) => `/artists/${artist.slug}`)
  ];

  return paths.map((path) => ({ url: new URL(path, CANONICAL_ORIGIN).href }));
}
