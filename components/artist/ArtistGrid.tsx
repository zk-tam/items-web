import { AlignedCardGrid } from "@/components/ui/AlignedCardGrid";
import type { CatalogArtist as Artist } from "@/lib/catalog/types";
import { ArtistCard } from "@/components/artist/ArtistCard";

type ArtistGridProps = {
  artists: Artist[];
};

export function ArtistGrid({ artists }: ArtistGridProps) {
  return (
    <AlignedCardGrid label="Artists" compact={true}>
      {artists.map((artist, index) => (
        <div key={artist.slug} className="min-w-0 break-words">
          <ArtistCard artist={artist} priority={index < 4} />
        </div>
      ))}
    </AlignedCardGrid>
  );
}
