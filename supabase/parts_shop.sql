-- AV Auto Parts shop: its own tables in the AV-AR Supabase project.
-- Safe for AV Fragrance and AR: this file only creates things that start with parts_ (plus two storage buckets).
-- It reads two things AV-AR already has: public.is_admin() and the province list public.shop_ship_provinces.
-- Can be run more than once.
begin;

-- ---------- Tables ----------
create table if not exists public.parts_products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique check (sku ~ '^[A-Z0-9-]{3,40}$'),          -- your own code, used in the web address
  part_no text,                                                          -- manufacturer part number
  name text not null check (length(btrim(name)) between 2 and 160),
  category text not null default 'Other',
  part_type text not null default 'Unconfirmed' check (part_type in ('Genuine','Replacement','Unconfirmed')),
  brand text, side text, description text, warranty text,
  weight_kg numeric(8,2) check (weight_kg is null or weight_kg > 0),
  price numeric(12,2) not null check (price > 0),
  cost numeric(12,2) check (cost is null or cost >= 0),                  -- never readable by the public
  qty integer not null default 0 check (qty >= 0),
  low_stock_at integer not null default 2 check (low_stock_at >= 0),
  status text not null default 'Draft' check (status in ('Draft','Active','Archived')),
  preorder_on boolean not null default true,
  preorder_limit integer not null default 10 check (preorder_limit >= 0),
  universal boolean not null default false,                              -- fits any car (e.g. fluids)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists parts_products_part_no on public.parts_products (upper(part_no), part_type) where part_no is not null;

create table if not exists public.parts_fits (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.parts_products(id) on delete cascade,
  model text not null check (length(btrim(model)) between 1 and 60),
  year_from integer not null check (year_from between 1980 and 2100),
  year_to integer not null check (year_to between 1980 and 2100),
  engine text, notes text,
  check (year_to >= year_from)
);
create index if not exists parts_fits_product on public.parts_fits (product_id);

create table if not exists public.parts_photos (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.parts_products(id) on delete cascade,
  path text not null, sort integer not null default 0, created_at timestamptz not null default now()
);
create index if not exists parts_photos_product on public.parts_photos (product_id);

create table if not exists public.parts_settings (
  id integer primary key default 1 check (id = 1),
  shop_name text not null default 'AV Auto Parts',
  gcash_number text, gcash_name text, bank_name text, bank_account_name text, bank_account_no text,
  contact_email text, contact_mobile text, location text default 'Taguig City', facebook_url text,
  accepting_orders boolean not null default false,
  ship_collect boolean not null default true,                                   -- true = customer pays the courier on delivery
  ship_fee_metro numeric(10,2) not null default 0 check (ship_fee_metro >= 0),
  ship_fee_luzon numeric(10,2) not null default 120 check (ship_fee_luzon >= 0),
  ship_fee_visayas numeric(10,2) not null default 150 check (ship_fee_visayas >= 0),
  ship_fee_mindanao numeric(10,2) not null default 170 check (ship_fee_mindanao >= 0),
  ship_days_metro text not null default '3 to 4 days', ship_days_luzon text not null default '5 to 7 days',
  ship_days_visayas text not null default '7 to 10 days', ship_days_mindanao text not null default '7 to 10 days',
  ship_base_kg numeric(8,2) not null default 3 check (ship_base_kg > 0),       -- weight covered by the region fee
  ship_per_kg numeric(10,2) not null default 0 check (ship_per_kg >= 0),       -- added for every extra kg
  ship_max_kg numeric(8,2) not null default 20 check (ship_max_kg > 0),        -- heavier orders need a delivery quote
  preorder_hold_days integer not null default 7 check (preorder_hold_days between 1 and 30),
  updated_at timestamptz not null default now()
);
insert into public.parts_settings (id) values (1) on conflict do nothing;

create table if not exists public.parts_private (
  id integer primary key default 1 check (id = 1),
  alerts_on boolean not null default true,
  alert_emails text[] not null default '{}',
  notify_secret text not null default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
);
insert into public.parts_private (id) values (1) on conflict do nothing;

