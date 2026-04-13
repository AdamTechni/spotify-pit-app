# Spotify PIT App

Web application for collecting monthly Spotify earnings data and preparing yearly tax outputs (annual report PDF and PIT-37 draft PDF).

## What it does

- Firebase auth (email/password and Google)
- Year-based data management (`users/{uid}/taxYears/{year}`)
- Monthly records with optional net value (`partial` vs `complete`)
- Automatic commission and PLN conversions (NBP last business day)
- CSV import with header mapping, row validation, and preview
- Annual summary PDF and PIT-37 draft PDF generation for supported years
- User data isolation via Firestore security rules

## Requirements

- Node.js 20+
- npm 10+
- Firebase project with Auth and Firestore enabled

## Environment

Copy `.env.example` to `.env.local` in project root, then fill in values.

`.env.local` is for local use only and must not be committed.

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_FIREBASE_MEASUREMENT_ID=your-measurement-id
```

## Install and run

```bash
npm install
npm run dev
```

## Available scripts

- `npm run dev` - start local dev server
- `npm run lint` - run ESLint
- `npm run test` - run unit tests
- `npm run build` - create production bundle
- `npm run preview` - preview production build locally

## Supported PIT years

Current PIT-37 mappings/templates:

- 2024
- 2025
- 2026

If a year is not supported, PIT draft export is disabled and a clear message is shown in UI.

## Deploy (Firebase Hosting + Firestore rules/indexes)

1. Install Firebase CLI (once):

   ```bash
   npm install -g firebase-tools
   ```

2. Build app:

   ```bash
   npm run build
   ```

3. Login and select Firebase project:

   ```bash
   firebase login
   firebase use <project-id>
   ```

4. Deploy hosting + Firestore config:

   ```bash
   firebase deploy --only hosting,firestore:rules,firestore:indexes
   ```

## Notes

- PIT-37 output is a draft helper. Verify all values before submission.
- NBP outage fallback keeps records saveable but blocks PIT draft until required rates are resolved.
