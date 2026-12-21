# Database Schema — Lancar Jaya Rent Car

Database platform: Google Sheets. The backend uses the tab names and column order below. Do not rename tabs or reorder headers without updating `Code.gs` as well.

## 1. `Cars`

| Column | Meaning |
|---|---|
| `car_id` | Stable vehicle identifier, C01–C08. |
| `model` | Vehicle model. |
| `type` | Vehicle segment (City car, MPV, Premium MPV, Van). |
| `seats` | Passenger capacity. |
| `transmission` | Manual or Automatic. |
| `price_per_day` | Daily vehicle rental price in IDR. |
| `plate_no` | Plate number copied from the original team website; verify before real use. |
| `driver_only` | TRUE for C08 Hiace; it cannot be rented self-drive. |
| `status` | `Active` or `Maintenance`. Only Active vehicles appear in customer availability. |
| `color` | Display colour used by the original site illustration. |

Seed fleet:

| ID | Vehicle | Type | Seats | Transmission | Price/day |
|---|---|---|---:|---|---:|
| C01 | Toyota Agya | City car | 5 | Manual | Rp250,000 |
| C02 | Honda Brio Satya | City car | 5 | Automatic | Rp275,000 |
| C03 | Daihatsu Xenia | MPV | 7 | Manual | Rp325,000 |
| C04 | Toyota Avanza Manual | MPV | 7 | Manual | Rp350,000 |
| C05 | Toyota Avanza Automatic | MPV | 7 | Automatic | Rp375,000 |
| C06 | Mitsubishi Xpander | MPV | 7 | Automatic | Rp450,000 |
| C07 | Toyota Innova Reborn | Premium MPV | 7 | Automatic | Rp600,000 |
| C08 | Toyota Hiace Commuter | Van | 15 | Manual | Rp1,200,000 |

## 2. `Addons`

| Column | Meaning |
|---|---|
| `code` | Add-on ID. |
| `name` | Customer-facing or internal add-on name. |
| `price` | Reference price from the case study. |
| `unit` | Pricing unit; may state that the basis is pending. |
| `customer_selectable` | Whether the item is directly selectable in the booking flow. |
| `charging_basis` | Agreed basis or explicit TBD handling. |
| `is_active` | Whether the item remains available. |

Seed items: Driver Rp200,000 per rental day; child seat listed Rp50,000 with charging basis TBD; Cikarang delivery/pickup listed Rp75,000 with charging basis TBD; extra driver hour Rp30,000 per hour but not selectable by customers and separate from the late fee.

## 3. `Drivers`

| Column | Meaning |
|---|---|
| `driver_id` | Stable driver ID (D01, D02, etc.). |
| `name` | Driver name. |
| `gender` | `Female` or `Male`; used only for the customer's preferred gender rule. |
| `is_active` | TRUE if the driver may be assigned. |
| `notes` | Operational notes. |

The two initial driver entries and genders are taken from the original team website. Verify and update the actual roster in this tab. Admin assigns the actual driver; the customer never selects a named driver.

## 4. `Rentals`

| Column | Meaning |
|---|---|
| `rental_id` | Unique rental reference. |
| `created_at` | Creation timestamp in project timezone. |
| `car_id` | Selected vehicle. |
| `pickup_date`, `return_date`, `pickup_time` | Scheduled rental period. Return date is pickup date plus the selected number of 24-hour rental periods. |
| `days` | Number of rental periods (1–14). |
| `with_driver` | TRUE for with-driver rental. |
| `addons_json` | JSON array of requested A02/A03 add-ons. |
| `delivery_address` | Address when delivery is requested. |
| `customer_name`, `wa_number` | Customer identity/contact fields. |
| `car_price` | Vehicle subtotal before discount. |
| `addon_price` | Driver fee plus any Admin-confirmed manual add-on amount. |
| `manual_addon_fee` | Amount entered by Admin for add-ons whose charging basis was TBD. |
| `discount`, `total_price`, `voucher_used` | Applied discount, final payable total, and voucher-use flag. |
| `driver_pref`, `driver_pref_requested` | Effective driver preference and original customer preference. |
| `driver_id`, `driver_wait` | Actual Admin-assigned driver and whether the request is waiting for availability. |
| `status` | Pending, Confirmed, On Rent, Completed, or Cancelled. |
| `docs_checked` | Checkbox only; no KTP/SIM A document number is stored. |
| `odometer_out`, `odometer_in` | Mileage at vehicle handover and return. |
| `actual_return` | Actual return date/time. |
| `late_fee`, `late_fee_review_required` | Calculated late fee and Admin review flag for returns over 24 hours late. |
| `pricing_review_required` | TRUE while requested TBD add-on amounts await Admin confirmation. |
| `notes` | Admin/system operational notes. |

## 5. `Customers`

| Column | Meaning |
|---|---|
| `wa_number` | Normalized WhatsApp number used as customer key. |
| `name` | Customer name. |
| `total_rentals` | Count of rentals completed. |
| `stamps` | Completed-rental loyalty count toward the five-rental reward. |
| `voucher_available` | Whether a 15% loyalty voucher is available. |
| `joined_date` | First-recorded date. |

## 6. `Reviews`

| Column | Meaning |
|---|---|
| `review_id` | Unique review ID. |
| `rental_id` | Rental being reviewed. One review per rental. |
| `wa_number` | Customer number that owns the rental. |
| `car_id` | Reviewed vehicle. |
| `rating` | Integer 1–5. |
| `comment` | Optional text, max 200 characters. |
| `date` | Review date. |

Reviews are accepted only after a rental becomes Completed.

## 7. `Settings`

| Column | Meaning |
|---|---|
| `key` | Setting identifier. |
| `value` | Setting value. |

The seeded settings include opening/closing times, maximum rental days, booking window, maximum overlapping driver reservations, long-rental discount, loyalty target/discount, late-fee percentage, time-slot interval, and notes explaining late-fee handling. Admin PIN is deliberately **not** stored in this sheet; it belongs in Apps Script Script Properties.

## Data handling notes

- `setupDatabase()` seeds the initial rows only when the corresponding sheet contains headers but no data rows. It does not clear customer, rental, or review data.
- A fresh dedicated Google Sheet is recommended for the first installation.
- Script timezone and spreadsheet timezone are set to `Asia/Jakarta`.
- Do not store KTP/SIM A numbers or document images in these sheets.
- Restrict direct spreadsheet access to project operators who need it. Customers use the web app, not the spreadsheet.
