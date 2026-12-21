# CONTEXT — LANCAR JAYA RENT CAR
**Group 7 · President University · Stage 1 / Prompt 1.4 · v0.1 · 15 Dec 2026**  
**Status:** Working draft; formal Product Owner (PO) sign-off pending. Reflects latest working decisions, including BR-10; newer decisions override older drafts.

## Project summary (3 sentences)
Lancar Jaya Rent Car is a fictional rental business owned by Pak Hendra in Jababeka, Cikarang, with 8 vehicles, about 60 regular customers, and daily operating hours 07:00–21:00 WIB. The mobile-first single-page app (`index.html`) lets customers browse/compare cars, check availability, submit rentals without an account, and look up rental history/loyalty; PIN-protected Admin tools manage operations. The frontend communicates only with a Google Apps Script Web App (`doGet`/`doPost`); Google Sheets is the database, and availability, pricing, booking, and access checks run server-side.

## Features / priorities
**MUST:** Fleet browse/filter/compare; availability search; customer rental form (period, car, driver preference, permitted add-ons, WhatsApp); server-calculated quote; Admin rental list/status updates.  
**SHOULD:** Fleet calendar; WhatsApp confirmation/reminder via `wa.me` click-to-chat (not auto-send); income/fleet reports; loyalty (5 Completed rentals = 15% voucher); late fee.  
**COULD:** Reviews/ratings, CSV export, dark mode (**CSV priority needs PO confirmation**: PRD says Could, Stage 4 runbook expects CSV).  
**WON'T:** Online payment, customer accounts, KTP/SIM uploads or number storage, GPS, native mobile app, driver accounts/dashboard, automatic vehicle reassignment or compensation for overdue conflicts.

## Business rules
- **BR-01:** One car cannot have overlapping rentals. `Pending`, `Confirmed`, `On Rent` block pickup through scheduled return; `Completed`/`Cancelled` do not. Next rental may start the calendar day after prior scheduled return.
- **BR-02:** Pickup tomorrow–30 days ahead; duration 1–14 days in 24-hour periods. Service hours 07:00–21:00 WIB; endpoint inclusivity and time granularity TBD.
- **BR-03:** Max 2 overlapping with-driver rentals; C08 is driver-only. Which statuses count toward driver capacity is TBD.
- **BR-04 / BR-06:** Vehicle subtotal = daily rate × days. 7+ days qualifies for 10%; 5 `Completed` rentals earn a 15% voucher. Apply the higher eligible discount only (no stacking), to vehicle subtotal only. Driver add-on = IDR 200,000/day.
- **BR-05:** WhatsApp number identifies customer; no customer login. KTP and SIM A are checked at pickup; ID numbers are not stored.
- **BR-07:** Late fee = 10% of daily vehicle price per whole hour; after **more than 4 hours**, charge one full daily rate. C03 (IDR 325,000/day): 2h = IDR 65,000; exactly 4h = IDR 130,000; 5h = IDR 325,000.
- **BR-08:** Reviews only for `Completed` rentals, once per rental.
- **BR-09:** `Pending → Confirmed → On Rent → Completed`; `Cancelled` may be terminal. Cancellation process/allowed source statuses TBD; do not assume them.
- **BR-10:** Customer selects preferred gender only (female/male), never a specific driver/name/photo/appearance. Admin assigns the actual driver. If no female driver is available, switch preference to male; if no male is available either, booking cannot continue until company confirms availability. Company is responsible for driver qualifications/conduct/service quality.
- **Add-ons:** Child seat IDR 50,000 and Cikarang delivery IDR 75,000 have TBD billing basis and are excluded from quotes. Extra driver hour IDR 30,000/hour is an operational reference only, separate from late fee; trigger/approver TBD, not a confirmed customer option.

## Google Sheets (exact tab and column names)
| Tab | Columns, in exact order |
|---|---|
| `Cars` | `car_id, name, type, seats, transmission, daily_price, status, driver_only` |
| `Addons` | `addon_id, name, price, billing_basis, active, notes` |
| `Rentals` | `rental_id, created_at, customer_name, whatsapp, car_id, car_name, pickup_datetime, return_datetime, rental_days, with_driver, preferred_driver_gender, final_driver_gender, assigned_driver, addon_ids, vehicle_subtotal, driver_addon, discount_type, discount_percent, discount_amount, total_price, status, documents_checked, odometer_pickup, odometer_return, actual_return_datetime, late_fee, late_fee_note, voucher_applied, notes` |
| `Customers` | `whatsapp, customer_name, completed_rentals, voucher_status, voucher_reserved_by, created_at, updated_at` |
| `Reviews` | `review_id, rental_id, whatsapp, rating, comment, created_at` |
| `Settings` | `key, value` |

## API contract
`GET` (`doGet`): `getCars` (active fleet); `getAddons`; `getAvailability` (car/driver capacity for period); `getQuote` (price breakdown); `getLoyalty` (rental history/loyalty by WhatsApp).  
`POST` (`doPost`): `createRental` (server validation + `LockService`); `createReview`; `adminLogin`; `getAdminRentals` (Admin); `updateStatus` (Admin); `getReport` (Admin). Admin-only calls require server-issued token. **Web App `/exec` URL: pending deployment; add the real URL after deployment.**

## Design / implementation
**Palette (4 colors only):** Navy `#142B4A`; Royal Blue `#2563EB`; Gold `#E8B44A`; Off-white `#F6F8FB`. **Google Fonts:** Manrope (headings), DM Sans (body/labels/buttons). Mobile-first (~375 px), verify desktop at 1280 px. One `index.html` with plain HTML/CSS/JavaScript; Apps Script is the only backend; timezone `Asia/Jakarta`. Frontend must never access Sheets directly.

**TBD—do not invent:** Voucher expiry/reuse/restoration; cancellation/no-show; driver-capacity statuses and same-driver overlap; WhatsApp accepted formats/lookup protection; mileage source/unit/formula/reporting and pickup-odometer requirement; review scale/fields; pickup/return time boundaries and granularity (current code also restricts scheduled return to 07:00–21:00; PO must confirm); late partial hours/additional days; overdue-alert channel. Use dummy data only. Never put real customer contact/ID data, Admin PIN, or secrets in prompts, frontend, or this file; change the seeded demo PIN before live deployment. Seeded driver roster lists Mas Ujang and Pak Darto as male; verify operational active status before live use.
