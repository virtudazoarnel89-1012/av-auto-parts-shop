# AV Auto Parts shop

Online shop for brand-new parts that fit Hyundai cars. Built from the AV Fragrance shop, with its own tables in the AV-AR database.

## Sample mode
`NEXT_PUBLIC_SAMPLE=1` shows the parts in `lib/samples.ts` as "Price on request", with ordering off. It also hides the site from Google.

## Going live
1. Run `supabase/parts_shop.sql` in the AV-AR Supabase project (done Dec 28, 2026, with `parts_shop_02_courier_collect.sql` and `parts_shop_03_customers.sql`). It only adds tables that start with `parts_`.
2. In Vercel, import this repo and add the variables listed in `.env.example`.
3. Fill in `parts_settings` (GCash, contact details, delivery fees) and add the parts with the cars they fit and their weight.
4. Read `app/policies/page.tsx` and approve the returns and warranty wording.
5. Remove `NEXT_PUBLIC_SAMPLE`, redeploy, then set `accepting_orders` to true.

Leaving a part's weight blank counts as 0 kg, so always fill it in for heavy parts.

## Not built yet
AV-AR pages for parts products and Excel upload, reviews, and finance reports by business.
