# Construct Demo Script

This script takes roughly 5–7 minutes to present. Use the pre-seeded accounts from `DEMO_LOGINS.md` to avoid long setup times. Password for all is `DemoPassword123!`.

## 1. Client Tender Creation & AI Estimation (Live)
**Login as:** `demo-client1@example.com`

1. Go to "My Tenders" and click **New Tender**.
2. Select a category (e.g. Painting) and fill out the dynamic form (e.g., 2000 sqft, Interior).
3. Upload a sample photo.
4. **Showcase AI:** Wait for the AI estimate to generate based on the inputs and photo. Explain that it provides a realistic minimum/maximum budget.
5. Click **Publish Tender**.

## 2. Contractor Bidding
**Login as:** `demo-contractor1@example.com` (Incognito window recommended)

1. Go to "Find Tenders".
2. Find the tender you just published as Client 1.
3. Click "Submit Bid". Fill in the price, timeline, and propose 2 milestones.
4. Submit the bid.

## 3. Client Awarding
**Switch back to Client 1 window**

1. Refresh the Tender page to see the new bid.
2. Review the bid and click **Select this Bid** to award the tender.
3. Explain that this locks the tender and starts the Chat/Agreement phase.

## 4. Chat & Agreement (Pre-seeded)
1. Go back to the client dashboard and click on the **"Roof Repair"** tender. This is a pre-seeded awarded tender.
2. Show the real-time chat interface. (Both parties can chat here to discuss the exact terms).
3. Switch to the **Agreement** tab. 
4. Explain that the AI pre-filled the agreement draft based on the tender description, chat, and proposed bid.
5. Point out the "Accept Agreement" functionality. Once both parties accept, it moves to Active status.

## 5. Escrow & Milestones (Pre-seeded)
**Login as:** `demo-client2@example.com` (Client 2)

1. Open the **"Electrical Rewiring"** tender.
2. Go to the **Milestones** tab.
3. Explain the milestone escrow timeline. Phase 1 is already "Released". Phase 2 is "Funded" but has a **Dispute** flag.
4. Click "Add Funds" to the Wallet to show how the simulated fiat ramp works. (Money moves into the user's platform wallet).

## 6. Verification Queue & Disputes (Admin)
**Login as:** `admin` account

1. Go to the Admin Dashboard.
2. Navigate to **Verifications**. Show the pending license credential for `Vikram Electricals`. Click Review and Approve it.
3. Navigate to **Disputes**. Show the open dispute on the Phase 2 milestone from "Electrical Rewiring". Add a resolution note ("Refunded 50% to client") and resolve it.

## 7. Completion & Reviews (Pre-seeded)
**Login as:** `demo-client1@example.com`

1. Open the **"Bathroom Tile Replacement"** tender.
2. Show that since all milestones are released, the status is "Completed".
3. Show the **Reviews** section at the top. The client rated the contractor 5 stars, and the contractor rated the client 4 stars.
4. (Optional) Go to the Contractor feed and show how these average ratings appear on contractor profiles.
