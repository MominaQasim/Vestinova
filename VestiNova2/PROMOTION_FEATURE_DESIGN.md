# Listing Promotion Feature - Complete Design

## Overview
Instead of promoting while creating a listing, users create a normal listing first, then optionally purchase a promotion tier separately. Promoted listings appear at the top of search results with a countdown timer.

---

## Step-by-Step Flow

### 1. User Uploading a Listing
- User fills out standard listing form (title, images, price, location, etc.)
- **Sell Faster section is REMOVED** — no promotion during creation
- Listing is created and submitted for admin review
- Once approved → listing becomes visible to buyers

### 2. Selecting a Paid Promotion Option
After listing is approved, user can choose to promote it by selecting a tier:

**Promotion Tiers:**
- **Bronze**: 3 days visibility → Rs. 299
- **Silver**: 7 days visibility → Rs. 699
- **Gold**: 30 days visibility → Rs. 1,999

Display: Card with tier name, duration, cost, and benefits
- "Appears at top of search results"
- "Highlighted badge on listing"
- "X days countdown timer"

### 3. Payment Process
1. User clicks "Promote" on their listing → select tier
2. Shows: "Upgrade to Gold for Rs. 1,999 for 30 days?"
3. Payment confirmation dialog (real payment gateway in production)
4. Success screen: "Your listing is now promoted!"

### 4. Activating Promotion
- Payment confirmed → promotion record created
- **Promotion model:** `{ listing, tier, startDate, expiresAt, status: 'active', cost, paymentId }`
- Listing now marked as "promoted" in the database
- Immediately visible at top of search results

### 5. Showing Promoted Listings at the Top
**On Search/Browse Page:**
- **Section 1:** Active Promotions (sorted by tier and recency)
  - Gold promotions first
  - Then Silver
  - Then Bronze
  - Within tier: newest first
- **Section 2:** Regular (non-promoted) listings
  - Sorted by newest/relevance

**Visual Indicators:**
- Promotion tier badge (Gold/Silver/Bronze) on top-left of listing card
- Countdown timer: "Promoted for 25 days"
- Subtle background highlight or glow

### 6. Sorting Logic
```
Primary Sort: Promotion Status
  ├─ Tier 1: Gold (active & not expired)
  ├─ Tier 2: Silver (active & not expired)
  ├─ Tier 3: Bronze (active & not expired)
  └─ Tier 4: No promotion (regular listings)

Secondary Sort: Within each tier
  ├─ By startDate (newest first)
  └─ For regular: By createdAt (newest first)

Tertiary Sort: Price filters applied
```

**Example Order:**
1. Gold promotion (started 2 days ago, 28 days left)
2. Gold promotion (started 5 days ago, 25 days left)
3. Silver promotion (started 1 day ago, 6 days left)
4. Regular listing (created 3 days ago)

### 7. Promotion Expiration
- Each promotion has `expiresAt` timestamp (calculated from tier + startDate)
  - Bronze: today + 3 days
  - Silver: today + 7 days
  - Gold: today + 30 days
- Countdown shown: "Promoted for X days Y hours"
- When countdown reaches 0 → promotion expires

### 8. Auto Removal of Promotion After Expiry
- **Automatic Cleanup:**
  - Cron job runs daily (or every hour)
  - Finds all promotions where `expiresAt < now`
  - Updates promotion status to `'expired'`
  - Listing automatically moves to regular section
- **Optional:** User can manually cancel promotion early to get refund (not implemented yet)

---

## Database Schema

### Promotion Model
```javascript
{
  _id: ObjectId,
  listing: ObjectId (ref: Listing),
  seller: ObjectId (ref: User),
  tier: 'bronze' | 'silver' | 'gold',
  cost: Number,
  currency: 'PKR',
  startDate: Date (when promotion starts),
  expiresAt: Date (when promotion expires),
  status: 'active' | 'expired' | 'cancelled',
  paymentId: ObjectId (ref: Payment),
  createdAt: Date,
  updatedAt: Date
}
```

### Listing Model (Changes)
```javascript
// REMOVE current sellFaster nested schema
// ADD these fields:
activePromotion: {
  promotionId: ObjectId (ref: Promotion),
  tier: String,
  expiresAt: Date
}
```

---

## API Endpoints

### Get Promotion Tiers
```
GET /api/promotions/tiers
Response:
{
  success: true,
  tiers: [
    { tier: 'bronze', days: 3, cost: 299, benefits: [...] },
    { tier: 'silver', days: 7, cost: 699, benefits: [...] },
    { tier: 'gold', days: 30, cost: 1999, benefits: [...] }
  ]
}
```

### Purchase Promotion
```
POST /api/promotions/purchase
Body: { listingId, tier }
Response:
{
  success: true,
  paymentId, amount, tier
}
```

### Confirm Promotion Payment
```
POST /api/promotions/confirm/:paymentId
Response:
{
  success: true,
  promotion: { promotionId, tier, expiresAt }
}
```

### Get Listing with Promotion Info
```
GET /api/listings/:id
Response includes:
{
  ...listing,
  activePromotion: {
    tier: 'gold',
    expiresAt: '2026-06-18T10:00:00Z',
    daysLeft: 28
  }
}
```

### Get My Promotions
```
GET /api/promotions/my
Response:
{
  active: [...],
  expired: [...]
}
```

### Cleanup Expired Promotions
```
GET /api/admin/promotions/cleanup
```

---

## Frontend Pages/Components

### 1. SellItem Page (Modified)
- Remove all `sellFaster` fields
- Keep normal listing creation
- After success → show "Promote Your Listing?" button

### 2. Promote Listing Modal/Page
- Show 3 tier cards (Bronze/Silver/Gold)
- Click tier → confirm purchase → payment flow
- Success → countdown timer shows on listing

### 3. MyListings (Dashboard)
- Each listing shows promotion status badge if active
- "Promote" button if no active promotion
- "Cancel Promotion" link if active
- Countdown timer showing

### 4. Listings/Search Page
- Separate sections: "Promoted Listings" at top, then "All Listings"
- Promoted items show tier badge + countdown
- Filter/sort respects promotion priority

---

## Key Benefits of This Design
✅ Cleaner UX: Promotion is optional, separate from listing creation
✅ Revenue: Multiple tiers encourage upsell (Bronze → Silver → Gold)
✅ Professional: Matches OLX/Daraz paid promotion model
✅ Transparency: Users see cost before payment
✅ Fair: Promotes based on payment, not listing quality
✅ Trackable: Easy to audit and report promotion ROI