create sequence if not exists public.parts_order_no_seq start 5001;
create table if not exists public.parts_orders (
  id uuid primary key default gen_random_uuid(),
  order_no integer not null unique,
  full_name text not null, mobile text not null, email text not null, address text not null, city text not null,
  province text not null, postal_code text not null, ship_region text not null, vehicle text not null, notes text,
  payment_method text not null check (payment_method in ('GCash','Bank transfer')),
  reference_no text not null, receipt_path text not null unique,
  ship_collect boolean not null default false,
  subtotal numeric(12,2) not null, shipping_fee numeric(12,2) not null, total numeric(12,2) not null,
  status text not null default 'Awaiting payment check'
    check (status in ('Awaiting payment check','Paid','Shipped','Completed','Cancelled','Payment rejected')),
  courier text, tracking_no text, reject_reason text, admin_note text,
  stock_released boolean not null default false, resubmit_count integer not null default 0,
  earlier_receipts jsonb not null default '[]',
  status_token uuid not null unique default gen_random_uuid(),
  paid_at timestamptz, shipped_at timestamptz, completed_at timestamptz, notified_at timestamptz, seen_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists parts_orders_created on public.parts_orders (created_at desc);
create index if not exists parts_orders_mobile on public.parts_orders (mobile, created_at);

create table if not exists public.parts_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.parts_orders(id) on delete cascade,
  product_id uuid references public.parts_products(id) on delete set null,
  product_name text not null, sku text not null, part_no text, fits text,
  price numeric(12,2) not null, qty integer not null check (qty > 0), line_total numeric(12,2) not null,
  unit_cost numeric(12,2)
);
create index if not exists parts_order_items_order on public.parts_order_items (order_id);
create index if not exists parts_order_items_product on public.parts_order_items (product_id);

create table if not exists public.parts_order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.parts_orders(id) on delete cascade,
  status text not null, note text, by_name text, at timestamptz not null default now()
);
create index if not exists parts_order_events_order on public.parts_order_events (order_id);

