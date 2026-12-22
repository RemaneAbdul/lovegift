-- LOVEGIFT migration: Wedding RSVP table + gift-media storage bucket (videos & audio)
-- Run this once in the Supabase SQL Editor for project gvtukhmltmxhcmutsbef.

create table if not exists public.wedding_rsvps (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references public.gifts(id) on delete cascade,
  guest_name text not null check (char_length(trim(guest_name)) between 1 and 100),
  attending boolean not null default true,
  companions integer not null default 0 check (companions >= 0 and companions <= 20),
  message text check (message is null or char_length(message) <= 400),
  created_at timestamptz not null default now()
);

create index if not exists wedding_rsvps_gift_id_idx
  on public.wedding_rsvps(gift_id, created_at desc);

alter table public.wedding_rsvps enable row level security;

revoke all on public.wedding_rsvps from public, anon, authenticated;

grant insert (gift_id, guest_name, attending, companions, message)
  on public.wedding_rsvps to anon, authenticated;

grant select, delete
  on public.wedding_rsvps to authenticated;

grant all on public.wedding_rsvps to service_role;

drop policy if exists "Anyone can RSVP to published wedding gifts" on public.wedding_rsvps;
create policy "Anyone can RSVP to published wedding gifts"
  on public.wedding_rsvps for insert
  to anon, authenticated
  with check (
    exists (
      select 1
      from public.gifts g
      where g.id = gift_id
        and g.status = 'published'
        and g.package_slug in ('wedding', 'premium')
    )
  );

drop policy if exists "Owners can view their wedding RSVPs" on public.wedding_rsvps;
create policy "Owners can view their wedding RSVPs"
  on public.wedding_rsvps for select
  to authenticated
  using (
    exists (
      select 1
      from public.gifts g
      where g.id = gift_id
        and g.user_id = (select auth.uid())
    )
  );

drop policy if exists "Owners can delete their wedding RSVPs" on public.wedding_rsvps;
create policy "Owners can delete their wedding RSVPs"
  on public.wedding_rsvps for delete
  to authenticated
  using (
    exists (
      select 1
      from public.gifts g
      where g.id = gift_id
        and g.user_id = (select auth.uid())
    )
  );

-- Non-PII public count helper so Wedding invites can show total confirmations
create or replace function public.get_wedding_rsvp_summary(p_gift_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'confirmed_responses', count(*) filter (where r.attending = true),
    'confirmed_guests', coalesce(sum(1 + r.companions) filter (where r.attending = true), 0),
    'declined_responses', count(*) filter (where r.attending = false)
  )
  from public.wedding_rsvps r
  join public.gifts g on g.id = r.gift_id
  where g.slug = p_gift_slug
    and g.status = 'published'
    and g.package_slug in ('wedding', 'premium');
$$;

revoke execute on function public.get_wedding_rsvp_summary(text) from public;
grant execute on function public.get_wedding_rsvp_summary(text) to anon, authenticated;

-- Dedicated Storage bucket for gift videos (up to 3) and device-uploaded audio tracks
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gift-media',
  'gift-media',
  true,
  52428800,
  array[
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'audio/mpeg',
    'audio/mp3',
    'audio/mp4',
    'audio/x-m4a',
    'audio/aac',
    'audio/wav',
    'audio/x-wav',
    'audio/ogg',
    'audio/webm'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read gift media" on storage.objects;
create policy "Public can read gift media"
  on storage.objects for select
  to public
  using (bucket_id = 'gift-media');

drop policy if exists "Users can upload own gift media" on storage.objects;
create policy "Users can upload own gift media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'gift-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can update own gift media" on storage.objects;
create policy "Users can update own gift media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'gift-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'gift-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can delete own gift media" on storage.objects;
create policy "Users can delete own gift media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'gift-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
