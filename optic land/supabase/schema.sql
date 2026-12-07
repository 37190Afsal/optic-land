-- ============================================================================
-- OPTICLAND - Complete Supabase PostgreSQL Schema, RLS Policies & Storage
-- Run this entire script in the Supabase SQL Editor (Dashboard -> SQL Editor).
-- ============================================================================

-- Enable UUID helper
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ADMIN ROLE TABLE (Authoritative admin verification)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin' check (role in ('admin')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Helper function checked by all RLS policies (avoids recursive policy checks)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
      and role = 'admin'
  );
$$;

drop policy if exists "Admins can view own admin record" on public.admin_users;
create policy "Admins can view own admin record"
  on public.admin_users
  for select
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 2. UPDATED_AT TRIGGER HELPER
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. FRAMES TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.frames (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10, 2),
  category text not null check (category in ('Men', 'Women', 'Kids', 'Unisex')),
  frame_type text not null default 'Full-Rim',
  description text default '',
  image_url text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_frames_active_cat on public.frames (is_active, category, created_at desc);

drop trigger if exists trg_frames_updated_at on public.frames;
create trigger trg_frames_updated_at
  before update on public.frames
  for each row
  execute function public.handle_updated_at();

alter table public.frames enable row level security;

drop policy if exists "Public can read active frames or admins read all" on public.frames;
create policy "Public can read active frames or admins read all"
  on public.frames
  for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "Only admins can insert frames" on public.frames;
create policy "Only admins can insert frames"
  on public.frames
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Only admins can update frames" on public.frames;
create policy "Only admins can update frames"
  on public.frames
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Only admins can delete frames" on public.frames;
create policy "Only admins can delete frames"
  on public.frames
  for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. SUNGLASSES TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.sunglasses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10, 2),
  category text not null check (category in ('Aviator', 'Wayfarer', 'Round', 'Square', 'Cat-Eye')),
  frame_type text not null default 'UV400 Polarized',
  description text default '',
  image_url text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sunglasses_active_cat on public.sunglasses (is_active, category, created_at desc);

drop trigger if exists trg_sunglasses_updated_at on public.sunglasses;
create trigger trg_sunglasses_updated_at
  before update on public.sunglasses
  for each row
  execute function public.handle_updated_at();

alter table public.sunglasses enable row level security;

drop policy if exists "Public can read active sunglasses or admins read all" on public.sunglasses;
create policy "Public can read active sunglasses or admins read all"
  on public.sunglasses
  for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "Only admins can insert sunglasses" on public.sunglasses;
create policy "Only admins can insert sunglasses"
  on public.sunglasses
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Only admins can update sunglasses" on public.sunglasses;
create policy "Only admins can update sunglasses"
  on public.sunglasses
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Only admins can delete sunglasses" on public.sunglasses;
create policy "Only admins can delete sunglasses"
  on public.sunglasses
  for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. SERVICES TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  image_url text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.services enable row level security;

drop policy if exists "Public can read active services or admins read all" on public.services;
create policy "Public can read active services or admins read all"
  on public.services
  for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "Only admins can insert services" on public.services;
create policy "Only admins can insert services"
  on public.services
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Only admins can update services" on public.services;
create policy "Only admins can update services"
  on public.services
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Only admins can delete services" on public.services;
create policy "Only admins can delete services"
  on public.services
  for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. CONTACT MESSAGES TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  email text default '',
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_created on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

-- Public visitors can only submit messages (cannot read, update, or delete)
drop policy if exists "Public visitors can submit contact messages" on public.contact_messages;
create policy "Public visitors can submit contact messages"
  on public.contact_messages
  for insert
  to anon, authenticated
  with check (
    char_length(trim(customer_name)) > 0
    and char_length(trim(phone)) > 0
    and char_length(trim(message)) > 0
    and is_read = false
  );

drop policy if exists "Only admins can read contact messages" on public.contact_messages;
create policy "Only admins can read contact messages"
  on public.contact_messages
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Only admins can update contact messages" on public.contact_messages;
create policy "Only admins can update contact messages"
  on public.contact_messages
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Only admins can delete contact messages" on public.contact_messages;
create policy "Only admins can delete contact messages"
  on public.contact_messages
  for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. SITE SETTINGS TABLE (Singleton row id = 1)
-- ----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  shop_name text not null default 'OpticLand',
  phone text not null default '9535500007',
  helpline text not null default '7022597072',
  address text not null default 'Devi Heights, Ammu Rai Complex, Main Road Bellare, Sullia TQ - 574212',
  email text not null default 'hello@opticland.in',
  social_links jsonb not null default '{"instagram": "https://instagram.com", "facebook": "https://facebook.com", "youtube": "https://youtube.com", "whatsapp": "https://wa.me/919535500007"}'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row
  execute function public.handle_updated_at();

alter table public.site_settings enable row level security;

drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Only admins can insert site settings" on public.site_settings;
create policy "Only admins can insert site settings"
  on public.site_settings
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Only admins can update site settings" on public.site_settings;
create policy "Only admins can update site settings"
  on public.site_settings
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 8. STORAGE BUCKET: opticland-products
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'opticland-products',
  'opticland-products',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];

