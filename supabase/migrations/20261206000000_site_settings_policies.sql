-- Public settings can be read for maintenance gating; only authenticated Admins may write.
drop policy if exists site_settings_public_read on public.site_settings;
create policy site_settings_public_read
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists site_settings_admin_write on public.site_settings;
create policy site_settings_admin_write
  on public.site_settings for all
  to authenticated
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin'))
  with check (exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin'));
