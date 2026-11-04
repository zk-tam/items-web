-- Fresh-install schema for the ITEMS application. Database access is performed
-- by the server through `pg`; no browser client has table access.
create extension if not exists pgcrypto;

do $$
begin
  create type order_status as enum ('draft', 'awaiting_payment', 'processing', 'shipped', 'completed', 'cancelled');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type payment_status as enum ('unpaid', 'paid', 'refunded');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type document_kind as enum ('invoice', 'receipt');
exception when duplicate_object then null;
end $$;

create table if not exists artists (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[@_.]*[a-z0-9][a-z0-9@_.]*(-[@_.]*[a-z0-9][a-z0-9@_.]*)*$'),
  name text not null,
  role text,
  description text,
  seo_title text check (seo_title is null or char_length(seo_title) <= 70),
  seo_description text check (seo_description is null or char_length(seo_description) <= 160),
  email text,
  website_url text,
  profile_image_path text,
  profile_image_alt text,
  initially_expanded boolean not null default false,
  is_published boolean not null default true,
  archived_at timestamptz,
  sort_order integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists artist_links (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references artists(id) on delete cascade,
  label text not null,
  url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists artist_media (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references artists(id) on delete cascade,
  storage_path text not null unique,
  media_type text not null check (media_type in ('image', 'video')),
  mime_type text not null check (
    (media_type = 'image' and mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/gif'))
    or (media_type = 'video' and mime_type in ('video/mp4', 'video/quicktime'))
  ),
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references artists(id) on delete restrict,
  slug text not null unique check (slug ~ '^[@_.]*[a-z0-9][a-z0-9@_.]*(-[@_.]*[a-z0-9][a-z0-9@_.]*)*$'),
  name text not null,
  description text not null,
  short_description text,
  seo_title text check (seo_title is null or char_length(seo_title) <= 70),
  seo_description text check (seo_description is null or char_length(seo_description) <= 160),
  preview jsonb,
  specs jsonb not null default '[]'::jsonb,
  size text,
  category text,
  myr_price_cents integer check (myr_price_cents >= 0),
  usd_price_cents integer check (usd_price_cents >= 0),
  price_cents integer not null default 0 check (price_cents >= 0),
  currency char(3) not null default 'MYR',
  stock_count integer not null default 0 check (stock_count >= 0),
  order_message text,
  is_published boolean not null default true,
  archived_at timestamptz,
  sort_order integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The first ordered relation is mirrored in items.artist_id for legacy order
-- records and integrations. All catalog artist credits come from this table.
create table if not exists item_artists (
  item_id uuid not null references items(id) on delete cascade,
  artist_id uuid not null references artists(id) on delete restrict,
  sort_order integer not null check (sort_order >= 0),
  created_at timestamptz not null default now(),
  primary key (item_id, artist_id),
  unique (item_id, sort_order)
);

create table if not exists item_media (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id) on delete cascade,
  storage_path text not null unique,
  media_type text not null check (media_type in ('image', 'video')),
  mime_type text not null check (
    (media_type = 'image' and mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/gif'))
    or (media_type = 'video' and mime_type in ('video/mp4', 'video/quicktime'))
  ),
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create sequence if not exists order_number_seq start with 1000;

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('ORD-' || lpad(nextval('order_number_seq')::text, 6, '0')),
  public_token uuid not null default gen_random_uuid(),
  customer_name text not null,
  customer_email text,
  customer_phone text,
  shipping_address text,
  status order_status not null default 'draft',
  payment_status payment_status not null default 'unpaid',
  paid_at timestamptz,
  shipment_url text,
  notes text,
  stock_committed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (shipment_url is null or shipment_url ~ '^https?://')
);

create table if not exists order_lines (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  item_id uuid not null references items(id) on delete restrict,
  item_name text not null,
  artist_name text not null,
  thumbnail_path text,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  created_at timestamptz not null default now()
);

create sequence if not exists invoice_number_seq start with 1000;
create sequence if not exists receipt_number_seq start with 1000;

create table if not exists order_documents (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete restrict,
  kind document_kind not null,
  document_number text not null unique,
  snapshot jsonb not null,
  generated_at timestamptz not null default now(),
  unique (order_id, kind)
);

create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (email = lower(email))
);

create table if not exists admin_sessions (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references admin_users(id) on delete cascade,
  token_hash char(64) not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists analytics_page_views (
  event_id uuid primary key,
  visitor_hash char(64) not null,
  page_path text not null check (char_length(page_path) <= 1024 and page_path ~ '^/' and page_path !~ '[?#]'),
  referrer_host text check (referrer_host is null or (char_length(referrer_host) <= 253 and referrer_host = lower(referrer_host))),
  country_code char(2) check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  is_landing boolean not null,
  occurred_at timestamptz not null default now(),
  check (is_landing or referrer_host is null)
);

create table if not exists newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) <= 254),
  subscribed_at timestamptz not null default now()
);

create table if not exists site_settings (
  id boolean primary key default true check (id),
  shop_label text not null default 'Shop All' check (char_length(btrim(shop_label)) between 1 and 48),
  artists_label text not null default 'Artists' check (char_length(btrim(artists_label)) between 1 and 48),
  maintenance_mode boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into site_settings (id)
values (true)
on conflict (id) do nothing;

create index if not exists artists_catalog_idx on artists (is_published, archived_at, sort_order asc nulls last, created_at desc, name);
create index if not exists items_catalog_idx on items (artist_id, is_published, archived_at, sort_order asc nulls last, created_at desc, name);
create index if not exists item_artists_artist_item_idx on item_artists (artist_id, item_id);
create index if not exists item_media_item_idx on item_media (item_id, sort_order);
create index if not exists artist_media_artist_idx on artist_media (artist_id, sort_order);
create index if not exists artist_links_artist_idx on artist_links (artist_id, sort_order);
create index if not exists orders_admin_idx on orders (created_at desc);
create unique index if not exists orders_public_token_idx on orders (public_token);
create index if not exists order_lines_order_idx on order_lines (order_id);
create index if not exists admin_sessions_active_idx on admin_sessions (token_hash, expires_at) where revoked_at is null;
create index if not exists analytics_page_views_occurred_at_idx on analytics_page_views (occurred_at desc);
create index if not exists analytics_page_views_page_occurred_at_idx on analytics_page_views (page_path, occurred_at desc);
create index if not exists analytics_page_views_referrer_occurred_at_idx on analytics_page_views (referrer_host, occurred_at desc) where is_landing;
create index if not exists analytics_page_views_country_occurred_at_idx on analytics_page_views (country_code, occurred_at desc);
create index if not exists newsletter_subscribers_subscribed_at_idx on newsletter_subscribers (subscribed_at desc);

-- The application connects through pg on the server. RLS deliberately exposes
-- no table rows through Supabase's autogenerated REST API or anonymous key.
alter table artists enable row level security;
alter table artist_links enable row level security;
alter table artist_media enable row level security;
alter table items enable row level security;
alter table item_artists enable row level security;
alter table item_media enable row level security;
alter table orders enable row level security;
alter table order_lines enable row level security;
alter table order_documents enable row level security;
alter table admin_users enable row level security;
alter table admin_sessions enable row level security;
alter table analytics_page_views enable row level security;
alter table newsletter_subscribers enable row level security;
alter table site_settings enable row level security;

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists artists_set_updated_at on artists;
create trigger artists_set_updated_at before update on artists for each row execute function set_updated_at();
drop trigger if exists items_set_updated_at on items;
create trigger items_set_updated_at before update on items for each row execute function set_updated_at();
drop trigger if exists orders_set_updated_at on orders;
create trigger orders_set_updated_at before update on orders for each row execute function set_updated_at();
drop trigger if exists admin_users_set_updated_at on admin_users;
create trigger admin_users_set_updated_at before update on admin_users for each row execute function set_updated_at();
drop trigger if exists site_settings_set_updated_at on site_settings;
create trigger site_settings_set_updated_at before update on site_settings for each row execute function set_updated_at();

-- Supabase Storage is intentionally the only Supabase-specific resource.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalog-images', 'catalog-images', true, 104857600, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime']::text[])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
