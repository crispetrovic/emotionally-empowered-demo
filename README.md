# Emotionally Empowered

A web app for logging emotions in a journal-style flow. It includes a few built-in exercises (root cause analysis, empowerment plans, positive affirmations), charts of past entries, and a five-lesson course.

**Live demo:** https://emotionally-empowered-demo.vercel.app

The demo is not hosted permanently and runs entirely in test mode. Please read [Known limitations and disclosures](#known-limitations-and-disclosures) before you try it.

## Trying the demo

1. Sign up at https://emotionally-empowered-demo.vercel.app/signup.
2. Go to **Make entry** and log an emotion. The flow asks for an emotion, a location, and a description, and then offers some next steps. Click **Just record this entry**.
3. Look at **History** and **Chart** to see your entries.
4. Free accounts can save 5 entries. After that, and for the lessons, the app asks for a subscription.
5. To subscribe, use Stripe's test card `4242 4242 4242 4242` with any future expiry date and any CVC. No real card is needed and no real charge is made.

## What the app does

- **Accounts.** Sign in with Google or email and password. Google sign-in runs through a custom server-side OAuth flow that hands the browser a Firebase custom token.
- **Entries.** A step-by-step flow where you pick an emotion (from a list stored in Firestore), then add a location and a description, then choose an action. Each entry is stored under the signed-in user with a timestamp.
- **Exercises.** From an entry you can continue into one of three exercises, each with its own form and a view page for saved results:
  - Root cause analysis
  - Empowerment plan
  - Positive affirmation
- **History.** Browse past entries, search them, filter by date range, and mark favorites. Times are shown in the timezone set in Settings.
- **Charts.** A radial chart of how often each emotion was logged, and a heatmap of emotion patterns over time.
- **Good Vibes.** Pick a vibe message from a set stored in Firestore. The current vibe is shown on the home page.
- **Lessons.** Five lessons that unlock in order. Each has a challenge. Some use a timer, and the last two are completed through journal entries on separate days. Lessons are part of the paid tier.
- **Subscriptions.** Stripe Checkout starts a subscription, and a Stripe webhook updates the subscription status on the user. Stripe's customer portal handles managing or cancelling it.
- **Settings.** Theme, timezone, a notifications toggle, and subscription management.
- **Admin area.** Restricted with Firebase custom claims. It includes a content manager for lessons and other content.

## Tech stack

| Area | What it uses |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling and UI | Tailwind CSS, Framer Motion, Recharts |
| Auth and data | Firebase Auth, Firestore, Firebase Admin SDK |
| Payments | Stripe (Checkout, webhooks, customer portal) |
| Dates | date-fns, date-fns-tz |
| Tests | Jest, React Testing Library |
| Runtime and hosting | Node 22, Vercel |

## How it is put together

- **Environments.** `NEXT_PUBLIC_APP_ENV` is `local`, `dev`, or `production`. Each environment uses its own Firebase project and its own Stripe keys, price ID, and webhook secret. Small helper modules in `src/utils` pick the right values.
- **Data.** Per-user data lives under `users/{uid}`. Firestore security rules limit each signed-in user to their own documents. Shared content (emotions, lessons, vibes) is readable by signed-in users and writable only by admins.
- **API routes.** Server routes in `src/app/api` verify the Firebase ID token on each request before touching data.
- **Sign-in.** `/api/auth/google/start` and `/api/auth/google/callback` run the Google OAuth flow, look up or create the Firebase user, and create a session.
- **Subscriptions.** The Stripe webhook handles `checkout.session.completed` and the `customer.subscription.created`, `updated`, and `deleted` events, and writes the subscription status to the user document.

## History

This project has been worked on for a while. I originally wrote the application in PHP, then rewrote it in Next.js out of curiosity, to learn a new framework and stack.

The Next.js version was built with Cursor. While I worked, I kept a file that logs decisions and changes (`project_config.md`, which has dated change log entries from 2024 and 2025), and I wrote tests as I went (85 test files).

The screenshot below is from the private repository where the app was developed. This public repository is a snapshot of the project, so it starts from a single commit.

![Screenshot of the private repository, showing 470 commits](docs/images/private-repo-history.jpg)

## Known limitations and disclosures

- **Not hosted permanently.** The demo runs on free tiers of Vercel, Firebase, and Stripe's test mode, and it may be taken down. The first request after a quiet period can be slow.
- **Test mode only.** Stripe is in test mode. Real cards will not work and nothing real is charged.
- **Demo data.** The demo uses its own Firebase project. Each signed-in user can only reach their own data, but please do not enter real personal or sensitive information. Data in the demo database may be deleted at any time.
- **Push notifications are not set up.** The code for Firebase Cloud Messaging is in the repository, but notifications are not configured for the demo.
- **The welcome tour is disabled.** It was turned off during the React 19 upgrade and shows a "temporarily disabled" message.
- **Builds skip type and lint errors.** `next.config.js` sets `typescript.ignoreBuildErrors` and `eslint.ignoreDuringBuilds` to `true`, so a Vercel build does not fail on them. `npm run typecheck` and `npm run lint` are available to run by hand.
- **Verbose browser console.** Debug logging is still on, so the console is noisy.
- **Short wait after checkout.** The success page deliberately pauses for a few seconds before it redirects.
- **Password reset emails may not arrive.** Reset emails are sent by Firebase's default sender. They are delivered to Gmail, but some providers, such as Yahoo, may not deliver them.

## Tests

The test suite uses Jest and React Testing Library. The tests live in `src/__tests__` and next to the API routes they cover. They are included so you can read how the app's behavior is checked.

## Code use

This repository is public so the code can be read. No permission is granted to run, copy, modify, or redistribute it. The live demo above is the way to see it working. See [LICENSE](LICENSE).

## More documentation

- `project_config.md`: architecture, environment setup, Firebase and Stripe notes, the main user flows, the testing strategy, and the change log.
- `documentation/`: notes on Firebase migrations, data migration, Google Analytics, and logging standards.
