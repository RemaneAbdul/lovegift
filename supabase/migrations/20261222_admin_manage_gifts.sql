-- LOVEGIFT migration: Admin RPCs to list, view, edit and delete ALL gifts
-- Run once in the Supabase SQL Editor for project gvtukhmltmxhcmutsbef.

drop function if exists public.admin_list_gifts();
create or replace function public.admin_list_gifts()
returns table (
  id uuid,
  user_id uuid,
  slug text,
  template_slug text,
  package_slug text,
  status text,
  title text,
  recipient_name text,
  sender_name text,
  deleted_by_user boolean,
  created_at timestamptz,
  updated_at timestamptz,
  published_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null
     or coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  return query
  select
    g.id,
    g.user_id,
    g.slug,
    g.template_slug,
    g.package_slug,
    g.status,
    coalesce(nullif(trim(g.content ->> 'title'), ''), g.template_slug) as title,
    coalesce(g.content ->> 'recipientName', '') as recipient_name,
    coalesce(g.content ->> 'senderName', '') as sender_name,
    coalesce((g.content ->> 'deletedByUser')::boolean, false) as deleted_by_user,
    g.created_at,
    g.updated_at,
    g.published_at
  from public.gifts g
  order by g.updated_at desc
  limit 300;
end;
$$;

create or replace function public.admin_get_gift(p_gift_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gift public.gifts%rowtype;
begin
  if (select auth.uid()) is null
     or coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_gift from public.gifts where id = p_gift_id;
  if not found then
    return null;
  end if;

  return to_jsonb(v_gift);
end;
$$;

create or replace function public.admin_update_gift(
  p_gift_id uuid,
  p_template_slug text,
  p_status text,
  p_content jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null
     or coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_status not in ('draft', 'pending_payment', 'published') then
    return jsonb_build_object('ok', false, 'error', 'invalid_status');
  end if;

  update public.gifts
  set template_slug = p_template_slug,
      status = p_status,
      content = p_content,
      published_at = case
        when p_status = 'published' then coalesce(published_at, now())
        else published_at
      end
  where id = p_gift_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_delete_gift(p_gift_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null
     or coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  delete from public.gifts where id = p_gift_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

revoke execute on function public.admin_list_gifts() from public, anon;
grant execute on function public.admin_list_gifts() to authenticated;

revoke execute on function public.admin_get_gift(uuid) from public, anon;
grant execute on function public.admin_get_gift(uuid) to authenticated;

revoke execute on function public.admin_update_gift(uuid, text, text, jsonb) from public, anon;
grant execute on function public.admin_update_gift(uuid, text, text, jsonb) to authenticated;

revoke execute on function public.admin_delete_gift(uuid) from public, anon;
grant execute on function public.admin_delete_gift(uuid) to authenticated;
