alter table public.featured_projects
  add column if not exists mobile_preview_url text check (mobile_preview_url is null or char_length(mobile_preview_url) <= 2048),
  add column if not exists mobile_preview_image_url text check (mobile_preview_image_url is null or char_length(mobile_preview_image_url) <= 2048),
  add column if not exists mobile_preview_mode text not null default 'live' check (mobile_preview_mode in ('live', 'screenshot'));

notify pgrst, 'reload schema';
