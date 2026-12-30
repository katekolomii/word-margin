# Firebase setup

LangSpace uses **Firebase Auth** (session cookies) and **Cloud Firestore**.
All data access happens on the server via the Admin SDK; the uid is always
derived from the verified session cookie, never the request body.

## 1. Create the project

1. Go to <https://console.firebase.google.com> → **Add project**.
2. Once created, open **Build → Authentication → Get started** and enable the
   **Email/Password** sign-in provider.
3. Under **Authentication → Templates → Password reset**, set the action URL to
   your app’s reset page, e.g. `https://your-domain.vercel.app/reset-password`
   (or `http://localhost:3000/reset-password` while testing locally).
4. Open **Build → Firestore Database → Create database** (Production mode).

## 2. Get credentials

**Web API key** (for server-side password verification):
- Project settings (gear icon) → **General** → copy the **Web API Key**.

**Admin service account** (for the Admin SDK + session cookies):
- Project settings → **Service accounts** → **Generate new private key**.
- A JSON file downloads. You'll copy three fields from it below.

## 3. Configure env vars

### Local development (emulators — recommended while building)

No Firebase cloud project needed. A `.env.local` with emulator settings is enough:

```bash
FIREBASE_PROJECT_ID=demo-langspace
NEXT_PUBLIC_FIREBASE_API_KEY=demo-api-key
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
```

Start everything:

```bash
npm install
npm run dev:local
```

Then open **http://localhost:3000/signup** to create an account. Emulator UI:
**http://localhost:4000**

Or run in two terminals:

```bash
npm run emulators   # terminal 1
npm run dev         # terminal 2
```

### Production (cloud Firebase)

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Where it comes from |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Project settings → General → Web API Key |
| `FIREBASE_PROJECT_ID` | service-account JSON → `project_id` |
| `FIREBASE_CLIENT_EMAIL` | service-account JSON → `client_email` |
| `FIREBASE_PRIVATE_KEY` | service-account JSON → `private_key` (keep the `\n`, wrap in quotes) |
| `NEXT_PUBLIC_APP_URL` | Public app URL, e.g. `https://the-lang-space.vercel.app` (used in reset emails) |

`.env.local` is gitignored. Without these vars the app still runs but shows
demo/fallback data and auth is disabled.

## 4. Deploy security rules + indexes

Install the Firebase CLI and deploy the rules and composite indexes in
[firebase/](firebase/):

```bash
npm i -g firebase-tools
firebase login
firebase use <your-project-id>
firebase deploy --only firestore:rules,firestore:indexes
```

The composite indexes back these queries:
- `vocab_words` by `userId` + `createdAt`
- `planner_activities` by `userId` + `weekStart` + `createdAt`
- `tasks_completed` by `userId` + `completedAt`
- `study_days` by `userId` + `day`

(If you skip the CLI, Firestore will print a one-click "create index" link in
the server logs the first time each query runs.)

## 5. Run

```bash
npm install
npm run dev
```

Sign up at `/signup` — a `profiles` doc and a zeroed `learning_stats` doc are
created automatically for the new user.

## Password reset

1. On `/login`, click **Forgot password?** (or open `/forgot-password`).
2. Submit your email — Firebase sends a reset link via the Identity Toolkit API.
3. The link opens `/reset-password?mode=resetPassword&oobCode=…` where you set a
   new password, then you are redirected to `/login`.

With emulators, the reset link is printed in the Auth emulator terminal/logs
instead of being emailed.

## Delete old quizzes automatically

Quizzes in `ai_response_cache` stop being used 24 hours after they are made. A TTL
policy on `expiresAt` deletes them, usually within another 24 hours. It needs
billing turned on (the Blaze plan).

Google Cloud console → Firestore → the database → **Time-to-live** → **Create
policy**: collection group `ai_response_cache`, timestamp field `expiresAt`.

Quizzes saved before `expiresAt` became a timestamp are not deleted by the policy.
Delete the `ai_response_cache` collection once; the app makes it again.

## Data model

| Collection | Doc id | Fields |
|---|---|---|
| `profiles` | `<uid>` | `name`, `level`, `createdAt` |
| `learning_stats` | `<uid>` | `totalTasks`, `totalMinutes`, `weeklyGoalMinutes`, `currentStreak`, `updatedAt` |
| `vocab_words` | auto | `userId`, `word`, `pos`, `definition`, `status`, `level`, `language`, `phonetic`?, `example`?, `tags`, `srs`, `gotItCount`?, `gotItDay`?, `createdAt` |
| `ai_response_cache` | hash of the prompt | `value` (a quiz), `expiresAt` (timestamp, 24 hours after it was made) |
| `planner_activities` | auto | `userId`, `section`, `dayOfWeek`, `weekStart`, `createdAt` |
| `planner_targets` | `<uid>_<section>` | `userId`, `section`, `target` |
| `planner_weeks` | `<uid>_<weekStart>` | `userId`, `weekStart`, `notes`, `updatedAt` |
| `tasks_completed` | auto | `userId`, `section`, `minutes`, `completedAt` |
| `study_days` | auto | `userId`, `day`, `minutes`, `createdAt` |

`completed` state is **never stored** — it's derived from `tasks_completed`
(append-only ledger) at read time, same as before.
