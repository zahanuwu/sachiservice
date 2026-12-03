This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Discord webhook

Copy `.env.example` to `.env.local` and set `DISCORD_WEBHOOK_URL` to a private Discord webhook URL. Keep it server-side; never use a `NEXT_PUBLIC_` prefix. Admin Studio only reports whether the server variable is configured; it never stores or returns the URL. The webhook receives minimal order, booking, VietQR, card top-up, and game top-up notifications. Card requests do not collect card serials or PINs, and payments are not verified automatically; the shop must reconcile them before processing. `DISCORD_GAME_TOPUP_WEBHOOK_URL` remains a backwards-compatible fallback for existing deployments.

## Supabase accounts and roles

Authentication uses Supabase Auth. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and the exact `NEXT_PUBLIC_ADMIN_EMAIL`. The Admin email is only a login identifier; it does not grant Admin permissions. Never put a Supabase secret/service-role key or a PIN in a `NEXT_PUBLIC_` variable.

Apply `supabase/migrations/20261204000000_profiles.sql` in the Supabase SQL Editor. New registrations receive the `customer` role and cannot set their own role or staff assignment. After registering and verifying the owner account, promote that exact email in the SQL Editor:

```sql
update public.profiles
set role = 'admin'
where lower(email) = lower('owner@example.com');
```

Assign a staff account and its matching booking profile by setting its role and `staff_id` in `public.profiles`. Use the existing talent ID from the app data. Do not grant roles based on an email containing a word such as `admin`. The Admin quick-login form uses the Supabase Auth password for the exact configured Admin email; choose a strong, unique password and do not use the example PIN `240899`.

This project still stores shop settings, orders, and posts in browser `localStorage`. Supabase authenticates accounts and supplies the role shown in the UI, but this prototype does not enforce Admin/staff permissions on shared server-side shop data. Do not use it as production data or financial access control until those writes are moved behind server authorization and database policies.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