create table if not exists public.parts_preorders (
  id uuid primary key default gen_random_uuid(),
  preorder_no integer generated always as identity,
  product_id uuid not null references public.parts_products(id) on delete cascade,
  product_name text not null, qty integer not null check (qty between 1 and 3),
  full_name text not null, mobile text not null, email text not null, vehicle text,
  status text not null default 'Waiting' check (status in ('Waiting','Notified','Ordered','Cancelled')),
  claim_token uuid not null unique default gen_random_uuid(),
  hold_until timestamptz, order_id uuid references public.parts_orders(id) on delete set null,
  alerted_at timestamptz, seen_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists parts_preorders_product on public.parts_preorders (product_id, status);

-- Contact messages and "does it fit my car?" requests
create table if not exists public.parts_messages (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('Fit request','Message','Delivery quote')),
  name text not null, email text, mobile text not null,
  vehicle text, chassis_no text, part_needed text, message text,
  handled boolean not null default false, notified_at timestamptz, seen_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.parts_inventory_log (
  id bigint generated always as identity primary key,
  product_id uuid, product_name text not null, change integer not null, qty_after integer not null,
  reason text not null, changed_by_name text, changed_at timestamptz not null default now()
);

-- ---------- Security: nobody gets anything unless it is listed here ----------
do $$ declare t text; begin
  foreach t in array array['parts_products','parts_fits','parts_photos','parts_settings','parts_private','parts_orders','parts_order_items',
                           'parts_order_events','parts_preorders','parts_messages','parts_inventory_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_admin', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_admin', t);
  end loop;
end $$;
revoke all on sequence public.parts_order_no_seq from anon, authenticated;
grant select, insert, update, delete on public.parts_products, public.parts_fits, public.parts_photos to authenticated;
grant select, update on public.parts_settings, public.parts_private to authenticated;
grant select on public.parts_orders, public.parts_order_items, public.parts_order_events, public.parts_inventory_log to authenticated;
grant update (admin_note, seen_at) on public.parts_orders to authenticated;
grant select on public.parts_preorders, public.parts_messages to authenticated;
grant update (status, seen_at) on public.parts_preorders to authenticated;
grant update (handled, seen_at) on public.parts_messages to authenticated;

-- The public sees active parts only, and never cost, low-stock level or part status history
grant select (id, sku, part_no, name, category, part_type, brand, side, description, warranty, weight_kg, price, status, universal, created_at)
  on public.parts_products to anon;
grant select on public.parts_fits, public.parts_photos to anon;
grant select on public.parts_settings to anon;
drop policy if exists parts_products_public on public.parts_products;
create policy parts_products_public on public.parts_products for select to anon using (status = 'Active');
drop policy if exists parts_fits_public on public.parts_fits;
create policy parts_fits_public on public.parts_fits for select to anon
  using (exists (select 1 from public.parts_products p where p.id = product_id and p.status = 'Active'));
drop policy if exists parts_photos_public on public.parts_photos;
create policy parts_photos_public on public.parts_photos for select to anon
  using (exists (select 1 from public.parts_products p where p.id = product_id and p.status = 'Active'));
drop policy if exists parts_settings_public on public.parts_settings;
create policy parts_settings_public on public.parts_settings for select to anon using (true);

-- ---------- Storage: public part photos, private receipts ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('parts-photos', 'parts-photos', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('parts-receipts', 'parts-receipts', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;
drop policy if exists parts_photos_admin_all on storage.objects;
create policy parts_photos_admin_all on storage.objects for all to authenticated
  using (bucket_id = 'parts-photos' and public.is_admin()) with check (bucket_id = 'parts-photos' and public.is_admin());
drop policy if exists parts_receipts_upload on storage.objects;
create policy parts_receipts_upload on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'parts-receipts' and name ~ '^receipts/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$');
drop policy if exists parts_receipts_admin_read on storage.objects;
create policy parts_receipts_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'parts-receipts' and public.is_admin());
drop policy if exists parts_receipts_admin_delete on storage.objects;
create policy parts_receipts_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'parts-receipts' and public.is_admin());

-- ---------- Stock history ----------
create or replace function public.parts_products_log() returns trigger language plpgsql security definer set search_path = public as $$
declare d integer; who text;
begin
  d := case tg_op when 'INSERT' then new.qty else new.qty - old.qty end;
  if d <> 0 then
    select coalesce(nullif(full_name, ''), email) into who from public.profiles where id = auth.uid();
    insert into public.parts_inventory_log (product_id, product_name, change, qty_after, reason, changed_by_name)
    values (new.id, new.name, d, new.qty,
            coalesce(nullif(current_setting('parts.reason', true), ''), case tg_op when 'INSERT' then 'Opening stock' else 'Manual adjustment' end), who);
  end if;
  return new;
end $$;
drop trigger if exists parts_products_log on public.parts_products;
create trigger parts_products_log after insert or update of qty on public.parts_products for each row execute function public.parts_products_log();
create or replace function public.parts_touch() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists parts_products_touch on public.parts_products;
create trigger parts_products_touch before update on public.parts_products for each row execute function public.parts_touch();
drop trigger if exists parts_settings_touch on public.parts_settings;
create trigger parts_settings_touch before update on public.parts_settings for each row execute function public.parts_touch();

-- ---------- Functions the shop uses ----------
-- pieces held for pre-order customers who were told the part is back
create or replace function public.parts_held(p_product uuid, p_mine uuid[] default '{}') returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(qty), 0)::int from public.parts_preorders
   where product_id = p_product and status = 'Notified' and hold_until > now() and not (id = any(p_mine)) $$;

create or replace function public.parts_stock_public() returns table (product_id uuid, available integer, preorder_left integer)
language sql stable security definer set search_path = public as $$
  select p.id, greatest(p.qty - public.parts_held(p.id), 0),
         case when p.preorder_on then greatest(p.preorder_limit - (select coalesce(sum(r.qty), 0)::int from public.parts_preorders r
              where r.product_id = p.id and (r.status = 'Waiting' or (r.status = 'Notified' and r.hold_until > now()))), 0) else 0 end
    from public.parts_products p where p.status = 'Active' $$;