drop policy if exists "Public read access for opticland-products" on storage.objects;
create policy "Public read access for opticland-products"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'opticland-products');

drop policy if exists "Admins can upload to opticland-products" on storage.objects;
create policy "Admins can upload to opticland-products"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'opticland-products' and public.is_admin());

drop policy if exists "Admins can update opticland-products" on storage.objects;
create policy "Admins can update opticland-products"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'opticland-products' and public.is_admin())
  with check (bucket_id = 'opticland-products' and public.is_admin());

drop policy if exists "Admins can delete from opticland-products" on storage.objects;
create policy "Admins can delete from opticland-products"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'opticland-products' and public.is_admin());

-- ----------------------------------------------------------------------------
-- 9. INITIAL SEED DATA (Safe idempotent inserts)
-- ----------------------------------------------------------------------------
insert into public.site_settings (id, shop_name, phone, helpline, address, email, social_links)
values (
  1,
  'OpticLand',
  '9535500007',
  '7022597072',
  'Devi Heights, Ammu Rai Complex, Main Road Bellare, Sullia TQ - 574212',
  'hello@opticland.in',
  '{"instagram": "https://instagram.com", "facebook": "https://facebook.com", "youtube": "https://youtube.com", "whatsapp": "https://wa.me/919535500007"}'::jsonb
)
on conflict (id) do nothing;

insert into public.services (name, description, image_url, is_active)
select * from (
  values
    ('Eye Testing', 'Accurate vision testing and prescription assessment with attentive optical specialists.', '', true),
    ('Prescription Glasses', 'Single vision, bifocal, and progressive prescription glasses crafted for clear daily sight.', '', true),
    ('Sunglasses', 'UV400 protective and stylish polarized sunglasses for driving, travel, and sunny days.', '', true),
    ('Lens Upgrades', 'Anti-glare, blue-cut digital protection, photochromic, and high-index thin lens options.', '', true),
    ('Frame Customization', 'Personalized frame selection, temple fitting, and nose-pad adjustment for lasting comfort.', '', true),
    ('Contact Lenses', 'Comfortable daily and monthly contact lenses with proper fitting guidance and care tips.', '', true)
) as s(name, description, image_url, is_active)
where not exists (select 1 from public.services limit 1);

insert into public.frames (name, price, category, frame_type, description, image_url, is_active)
select * from (
  values
    ('Classic Matte Black Rectangle', 2499.00, 'Men', 'Full-Rim Acetate', 'Lightweight matte black rectangular frame engineered for all-day office and daily comfort.', 'assets/frames/frame-men.jpg', true),
    ('Blush Rose Elegance Cat-Eye', 2799.00, 'Women', 'Full-Rim Acetate', 'Soft translucent blush frame with refined proportions for effortless everyday style.', 'assets/frames/frame-women.jpg', true),
    ('Junior Flex Royal Blue', 1499.00, 'Kids', 'Flexible TR90', 'Durable, featherweight flexible frame built for active kids with soft nose bridge support.', 'assets/frames/frame-kids.jpg', true),
    ('Minimalist Silver Geometric', 3299.00, 'Unisex', 'Metal Rim', 'Sleek brushed-silver metal frame with double bridge styling suitable for any face shape.', 'assets/frames/frame-unisex.svg', true)
) as f(name, price, category, frame_type, description, image_url, is_active)
where not exists (select 1 from public.frames limit 1);

insert into public.sunglasses (name, price, category, frame_type, description, image_url, is_active)
select * from (
  values
    ('Skyline Gunmetal Aviator', 2999.00, 'Aviator', 'UV400 Polarized', 'Classic gunmetal aviator frame with cool blue polarized lenses for glare-free clarity.', 'assets/sunglasses/sun-aviator.jpg', true),
    ('Jet Black Heritage Wayfarer', 2499.00, 'Wayfarer', 'UV400 Smoke Tint', 'Timeless matte black wayfarer silhouette with crisp smoke-tinted UV protective lenses.', 'assets/sunglasses/sun-wayfarer.svg', true),
    ('Heritage Gold Round', 2699.00, 'Round', 'Metal UV400', 'Vintage gold-rim round sunglasses with G15 tinted lenses and adjustable nose pads.', 'assets/sunglasses/sun-round.svg', true),
    ('Deep Navy Urban Square', 2799.00, 'Square', 'Gradient UV400', 'Bold square frame with deep navy finish and smooth ocean-blue gradient lenses.', 'assets/sunglasses/sun-square.svg', true),
    ('Azure Chic Cat-Eye', 2899.00, 'Cat-Eye', 'UV400 Tint', 'Sculpted cat-eye sun frame blending modern elegance with complete UV protection.', 'assets/sunglasses/sun-cateye.svg', true)
) as g(name, price, category, frame_type, description, image_url, is_active)
where not exists (select 1 from public.sunglasses limit 1);

