import type { Metadata } from "next";
import type { CatalogArtist, CatalogItem } from "@/lib/catalog/types";

const catalogRobots: Metadata["robots"] = {
  index: true,
  follow: true,
  "max-image-preview": "large",
  "max-snippet": -1
};

function valueOrFallback(value: string | undefined, fallback: string) {
  return value?.trim() || fallback;
}

export function artistMetadata(artist: CatalogArtist): Metadata {
  const title = valueOrFallback(artist.seoTitle, artist.name);
  const description = valueOrFallback(artist.seoDescription, artist.bio ?? artist.role);

  return {
    title,
    description,
    robots: catalogRobots,
    alternates: { canonical: `/artists/${artist.slug}` },
    openGraph: {
      type: "profile",
      title,
      description,
      url: `/artists/${artist.slug}`,
      images: artist.image ? [{ url: artist.image, alt: artist.imageAlt ?? artist.name }] : undefined
    },
    twitter: {
      card: artist.image ? "summary_large_image" : "summary",
      title,
      description,
      images: artist.image ? [artist.image] : undefined
    }
  };
}

export function itemMetadata(item: CatalogItem): Metadata {
  const title = valueOrFallback(item.seoTitle, item.name);
  const description = valueOrFallback(item.seoDescription, item.description);
  const image = item.media.find((media) => media.mediaType === "image");

  return {
    title,
    description,
    robots: catalogRobots,
    alternates: { canonical: `/products/${item.slug}` },
    openGraph: {
      type: "website",
      title,
      description,
      url: `/products/${item.slug}`,
      images: image ? [{ url: image.src, alt: image.alt }] : undefined
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image.src] : undefined
    }
  };
}
