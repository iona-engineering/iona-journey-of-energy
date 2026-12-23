-- Run this in the Supabase SQL editor (Project → SQL Editor → New query).

-- === ERİŞİM KURALLARI (2026-12-23) ===
-- Panel yetkisi HESAPTAN değil bu tablodan gelir: Supabase'de hesabı olan biri,
-- user_id'si burada yoksa hiçbir şeyi değiştiremez ve başvuruları okuyamaz.
-- E-posta yerine user_id tutulur, çünkü kayıt açıksa e-posta taklit edilebilir.
-- Yönetici eklemek: Dashboard > Authentication > Users > Add user, sonra
--   insert into public.site_admins (user_id, note)
--   select id, 'ad soyad' from auth.users where email = '...';
create table if not exists public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  note text,
  created_at timestamptz not null default now()
);
alter table public.site_admins enable row level security;
revoke all on public.site_admins from anon, authenticated;

create or replace function public.is_site_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.site_admins where user_id = (select auth.uid())) $$;
revoke all on function public.is_site_admin() from public, anon;
grant execute on function public.is_site_admin() to authenticated;

-- One row = one page's full content override, keyed by page id (e.g. "home").
-- `content` is a JSON object shaped { [lang]: { [i18nKey]: value } }, e.g.
-- { "tr": { "home.hero.slide1_title": "..." }, "en": { ... } }.

create table if not exists site_content (
  id text primary key,
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table site_content enable row level security;

-- Storage bucket for admin-uploaded images (Phase 32: image manager).
-- Public bucket: uploaded photos need to be viewable by every visitor
-- via a plain public URL. Writes/listing are admin-only (bottom of file).
-- Phase 58: this bucket + its policies were declared here but had never
-- actually been applied to the live project (confirmed via
-- `select * from storage.buckets` returning zero rows) — every upload
-- since this file was first written had been silently falling back to
-- imageUpload.js's base64 path. Applied for real this time, with a size/
-- mime-type cap added (10MB, matching the Medya Kütüphanesi uploader's
-- own client-side check) and a delete policy (needed for the media
-- library's "Sil" button — schema.sql never had one before).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site_assets', 'site_assets', true, 10485760, array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do update set
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = array['image/png','image/jpeg','image/webp','image/svg+xml'];

-- Phase 33: contact form submissions (iletisim.html "Teklif Al" form).
-- The form still opens a mailto: as its primary path (no backend to
-- actually deliver mail), but now also best-effort inserts a copy here
-- so the admin Inbox drawer has something to show even if the visitor's
-- mail client never sends. Visitors may only insert; admins manage.
create table if not exists contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text,
  message text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table contact_submissions enable row level security;

-- Phase 33: revision history. One row per save — a full snapshot of
-- that page's site_content.content at save time, so "Geri Al" is a
-- straight copy-back rather than trying to invert a diff. Grows
-- unbounded (no pruning yet); acceptable at this prototype's scale.
create table if not exists site_content_revisions (
  id uuid primary key default gen_random_uuid(),
  page_id text not null,
  content jsonb not null,
  created_at timestamptz not null default now()
);

alter table site_content_revisions enable row level security;

-- Phase 34: lightweight page-view analytics. One row per page load,
-- fired best-effort from src/i18n.js's initI18n() (every page). No
-- visitor identity captured, just path + timestamp — good enough for
-- the admin "İstatistikler" summary, not a real analytics pipeline.
create table if not exists page_views (
  id uuid primary key default gen_random_uuid(),
  page_path text not null,
  created_at timestamptz not null default now()
);

alter table page_views enable row level security;

-- Phase 36: the "Teklif Alın" quote-request modal writes into the same
-- contact_submissions table as the iletisim.html contact form (Phase
-- 33), distinguished by page_source, so the admin Inbox can badge them
-- separately. Both columns are additive/idempotent — safe to re-run
-- this whole file against an existing database.
alter table contact_submissions add column if not exists phone text;
alter table contact_submissions add column if not exists page_source text not null default 'iletisim';

-- Phase 37: star/note metadata on revision snapshots, editable from the
-- admin "Geçmiş" modal.
alter table site_content_revisions add column if not exists is_starred boolean not null default false;
alter table site_content_revisions add column if not exists note text;

-- Phase 61: full modular page builder (section reorder/visibility/title,
-- typography & theme customizer, per-image framing). No new table or
-- column — both features fit inside the existing jsonb columns this file
-- already declared:
--   * site_content.content.sections (page-scoped, e.g. the "home" row)
--     gains an optional `_order: [sectionId, ...]` key alongside its
--     existing per-id `{ [sectionId]: hidden }` booleans (Phase 33).
--     Applied on the real page by applySectionLayout() in src/i18n.js,
--     shared reorder logic in src/lib/sectionLayout.js. Section titles
--     reuse the SAME page row's per-lang text buckets — no new key —
--     since a section's eyebrow/title is just another data-i18n value.
--   * site_content id='theme' row (Phase 34, global bucket) gains
--     fontFamily / fontScale / borderOpacity / surfaceTint alongside its
--     existing brand/cta/surface color keys. Applied via
--     src/lib/themeVars.js, shared by the real site and the admin Tema
--     modal's live iframe preview.
-- Per-image framing (objectFit/aspectRatio/borderRadius/maxWidthPercent/
-- placement) is just more keys in the existing per-image patch object
-- already stored at site_content.content.images[imgKey] (Phase 32).

-- Phase 62: floating click-to-edit text popover. Again no schema change —
-- site_content.content.textStyles[i18nKey] = { fontSize, color,
-- fontWeight, textAlign }, a sibling bucket to content.images with the
-- exact same shape/save path, applied via applyTextStyleOverrides() in
-- src/i18n.js. Replaces the old click-to-contentEditable-in-place flow;
-- the text content itself still goes through the existing per-lang
-- content.<lang>[i18nKey] bucket (Phase 1), unchanged.

-- === POLİTİKALAR: supabase/migrations/20261223_admin_only_access.sql ===
-- Bu dosyadan sonra o dosyayı çalıştırın. Politikalar yalnız orada tanımlı;
-- buraya "using (true)" yazma politikası EKLEMEYİN (anon anahtar herkese açık).
