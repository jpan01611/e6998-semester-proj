This application shows statistics for humor studies:

Staging: https://stats.slightlyhumorous.org
Production: https://stats.humorstudy.org

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Run the development server to refresh the browser when you save a source edit:

```bash
npm run dev
```

If you run the app from WSL and edit a checkout under `/mnt/c` in a Windows IDE,
use polling so edits on the mounted drive are detected:

```bash
nvm use 24
npm run dev:wsl
```

Open [http://localhost:3007](http://localhost:3007) and leave the dev server
running while you edit. Use `npm run build` and `npm run start` when testing the
production build.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on AWS

This app is deployed with AWS Amplify Hosting through a console-managed GitHub
App connection. Amplify uses the committed `amplify.yml` build spec.

Applications:

- Staging: `the-lol-report-staging`, connected to the `staging` branch and
  served from `https://stats.slightlyhumorous.org`
- Production: `the-lol-report-production`, connected to the `main` branch and
  served from `https://stats.humorstudy.org`

One-time setup:

1. Install the Amplify GitHub App for `us-east-1` and grant it access to
   `The-Humor-Project/the-lol-report`:
   `https://github.com/apps/aws-amplify-us-east-1/installations/new`
2. In the AWS Amplify console, choose **New app** -> **Host web app**.
3. Choose **GitHub** and select `The-Humor-Project/the-lol-report`.
4. Create the staging app with app name `the-lol-report-staging` and branch
   `staging`.
5. Create the production app with app name `the-lol-report-production` and
   branch `main`.
6. Confirm Amplify uses the committed root `amplify.yml` build spec.
7. Add the custom domains in the Amplify console:
   - `stats.slightlyhumorous.org` -> staging branch
   - `stats.humorstudy.org` -> production branch

Required Amplify environment variables:

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID`

## Semester reports

The Dashboard previews the latest Fall 2026 study with recorded participation.
Study Detail shows vote, caption, and participant data for one study. Study
Participants combines users across the semester, and Past Semesters lists older
studies. A shared top bar keeps report search, theme, and account controls available
across tabs.

Fall 2026 runs September 1 through December 31 in New York time. An active study
appears once it has a recorded navigation event or vote, even if nobody finished.
Expand a participant to compare their like rate and median times with the averages
for each eligible study. Missed studies show **No recorded participation**
alongside the study averages.

Turn on **Find Likely Cheaters** to review study-level signals. The summary
counts matching participants in red **Across Studies** at 30% or above and lemon
yellow **Occasional** below 30%. The table starts with Across Studies and
expanded rows show the flagged count, percentage of studies joined, longest
consecutive streak, and flagged studies. Partial participation counts as
joining. Undergraduate status shows Current, Former, Never, or Unknown.

## Database setup

Apply the SQL files in [supabase/migrations](supabase/migrations) in filename
order. The active reports use the list supplied by the
[participation catalog migration](supabase/migrations/20261208000000_participating_study_catalog.sql).
The separate study questionnaire supplies undergraduate status when that field
is collected and written to Supabase.

## Performance test

With the app running locally and an authenticated browser cookie copied from
the application, run the comparison performance test in PowerShell:

```powershell
$env:TEST_AUTH_COOKIE = "sb-...=..."
npm run test:comparison-performance
```

The test requests `/reports/study-comparison` and checks that the authenticated
page returns HTTP 200 and shows interpretation above the metrics. The full
response budget is 1 second for explicit pairs and 5 seconds for the default
landing request. Set `TEST_BASE_URL` to override the server and
`TEST_STUDY_A` and `TEST_STUDY_B` to pick the starting pair. Set both
`TEST_NEXT_STUDY_A` and `TEST_NEXT_STUDY_B` to time a different pair in the same run.
Set `TEST_REPORT_STUDY_ID` to a large active study ID to check report loads against
the five-second initial-load budget. Set
`TEST_NEXT_REPORT_STUDY_ID` to a different large study to check the three-second
study-switch response budget. Optional `TEST_SELECTED_PROFILE_ID` and
`TEST_PROFILE_SEARCH_QUERY` check the one-second response budget for selecting
or searching for a user. Use a production build for representative timings.
The HTTP tests measure the full server response. Time the equivalent UI actions
in a browser to include rendering and interaction latency.

The local filter benchmark uses no credentials:

```sh
node --test tests/study-user-filters.test.mjs
```

Optional:

- `NEXT_PUBLIC_API_BASE_URL`

Amplify must rebuild after environment values change. The root `amplify.yml`
writes all `NEXT_PUBLIC_*` Amplify environment variables into `.env.production`
before `next build` so they are available to the Next.js SSR runtime. The build
fails early if the required site/auth variables are missing from the selected
Amplify app or branch. The OAuth callback route uses `NEXT_PUBLIC_SITE_URL` for
its final post-login redirect so Amplify internal host headers cannot send users
to `localhost`.

Add these redirect URLs in Google OAuth and Supabase auth settings:

- `https://stats.slightlyhumorous.org/auth/callback`
- `https://stats.humorstudy.org/auth/callback`

In Supabase Auth URL Configuration, set the Site URL to the canonical production
origin, `https://stats.humorstudy.org`. Keep the local callback URL for
whichever dev port is used locally. This app does not use a Supabase
service-role key; all Supabase requests should use the logged-in user's JWT.
