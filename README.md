# Main Street Math website

mainstmath.com: program info, registration and card payment for Main Street Math (Nyack, NY).

## How it works

- **Home page** (`app/page.jsx`) shows the programs and pulls the current cycle's dates and prices from the Notion **Cycles** database. It refreshes every 5 minutes.
- **Register** (`app/register`) is one form for a family: students, programs, parent contact, emergency contact and pickup.
- **`/api/register`** finds or creates the **Family** (matched by email) and the **Students** in Notion, then creates an **Enrollment** for each program picked:
  - a seat is open → status *Pending payment*, and the parent goes to Stripe Checkout
  - the group is full → status *Waitlist*, and nothing is charged
- **`/api/stripe-webhook`** marks enrollments *Enrolled* with the amount, *Card* and the date once Stripe confirms payment. If checkout expires (30 minutes) or the parent cancels, the held spots become *Withdrawn* so other families can take them.

## Running a new cycle

Add a row in the Notion **Cycles** database for each program: Program, Cycle #, Dates (first to last Monday), Sessions, Price and Capacity. It appears on the site within 5 minutes. Nothing in the code needs to change.

## Settings (Vercel → Project → Settings → Environment Variables)

| Name | Where it comes from |
|---|---|
| `NOTION_TOKEN` | Notion → Settings → Connections → Develop or manage integrations → your "Main Street Math website" integration → Internal integration secret. The Main Street Math page must be shared with this integration. |
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys → Secret key (starts with `sk_`) |
| `STRIPE_WEBHOOK_SECRET` | Stripe → Developers → Webhooks → the endpoint for `https://mainstmath.com/api/stripe-webhook` → Signing secret (starts with `whsec_`). Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`. |
| `SITE_URL` | `https://mainstmath.com` |

Never commit these values or paste them anywhere public.

## Local development

```
npm install
npm run dev
```
