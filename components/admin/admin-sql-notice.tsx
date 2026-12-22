'use client'

import { useState } from 'react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const ADMIN_MANAGE_GIFTS_SQL = `create or replace function public.admin_list_gifts()
returns table (
  id uuid, user_id uuid, slug text, template_slug text, package_slug text,
  status text, title text, recipient_name text, sender_name text,
  deleted_by_user boolean, created_at timestamptz, updated_at timestamptz, published_at timestamptz
)
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null
     or coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  select g.id, g.user_id, g.slug, g.template_slug, g.package_slug, g.status,
    coalesce(nullif(trim(g.content ->> 'title'), ''), g.template_slug),
    coalesce(g.content ->> 'recipientName', ''),
    coalesce(g.content ->> 'senderName', ''),
    coalesce((g.content ->> 'deletedByUser')::boolean, false),
    g.created_at, g.updated_at, g.published_at
  from public.gifts g order by g.updated_at desc limit 300;
end;
$$;

create or replace function public.admin_get_gift(p_gift_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_gift public.gifts%rowtype;
begin
  if (select auth.uid()) is null
     or coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into v_gift from public.gifts where id = p_gift_id;
  if not found then return null; end if;
  return to_jsonb(v_gift);
end;
$$;

create or replace function public.admin_update_gift(
  p_gift_id uuid, p_template_slug text, p_status text, p_content jsonb
)
returns jsonb language plpgsql security definer set search_path = ''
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
  set template_slug = p_template_slug, status = p_status, content = p_content,
      published_at = case when p_status = 'published' then coalesce(published_at, now()) else published_at end
  where id = p_gift_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_delete_gift(p_gift_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null
     or coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.gifts where id = p_gift_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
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
grant execute on function public.admin_delete_gift(uuid) to authenticated;`

const SQL_EDITOR_URL = 'https://supabase.com/dashboard/project/gvtukhmltmxhcmutsbef/sql/new'

export function AdminSqlNotice({ compact = false }: { compact?: boolean }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(ADMIN_MANAGE_GIFTS_SQL)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-gold/50 bg-gold/10 p-4 text-sm text-foreground sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-primary">Ativar edição e eliminação completa de presentes (1 passo no Supabase)</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Copia o SQL abaixo, abre o SQL Editor do Supabase e clica em <strong>Run</strong>. Depois recarrega esta página.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={handleCopy} className="h-9 rounded-full px-4">
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copied ? 'SQL copiado!' : 'Copiar SQL'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-9 rounded-full bg-background px-4"
            render={<a href={SQL_EDITOR_URL} target="_blank" rel="noopener noreferrer" />}
            nativeButton={false}
          >
            <ExternalLink className="size-3.5" />
            Abrir SQL Editor
          </Button>
        </div>
      </div>

      {!compact && (
        <pre className="max-h-56 overflow-auto rounded-xl border border-border bg-background p-3 font-mono text-[11px] leading-relaxed">
          {ADMIN_MANAGE_GIFTS_SQL}
        </pre>
      )}
    </div>
  )
}
