-- The original artist_media table used PostgreSQL's generated constraint name
-- `artist_media_check`. Remove that MP4-only rule for projects where the MOV
-- migration was already applied before it was included in the replacement.

alter table public.artist_media
  drop constraint if exists artist_media_check;
