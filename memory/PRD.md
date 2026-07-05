# FixMate — Product Requirements

## Vision
A premium mobile app for booking verified electricians and plumbers, on demand.

## MVP Scope (v1)
### Customer role
- Phone OTP auth (dev OTP `123456`)
- Home: categories (Electrician, Plumber), search entry, hero, offers carousel, popular services grid, nearby pros, SOS FAB
- Service listing with category chips + search
- Service detail + provider picker
- Booking flow: 14-day date slider, time-slot grid, address, description, emergency toggle (+30%), payment method (cash/UPI/wallet), confirm
- Bookings tab with status chips and pull-to-refresh
- Booking detail with status timeline (6 steps), call/WhatsApp actions, cancel
- Offers tab with copy-to-clipboard promo codes and Refer & Earn card
- Profile tab with wallet balance, loyalty points, logout
- Provider public profile page with reviews
- SOS emergency screen with quick contacts (Fire/Police/Ambulance/Support) and 1-tap request

### Provider (Service Pro) role
- Same phone OTP auth (role = provider)
- Jobs tab: online/offline toggle, live stats (jobs/rating/earnings), pending job cards with Accept/Reject
- Earnings tab with hero balance + weekly/monthly/payout breakdown
- History tab
- Account tab (verification, skills, withdrawals, reviews, support)

### Admin (API-only for MVP)
- `GET /api/admin/stats` returns customers, providers, bookings, revenue

## Tech Stack
- Frontend: Expo 54, React Native 0.81, expo-router, expo-image, expo-linear-gradient, expo-secure-store
- Backend: FastAPI, MongoDB (motor), JWT (pyjwt)
- Design: Sage Green (#4A7C59) primary, iOS-native clean, glass accents, generous spacing

## Data Model
- users (id, phone, role, name, email, wallet_balance, loyalty_points, provider fields)
- providers (seeded, id, category_id, rating, reviews_count, experience_years, distance_km, verified, photo)
- categories, services, offers (seeded)
- bookings (id, customer_id, service_id, provider_id, scheduled_at, address, description, emergency, payment_method, status, price, timeline[])
- reviews, otps

## Deferred (post-MVP)
- Real SMS (Twilio), Razorpay/Stripe payments, Google Maps live tracking, in-app chat, i18n (Hindi), AI chat support, voice search, admin web dashboard, invoice PDFs, push notifications
