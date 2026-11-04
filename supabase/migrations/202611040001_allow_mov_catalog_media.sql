-- Allow MOV source videos in the catalog while keeping direct uploads bounded.
-- MOV is intentionally modelled as a video source rather than a new media kind,
-- so all existing galleries and player behaviour continue to work unchanged.

alter table public.item_media
  drop constraint if exists item_media_mime_type_check;

alter table public.item_media
  add constraint item_media_mime_type_check check (
    (media_type = 'image' and mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/gif'))
    or (media_type = 'video' and mime_type in ('video/mp4', 'video/quicktime'))
  );

alter table public.artist_media
  drop constraint if exists artist_media_check;

alter table public.artist_media
  drop constraint if exists artist_media_mime_type_check;

alter table public.artist_media
  add constraint artist_media_mime_type_check check (
    (media_type = 'image' and mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/gif'))
    or (media_type = 'video' and mime_type in ('video/mp4', 'video/quicktime'))
  );

-- This is the default bucket used by the application. It is deliberately kept
-- below the Pro plan's platform maximum to protect catalog storage costs.
update storage.buckets
set file_size_limit = 104857600,
    allowed_mime_types = array[
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'video/mp4',
      'video/quicktime'
    ]::text[]
where id = 'catalog-images';
