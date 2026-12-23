-- Panel verisini kilitle (2026-12-23). Önkoşul: public.site_admins +
-- public.is_site_admin() (schema.sql başı) ve insert'ten sonra kaydı geri
-- OKUMAYAN site kodu yayında olmalı; yoksa teklif formu bozulur.

-- site_content: herkes okur, yalnız panel yöneticisi yazar
alter table public.site_content enable row level security;
drop policy if exists "public read" on public.site_content;
drop policy if exists "public write" on public.site_content;
drop policy if exists "public update" on public.site_content;
create policy "public read" on public.site_content for select to anon, authenticated using (true);
create policy "admin insert" on public.site_content for insert to authenticated with check ((select public.is_site_admin()));
create policy "admin update" on public.site_content for update to authenticated using ((select public.is_site_admin())) with check ((select public.is_site_admin()));
create policy "admin delete" on public.site_content for delete to authenticated using ((select public.is_site_admin()));
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon;
grant select, insert, update, delete on public.site_content to authenticated;

-- sürüm geçmişi: yalnız yönetici
drop policy if exists "Public full access to revisions" on public.site_content_revisions;
create policy "admin all" on public.site_content_revisions for all to authenticated using ((select public.is_site_admin())) with check ((select public.is_site_admin()));
revoke all on public.site_content_revisions from anon, authenticated;
grant select, insert, update, delete on public.site_content_revisions to authenticated;

-- başvurular: ziyaretçi yalnız ekler; okuma/düzenleme/silme yönetici
drop policy if exists "Public full access to contact_submissions" on public.contact_submissions;
create policy "visitor insert" on public.contact_submissions for insert to anon, authenticated
  with check (is_read = false and length(name) <= 300 and length(email) <= 320
    and length(coalesce(phone, '')) <= 100 and length(coalesce(message, '')) <= 20000);
create policy "admin read" on public.contact_submissions for select to authenticated using ((select public.is_site_admin()));
create policy "admin update" on public.contact_submissions for update to authenticated using ((select public.is_site_admin())) with check ((select public.is_site_admin()));
create policy "admin delete" on public.contact_submissions for delete to authenticated using ((select public.is_site_admin()));
revoke all on public.contact_submissions from anon, authenticated;
grant insert on public.contact_submissions to anon;
grant select, insert, update, delete on public.contact_submissions to authenticated;

-- ziyaret sayacı: ziyaretçi ekler, yönetici okur
drop policy if exists "Public full access to page_views" on public.page_views;
create policy "visitor insert" on public.page_views for insert to anon, authenticated with check (length(page_path) <= 500);
create policy "admin read" on public.page_views for select to authenticated using ((select public.is_site_admin()));
revoke all on public.page_views from anon, authenticated;
grant insert on public.page_views to anon;
grant select, insert on public.page_views to authenticated;

-- görsel deposu: kova herkese açık olduğundan görsel ADRESLERİ çalışmaya devam
-- eder; listeleme, yükleme, silme yönetici işi
drop policy if exists "public read site_assets" on storage.objects;
drop policy if exists "public upload site_assets" on storage.objects;
drop policy if exists "public delete site_assets" on storage.objects;
create policy "admin all site_assets" on storage.objects for all to authenticated
  using (bucket_id = 'site_assets' and (select public.is_site_admin()))
  with check (bucket_id = 'site_assets' and (select public.is_site_admin()));
