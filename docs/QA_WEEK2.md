# Week 2 Manual QA Script

Follow these steps to manually verify the Week 2 functionality:

## Setup
1. Start the app locally: `npm run dev`
2. Open `http://localhost:3000` and login as a **Client**.

## Step 1: Category Picker & Wizard Navigation
1. On the dashboard, click **New Tender**.
2. **Action:** Verify that all 12 categories are displayed with their icons.
3. Select **House Construction** (a category with all required/conditional fields).
4. **Action:** Verify it creates a draft and navigates to the Work Details step.
5. Provide valid input, making sure to test conditional fields.
6. Click **Save draft** and then reload the page.
7. **Action:** Verify all input values were restored.

## Step 2: Complex Categories
1. Navigate back to **My Tenders** (via sidebar) and click **New Tender** again.
2. Select **Renovation** (a category with a multiselect field).
3. Fill out the fields. Select multiple options in the multiselect field.
4. Click **Next** to go to Basics, then click **Back**.
5. **Action:** Verify the multiselect selections are preserved.
6. Create one more tender (e.g. **Painting**) and leave all optional fields blank. 
7. Proceed through to Review.
8. **Action:** Verify the Review step correctly flags missing required fields (if any), but allows saving the draft.

## Step 3: Photo Uploads
1. On one of your draft tenders, navigate to the **Photos** step.
2. Try uploading a `.pdf` file or a very large image (e.g. >10MB).
3. **Action:** Verify the uploader rejects the file with an appropriate error message (wrong type or file too large).
4. Upload 2 valid images (`.jpg` or `.png`).
5. **Action:** Verify the uploads succeed, thumbnails appear, and progress spinners vanish.
6. Refresh the page.
7. **Action:** Verify the 2 photos persist and are visible.
8. Remove 1 photo.
9. **Action:** Verify it disappears from the UI immediately.

## Step 4: Tender List & Detail View
1. Go to **My Tenders**.
2. **Action:** Verify you see your recently created drafts. The counts and status filters should accurately reflect the drafts.
3. Click **View / Continue editing** on one of the drafts.
4. From the wizard, go back to **My Tenders** and manually navigate to the tender's detail URL (`/client/tenders/<tender-id>`) instead of `/edit`.
5. **Action:** Verify the read-only view shows the correct summary, photos, and status badge.
6. On the read-only view, click **Delete draft**. Accept the confirmation.
7. **Action:** Verify you are redirected to the My Tenders list and the tender is gone.
8. **Action:** Verify in Supabase Storage (`tender-photos` bucket) that the folder for that tender is empty or removed.

## Step 5: Responsive & Network Testing
1. Emulate a mobile device in Chrome DevTools (e.g., iPhone 12).
2. **Action:** Verify the sidebar collapses to a mobile menu and the wizard layout stacks correctly.
3. Throttle the network to **Slow 3G**.
4. Attempt a photo upload.
5. **Action:** Verify the loading state and progress spinner give appropriate feedback without freezing the UI.