create or replace function public.parts_claim_info(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('product_id', product_id, 'qty', qty, 'hold_until', hold_until, 'first_name', split_part(btrim(full_name), ' ', 1))
    from public.parts_preorders where claim_token = p_token and status = 'Notified' and hold_until > now() $$;

create or replace function public.parts_clean_mobile(m text) returns text language plpgsql immutable set search_path = public as $$
begin
  m := regexp_replace(coalesce(m, ''), '[\s\-()]', '', 'g');
  if m ~ '^\+639\d{9}$' then m := '0' || substr(m, 4); end if;
  if m !~ '^09\d{9}$' then raise exception 'Please enter a valid mobile number (09XX XXX XXXX).'; end if;
  return m;
end $$;

create or replace function public.parts_check_receipt(r text) returns void language plpgsql security definer set search_path = public as $$
begin
  if r !~ '^receipts/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$'
     or not exists (select 1 from storage.objects where bucket_id = 'parts-receipts' and name = r) then
    raise exception 'Please upload the screenshot of your payment.';
  end if;
  if exists (select 1 from public.parts_orders where receipt_path = r)
     or exists (select 1 from public.parts_orders, jsonb_array_elements(earlier_receipts) e where e->>'receipt_path' = r) then
    raise exception 'This receipt was already used. Please upload the screenshot again.';
  end if;
end $$;

create or replace function public.parts_place_order(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s public.parts_settings; pr public.parts_products; it record;
  v_name text := btrim(coalesce(p->>'full_name', '')); v_mobile text; v_email text := lower(btrim(coalesce(p->>'email', '')));
  v_addr text := btrim(coalesce(p->>'address', '')); v_city text := btrim(coalesce(p->>'city', ''));
  v_postal text := btrim(coalesce(p->>'postal_code', '')); v_car text := btrim(coalesce(p->>'vehicle', ''));
  v_ref text := btrim(coalesce(p->>'reference_no', '')); v_rcpt text := coalesce(p->>'receipt_path', '');
  v_pay text := coalesce(p->>'payment_method', ''); v_notes text := nullif(btrim(coalesce(p->>'notes', '')), '');
  v_region text; v_prov text; v_claim uuid; mine uuid[]; free integer;
  sub numeric(12,2) := 0; kg numeric := 0; ship numeric(12,2); oid uuid := gen_random_uuid(); ono integer; tok uuid := gen_random_uuid();
begin
  select * into s from public.parts_settings where id = 1 for update;   -- one order at a time, so stock can't be sold twice
  if s.id is null or not s.accepting_orders then raise exception 'The shop is not accepting orders right now.'; end if;
  if length(v_name) not between 2 and 120 then raise exception 'Please enter your full name.'; end if;
  v_mobile := public.parts_clean_mobile(p->>'mobile');
  if v_email !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' or length(v_email) > 120 then raise exception 'Please enter a valid email address.'; end if;
  if length(v_addr) not between 5 and 250 then raise exception 'Please enter your complete address.'; end if;
  if length(v_city) not between 2 and 80 then raise exception 'Please enter your city or municipality.'; end if;
  if v_postal !~ '^\d{4}$' then raise exception 'Please enter a 4-digit postal code.'; end if;
  if length(v_car) not between 4 and 120 then raise exception 'Please enter your car model and year.'; end if;
  if coalesce(p->>'fit_ok', '') <> 'true' then raise exception 'Please confirm that you checked the parts fit your car.'; end if;
  if v_notes is not null and length(v_notes) > 500 then raise exception 'Notes can be up to 500 characters.'; end if;
  select region, name into v_region, v_prov from public.shop_ship_provinces where lower(name) = lower(btrim(coalesce(p->>'province', ''))) limit 1;
  if v_region is null then raise exception 'Please pick your province from the list.'; end if;
  if not ((v_pay = 'GCash' and coalesce(s.gcash_number, '') <> '') or (v_pay = 'Bank transfer' and coalesce(s.bank_account_no, '') <> '')) then
    raise exception 'Please choose a payment method.'; end if;
  if length(v_ref) not between 4 and 40 then raise exception 'Please enter the reference number from your receipt.'; end if;
  perform public.parts_check_receipt(v_rcpt);
  if (select count(*) from public.parts_orders where mobile = v_mobile and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many orders from this number. Please try again later or contact us.'; end if;
  if jsonb_typeof(p->'items') is distinct from 'array' or jsonb_array_length(p->'items') not between 1 and 20 then raise exception 'Your cart is empty.'; end if;

  begin v_claim := nullif(p->>'claim', '')::uuid; exception when others then v_claim := null; end;
  select coalesce(array_agg(id), '{}') into mine from public.parts_preorders
   where status = 'Notified' and hold_until > now() and ((v_claim is not null and claim_token = v_claim) or (mobile = v_mobile and email = v_email));

  ono := nextval('public.parts_order_no_seq');
  perform set_config('parts.reason', 'Order #' || ono, true);
  insert into public.parts_orders (id, order_no, full_name, mobile, email, address, city, province, postal_code, ship_region, vehicle, notes,
                                   payment_method, reference_no, receipt_path, subtotal, shipping_fee, total, status_token, ship_collect)
  values (oid, ono, v_name, v_mobile, v_email, v_addr, v_city, v_prov, v_postal, v_region, v_car, v_notes, v_pay, v_ref, v_rcpt, 0, 0, 0, tok, s.ship_collect);

  for it in select (x->>'product_id')::uuid as id, sum((x->>'qty')::int)::int as q from jsonb_array_elements(p->'items') x group by 1 order by 1 loop
    if it.q is null or it.q not between 1 and 10 then raise exception 'Quantity must be 1 to 10.'; end if;
    select * into pr from public.parts_products where id = it.id for update;
    if pr.id is null or pr.status <> 'Active' then raise exception 'A part in your cart is no longer available. Please refresh your cart.'; end if;
    free := pr.qty - public.parts_held(pr.id, mine);
    if free < it.q then
      if free <= 0 then raise exception '% is out of stock. You can pre-order it on its page.', pr.name; end if;
      raise exception 'Only % left of %. Please lower the quantity.', free, pr.name;
    end if;
    update public.parts_products set qty = qty - it.q where id = pr.id;
    insert into public.parts_order_items (order_id, product_id, product_name, sku, part_no, fits, price, qty, line_total, unit_cost)
    values (oid, pr.id, pr.name, pr.sku, pr.part_no,
            case when pr.universal then 'Any car' else (select string_agg(f.model || ' ' || f.year_from || '-' || f.year_to || coalesce(' ' || f.engine, ''), ', ' order by f.model)
              from public.parts_fits f where f.product_id = pr.id) end,
            pr.price, it.q, pr.price * it.q, pr.cost);
    sub := sub + pr.price * it.q; kg := kg + coalesce(pr.weight_kg, 0) * it.q;
  end loop;

  if kg > s.ship_max_kg then raise exception 'This order is too heavy for regular delivery. Please ask us for a delivery quote before you pay.'; end if;
  ship := case when s.ship_collect then 0 else case v_region when 'Metro Manila' then s.ship_fee_metro when 'Luzon' then s.ship_fee_luzon when 'Visayas' then s.ship_fee_visayas else s.ship_fee_mindanao end
          + ceil(greatest(kg - s.ship_base_kg, 0)) * s.ship_per_kg end;
  if (p->>'expected_total')::numeric is distinct from sub + ship then
    raise exception 'The total is now ₱%. Please refresh the page and check it. If you already paid, message us and we will sort it out.', to_char(sub + ship, 'FM999,999,990.00');
  end if;
  update public.parts_orders set subtotal = sub, shipping_fee = ship, total = sub + ship where id = oid;
  update public.parts_preorders set status = 'Ordered', order_id = oid, updated_at = now()
   where id = any(mine) and product_id in (select product_id from public.parts_order_items where order_id = oid);
  insert into public.parts_order_events (order_id, status, note, by_name) values (oid, 'Awaiting payment check', 'Order placed on the website', v_name);
  return jsonb_build_object('order_no', ono, 'total', sub + ship, 'status_token', tok);
end $$;

create or replace function public.parts_order_status(p_token uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o public.parts_orders;
begin
  select * into o from public.parts_orders where status_token = p_token;
  if o.id is null then return null; end if;
  return jsonb_build_object('order_no', o.order_no, 'created_at', o.created_at, 'status', o.status, 'first_name', split_part(o.full_name, ' ', 1),
    'vehicle', o.vehicle, 'payment_method', o.payment_method, 'reference_no', o.reference_no, 'subtotal', o.subtotal, 'shipping_fee', o.shipping_fee, 'ship_collect', o.ship_collect, 'total', o.total,
    'reject_reason', case when o.status = 'Payment rejected' then o.reject_reason end, 'courier', o.courier, 'tracking_no', o.tracking_no,
    'paid_at', o.paid_at, 'shipped_at', o.shipped_at, 'completed_at', o.completed_at, 'tries_left', greatest(3 - o.resubmit_count, 0),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', product_name, 'fits', fits, 'qty', qty, 'line_total', line_total) order by product_name), '[]')
                from public.parts_order_items where order_id = o.id));
end $$;

create or replace function public.parts_resubmit_payment(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare o public.parts_orders; i record; have integer; tok uuid; v_ref text := btrim(coalesce(p->>'reference_no', '')); v_rcpt text := coalesce(p->>'receipt_path', '');
begin
  begin tok := (p->>'token')::uuid; exception when others then tok := null; end;
  select * into o from public.parts_orders where status_token = tok for update;
  if o.id is null then raise exception 'This order link is not valid.'; end if;
  if o.status <> 'Payment rejected' then raise exception 'This order doesn''t need a new receipt.'; end if;
  if o.resubmit_count >= 3 then raise exception 'You have sent 3 new receipts already. Please message us.'; end if;
  if length(v_ref) not between 4 and 40 then raise exception 'Please enter the reference number from your receipt.'; end if;
  perform public.parts_check_receipt(v_rcpt);
  if o.stock_released then
    perform set_config('parts.reason', 'Order #' || o.order_no || ' new receipt', true);
    for i in select product_id, product_name, sum(qty)::int q from public.parts_order_items where order_id = o.id group by 1, 2 order by 1 loop
      select qty into have from public.parts_products where id = i.product_id for update;
      if coalesce(have, 0) - public.parts_held(i.product_id) < i.q then raise exception 'Sorry, % sold out after your order. Please message us and we will help you.', i.product_name; end if;
      update public.parts_products set qty = qty - i.q where id = i.product_id;
    end loop;
  end if;
  update public.parts_orders set
    earlier_receipts = earlier_receipts || jsonb_build_array(jsonb_build_object('reference_no', o.reference_no, 'receipt_path', o.receipt_path, 'reject_reason', o.reject_reason, 'replaced_at', now())),
    reference_no = v_ref, receipt_path = v_rcpt, status = 'Awaiting payment check', reject_reason = null, resubmit_count = o.resubmit_count + 1,
    stock_released = false, seen_at = null, updated_at = now() where id = o.id;
  insert into public.parts_order_events (order_id, status, note, by_name) values (o.id, 'Awaiting payment check', 'New receipt sent on the website', o.full_name);
  return jsonb_build_object('order_no', o.order_no);
end $$;

create or replace function public.parts_place_preorder(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare pr public.parts_products; v_mobile text; v_name text := btrim(coalesce(p->>'full_name', '')); v_email text := lower(btrim(coalesce(p->>'email', '')));
  q integer := (p->>'qty')::int; slots integer; n integer; v_car text := nullif(btrim(coalesce(p->>'vehicle', '')), '');
begin
  if length(v_name) not between 2 and 120 then raise exception 'Please enter your full name.'; end if;
  v_mobile := public.parts_clean_mobile(p->>'mobile');
  if v_email !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' or length(v_email) > 120 then raise exception 'Please enter a valid email address.'; end if;
  if v_car is not null and length(v_car) > 120 then raise exception 'Please shorten your car details.'; end if;
  if q is null or q not between 1 and 3 then raise exception 'You can pre-order 1 to 3 pieces.'; end if;
  select * into pr from public.parts_products where id = (p->>'product_id')::uuid for update;
  if pr.id is null or pr.status <> 'Active' or not pr.preorder_on then raise exception 'Pre-order is not open for this part.'; end if;
  if pr.qty - public.parts_held(pr.id) > 0 then raise exception '% is in stock right now. Please add it to your cart instead.', pr.name; end if;
  if exists (select 1 from public.parts_preorders where product_id = pr.id and mobile = v_mobile and (status = 'Waiting' or (status = 'Notified' and hold_until > now()))) then
    raise exception 'You''re already on the list for this part. We''ll contact you when it''s back.'; end if;
  if (select count(*) from public.parts_preorders where mobile = v_mobile and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many pre-orders from this number. Please try again later.'; end if;
  select preorder_left into slots from public.parts_stock_public() where product_id = pr.id;
  if slots < q then raise exception 'Only % pre-order slot(s) left for this part.', slots; end if;
  insert into public.parts_preorders (product_id, product_name, qty, full_name, mobile, email, vehicle)
  values (pr.id, pr.name, q, v_name, v_mobile, v_email, v_car) returning preorder_no into n;
  return jsonb_build_object('preorder_no', n);
end $$;

create or replace function public.parts_send_message(p jsonb) returns void language plpgsql security definer set search_path = public as $$
declare k text := coalesce(p->>'kind', 'Message'); n text := btrim(coalesce(p->>'name', '')); m text; e text := nullif(lower(btrim(coalesce(p->>'email', ''))), '');
  car text := nullif(btrim(coalesce(p->>'vehicle', '')), ''); vin text := nullif(upper(btrim(coalesce(p->>'chassis_no', ''))), '');
  part text := nullif(btrim(coalesce(p->>'part_needed', '')), ''); msg text := nullif(btrim(coalesce(p->>'message', '')), '');
begin
  if k not in ('Fit request', 'Message', 'Delivery quote') then raise exception 'Unknown request.'; end if;
  if length(n) not between 2 and 120 then raise exception 'Please enter your name.'; end if;
  m := public.parts_clean_mobile(p->>'mobile');
  if e is not null and (e !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' or length(e) > 120) then raise exception 'Please enter a valid email address.'; end if;
  if k = 'Fit request' and (part is null or (car is null and vin is null)) then raise exception 'Please tell us the part and your car model or chassis number.'; end if;
  if k = 'Message' and msg is null then raise exception 'Please write your message.'; end if;
  if greatest(length(coalesce(car, '')), length(coalesce(vin, ''))) > 120 or length(coalesce(part, '')) > 500 or length(coalesce(msg, '')) > 2000 then
    raise exception 'Your message is too long.'; end if;
  if (select count(*) from public.parts_messages where mobile = m and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'You have sent several messages already. We will get back to you soon.'; end if;
  insert into public.parts_messages (kind, name, email, mobile, vehicle, chassis_no, part_needed, message) values (k, n, e, m, car, vin, part, msg);
end $$;

-- ---------- Functions for AV-AR admins ----------
create or replace function public.parts_set_order_status(p_order uuid, p_status text, p_note text default null, p_courier text default null, p_tracking text default null)
returns void language plpgsql security definer set search_path = public as $$
declare o public.parts_orders; i record; who text;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Only admins can update orders.'; end if;
  select * into o from public.parts_orders where id = p_order for update;
  if o.id is null then raise exception 'Order not found.'; end if;
  if not ((o.status = 'Awaiting payment check' and p_status in ('Paid','Payment rejected','Cancelled')) or (o.status = 'Payment rejected' and p_status = 'Cancelled')
       or (o.status = 'Paid' and p_status in ('Shipped','Cancelled')) or (o.status = 'Shipped' and p_status = 'Completed')) then
    raise exception 'An order that is "%" cannot be changed to "%".', o.status, p_status; end if;
  if p_status = 'Shipped' and coalesce(btrim(p_courier), '') = '' then raise exception 'Please enter the courier.'; end if;
  if p_status in ('Payment rejected','Cancelled') and not o.stock_released then
    perform set_config('parts.reason', 'Order #' || o.order_no || ' ' || lower(p_status), true);
    for i in select product_id, qty from public.parts_order_items where order_id = o.id and product_id is not null order by product_id loop
      update public.parts_products set qty = qty + i.qty where id = i.product_id;
    end loop;
  end if;
  update public.parts_orders set status = p_status, updated_at = now(),
    stock_released = stock_released or p_status in ('Payment rejected','Cancelled'),
    reject_reason = case when p_status = 'Payment rejected' then nullif(btrim(coalesce(p_note, '')), '') else reject_reason end,
    paid_at = case when p_status = 'Paid' then now() else paid_at end, shipped_at = case when p_status = 'Shipped' then now() else shipped_at end,
    completed_at = case when p_status = 'Completed' then now() else completed_at end,
    courier = case when p_status = 'Shipped' then btrim(p_courier) else courier end,
    tracking_no = case when p_status = 'Shipped' then nullif(btrim(coalesce(p_tracking, '')), '') else tracking_no end where id = o.id;
  select coalesce(nullif(full_name, ''), email) into who from public.profiles where id = auth.uid();
  insert into public.parts_order_events (order_id, status, note, by_name) values (o.id, p_status, nullif(btrim(coalesce(p_note, '')), ''), who);
end $$;

create or replace function public.parts_preorder_notify(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.parts_preorders; have integer; days integer;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Only admins can do this.'; end if;
  select * into r from public.parts_preorders where id = p_id for update;
  if r.id is null or r.status <> 'Waiting' then raise exception 'This pre-order is not waiting.'; end if;
  select qty into have from public.parts_products where id = r.product_id for update;
  if have - public.parts_held(r.product_id) < r.qty then raise exception 'Not enough stock to hold for this customer.'; end if;
  select preorder_hold_days into days from public.parts_settings where id = 1;
  update public.parts_preorders set status = 'Notified', hold_until = now() + make_interval(days => days), updated_at = now() where id = p_id returning * into r;
  return jsonb_build_object('claim_token', r.claim_token, 'hold_until', r.hold_until, 'mobile', r.mobile, 'email', r.email);
end $$;

-- The website's email alert asks for new items with the secret key from parts_private
create or replace function public.parts_pending_notices(p_secret text) returns jsonb language plpgsql security definer set search_path = public as $$
declare pv public.parts_private; o jsonb; m jsonb; r jsonb;
begin
  select * into pv from public.parts_private where id = 1;
  if pv.id is null or p_secret is null or p_secret <> pv.notify_secret then raise exception 'Not allowed.'; end if;
  if not pv.alerts_on or cardinality(pv.alert_emails) = 0 then return jsonb_build_object('to', '[]'::jsonb, 'orders', '[]'::jsonb, 'messages', '[]'::jsonb, 'preorders', '[]'::jsonb); end if;
  with u as (update public.parts_orders set notified_at = now() where id in (select id from public.parts_orders where notified_at is null order by created_at limit 20 for update skip locked) returning *)
    select jsonb_agg(jsonb_build_object('order_no', order_no, 'full_name', full_name, 'mobile', mobile, 'vehicle', vehicle, 'total', total, 'payment_method', payment_method, 'reference_no', reference_no,
      'items', (select jsonb_agg(i.qty || ' x ' || i.product_name || coalesce(' (' || i.part_no || ')', '')) from public.parts_order_items i where i.order_id = u.id))) into o from u;
  with u as (update public.parts_messages set notified_at = now() where id in (select id from public.parts_messages where notified_at is null order by created_at limit 20 for update skip locked) returning *)
    select jsonb_agg(to_jsonb(u) - 'handled' - 'notified_at' - 'seen_at') into m from u;
  with u as (update public.parts_preorders set alerted_at = now() where id in (select id from public.parts_preorders where alerted_at is null order by created_at limit 20 for update skip locked) returning *)
    select jsonb_agg(jsonb_build_object('preorder_no', preorder_no, 'product_name', product_name, 'qty', qty, 'full_name', full_name, 'mobile', mobile, 'email', email, 'vehicle', vehicle)) into r from u;
  return jsonb_build_object('to', to_jsonb(pv.alert_emails), 'orders', coalesce(o, '[]'), 'messages', coalesce(m, '[]'), 'preorders', coalesce(r, '[]'));
end $$;

-- ---------- Who may run which function ----------
do $$ declare f record; begin
  for f in select oid::regprocedure as sig from pg_proc where pronamespace = 'public'::regnamespace and proname like 'parts\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;
grant execute on function public.parts_stock_public(), public.parts_claim_info(uuid), public.parts_place_order(jsonb), public.parts_order_status(uuid),
  public.parts_resubmit_payment(jsonb), public.parts_place_preorder(jsonb), public.parts_send_message(jsonb), public.parts_pending_notices(text) to anon, authenticated;
grant execute on function public.parts_set_order_status(uuid, text, text, text, text), public.parts_preorder_notify(uuid) to authenticated;
commit;
