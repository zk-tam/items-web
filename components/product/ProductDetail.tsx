import type { CatalogArtist as Artist, CatalogItem as Product } from "@/lib/catalog/types";
import { ArtistBio } from "@/components/artist/ArtistBio";
import { CatalogMediaGallery } from "@/components/catalog/CatalogMediaGallery";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { WhatsappOrderButton } from "@/components/ui/WhatsappOrderButton";
import { LinkedText } from "@/components/ui/LinkedText";
import { itemPriceLabels } from "@/lib/catalog/pricing";

type ProductDetailProps = {
  product: Product;
  artists: Artist[];
};

export function ProductDetail({ product, artists }: ProductDetailProps) {
  const prices = itemPriceLabels(product);

  return (
    <article className="grid gap-10 lg:h-full lg:min-h-0 lg:grid-cols-2 lg:gap-0">
      <div className="-mx-7 overflow-hidden lg:mx-0 lg:h-full lg:min-h-0 lg:overflow-visible">
        <div className="w-full lg:mx-auto lg:h-full lg:max-w-[calc((100vh-15.625rem)*0.8)]">
          <CatalogMediaGallery media={product.media} label={`${product.name} media`} emptyLabel="No product media" carousel showCaptions={false} autoPlayVideos />
        </div>
      </div>

      <div className="space-y-10 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:pb-9 lg:pr-3">
        <section className="space-y-7">
          <div className="space-y-1">
            <h1 className="text-[20px] font-heavy">{product.name}</h1>
            {prices.length > 0 && <p className="text-[13px] font-heavy">{prices.join(" / ")}</p>}
          </div>
          <p className="max-w-[640px] whitespace-pre-line text-[13px] font-medium"><LinkedText>{product.description}</LinkedText></p>

          <ul className="space-y-2 text-[11px] font-medium">
            {product.specs.map((spec) => (
              <li key={spec}>+ {spec}</li>
            ))}
          </ul>

          <div className="space-y-5">
            <p className="text-[13px] font-medium">Size: {product.size}</p>
            <div className="space-y-2">
              <WhatsappOrderButton itemName={product.name} orderMessage={product.orderMessage} />
              <AddToCartButton product={product} />
            </div>
          </div>
        </section>

        <div className="space-y-10">
          {artists.map((artist) => <ArtistBio key={artist.id ?? artist.slug} artist={artist} />)}
        </div>
      </div>
    </article>
  );
}
