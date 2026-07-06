# FixMate — Product Requirements

## Vision
A premium mobile app for booking verified electricians and plumbers, on demand. Now backed by **Firebase** end-to-end.

## Tech Stack (Feb 2026)
- **Frontend**: Expo 54, React Native 0.81, expo-router, expo-image, expo-linear-gradient
- **Auth**: Firebase Authentication (Google, Phone OTP + reCAPTCHA, Email/Password)
- **Database**: Cloud Firestore
- **Storage**: Firebase Storage (profile photos, booking photos)
- **Design**: Sage Green (#4A7C59) primary, iOS-native clean

## Authentication (Firebase)
- **Google Sign-In**: `signInWithPopup` on web; `expo-auth-session` on native (needs `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`)
- **Phone OTP**: `signInWithPhoneNumber` + invisible/visible reCAPTCHA on web; native needs a dev build. Errors are humanized via `humanizeFirebaseAuthError`.
- **Email/Password**: `createUserWithEmailAndPassword`, `signInWithEmailAndPassword`, `sendPasswordResetEmail`.
- On first sign-in, `users/{uid}` doc is created with: name, email, phone, profile_photo, role, wallet_balance=0, loyalty_points=0, created_at.

## Firestore Collections
- `users` — customer + provider profiles keyed by Firebase UID
- `categories` — Electrician, Plumber (seeded on first boot)
- `services` — 20 services (10 each; seeded)
- `providers` — 8 verified pros (seeded, avatars + phone)
- `offers` — 3 promo codes (seeded)
- `bookings` — one doc per booking with `timeline[]` array, real-time listener on detail screen
- `reviews` — one doc per rating

Seeding is idempotent: `ensureSeed()` runs on app boot and only writes if `categories` is empty.

## Screens
### Customer
- `/auth` landing (3 methods)
- `/home` (categories, offers, popular services, nearby pros, SOS FAB)
- `/services` (all services with category chips + search)
- `/service/[id]` (detail + provider picker)
- `/booking/new` (14-day date, time slots, address, description, emergency +30%, payment method)
- `/booking/[id]` (real-time status timeline with 6 steps, cancel, call/WhatsApp)
- `/bookings` tab
- `/offers` tab (promo codes + Refer & Earn)
- `/profile` tab (wallet, loyalty, logout)
- `/provider/[id]` (public pro profile with reviews)
- `/sos` (emergency contacts + 1-tap emergency)

### Service Pro (role=provider)
- `/jobs` (online toggle, stats, Accept/Reject cards from Firestore real-time)
- `/earnings`
- `/history`
- `/account`

## Firebase Console Setup Required
See `/app/memory/test_credentials.md`. Key items: enable Google/Phone/Email providers, allow India SMS region, whitelist preview domain, create Firestore + Storage with rules from `/app/firestore.rules` + `/app/storage.rules`.

## Deferred (post-MVP)
- Razorpay/Stripe payments, Google Maps live tracking, in-app chat, i18n (Hindi), AI chat support, voice search, admin web dashboard, invoice PDFs, push notifications (FCM), Cloud Functions for status broadcasts.
