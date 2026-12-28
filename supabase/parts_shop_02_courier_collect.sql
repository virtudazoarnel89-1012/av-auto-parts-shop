-- Customer pays the courier on delivery (Option 2). For a database that already ran the first parts_shop.sql.
-- A new database only needs parts_shop.sql.
begin;
alter table public.parts_settings add column if not exists ship_collect boolean not null default true;
alter table public.parts_orders add column if not exists ship_collect boolean not null default false;
do $$
declare d text; r text[];
begin
  d := pg_get_functiondef('public.parts_place_order(jsonb)'::regprocedure);
  if position('ship_collect' in d) = 0 then
    foreach r slice 1 in array array[
      ['subtotal, shipping_fee, total, status_token)', 'subtotal, shipping_fee, total, status_token, ship_collect)'],
      ['v_rcpt, 0, 0, 0, tok);', 'v_rcpt, 0, 0, 0, tok, s.ship_collect);'],
      ['ship := case v_region when', 'ship := case when s.ship_collect then 0 else case v_region when'],
      ['* s.ship_per_kg;', '* s.ship_per_kg end;']] loop
      if position(r[1] in d) = 0 then raise exception 'Unexpected version of parts_place_order: %', r[1]; end if;
      d := replace(d, r[1], r[2]);
    end loop;
    execute d;
  end if;
  d := pg_get_functiondef('public.parts_order_status(uuid)'::regprocedure);
  if position('ship_collect' in d) = 0 then
    d := replace(d, '''shipping_fee'', o.shipping_fee,', '''shipping_fee'', o.shipping_fee, ''ship_collect'', o.ship_collect,');
    if position('ship_collect' in d) = 0 then raise exception 'Unexpected version of parts_order_status'; end if;
    execute d;
  end if;
end $$;
commit;
