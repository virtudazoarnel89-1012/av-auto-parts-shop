-- Customer records for AV Auto Parts, kept in AV-AR.
-- One record per mobile number. Orders, pre-orders and requests from the website create it and link to it by themselves.
-- These are website customers. They are separate from the AR customers (public.customers).
begin;
create table if not exists public.parts_customers (
  id uuid primary key default gen_random_uuid(),
  mobile text not null unique check (mobile ~ '^09\d{9}$'),
  full_name text not null check (length(btrim(full_name)) between 2 and 120),
  email text, address text, city text, province text, postal_code text,
  vehicles text[] not null default '{}',
  source text not null default 'Added by hand',                -- where the record came from
  link text check (link is null or link ~* '^https?://'),      -- the customer's own website or Facebook page
  notes text check (length(notes) <= 1000),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.parts_customers enable row level security;
revoke all on public.parts_customers from anon, authenticated;
grant select, insert, update, delete on public.parts_customers to authenticated;
drop policy if exists parts_customers_admin on public.parts_customers;
create policy parts_customers_admin on public.parts_customers for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop trigger if exists parts_customers_touch on public.parts_customers;
create trigger parts_customers_touch before update on public.parts_customers for each row execute function public.parts_touch();

alter table public.parts_orders    add column if not exists customer_id uuid references public.parts_customers(id) on delete set null;
alter table public.parts_preorders add column if not exists customer_id uuid references public.parts_customers(id) on delete set null;
alter table public.parts_messages  add column if not exists customer_id uuid references public.parts_customers(id) on delete set null;
create index if not exists parts_orders_customer on public.parts_orders (customer_id);
create index if not exists parts_preorders_customer on public.parts_preorders (customer_id);
create index if not exists parts_messages_customer on public.parts_messages (customer_id);

-- Anyone can type any mobile number on a website, so the website only fills in blanks.
-- It never replaces a name, email or address already on the record. Each order keeps its own details.
create or replace function public.parts_link_customer() returns trigger language plpgsql security definer set search_path = public as $$
declare j jsonb := to_jsonb(new); car text := nullif(btrim(coalesce(new.vehicle, '')), '');
begin
  insert into public.parts_customers as c (mobile, full_name, email, address, city, province, postal_code, vehicles, source)
  values (new.mobile, coalesce(j->>'full_name', j->>'name'), j->>'email', j->>'address', j->>'city', j->>'province', j->>'postal_code',
          case when car is null then '{}' else array[car] end, 'AV Auto Parts website')
  on conflict (mobile) do update set
    email = coalesce(c.email, excluded.email), address = coalesce(c.address, excluded.address), city = coalesce(c.city, excluded.city),
    province = coalesce(c.province, excluded.province), postal_code = coalesce(c.postal_code, excluded.postal_code),
    vehicles = case when car is null or lower(car) in (select lower(v) from unnest(c.vehicles) v) or cardinality(c.vehicles) >= 10 then c.vehicles else c.vehicles || car end,
    last_seen_at = now()
  returning c.id into new.customer_id;
  return new;
end $$;
revoke all on function public.parts_link_customer() from public, anon, authenticated;
do $$ declare t text; begin
  foreach t in array array['parts_orders','parts_preorders','parts_messages'] loop
    execute format('drop trigger if exists parts_link_customer on public.%I', t);
    execute format('create trigger parts_link_customer before insert on public.%I for each row execute function public.parts_link_customer()', t);
  end loop;
end $$;
commit;
