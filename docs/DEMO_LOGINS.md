# Construct Demo Logins

These accounts have been pre-seeded for demo purposes with a shared password.

**Password for all accounts:** `DemoPassword123!`

### Client Accounts
- `demo-client1@example.com` (Rajesh Client) - Has a published tender, an awarded tender, and a completed tender with reviews.
- `demo-client2@example.com` (Priya Client) - Has a published tender and an awarded tender with a disputed milestone.

### Contractor Accounts
- `demo-contractor1@example.com` (Amit Contractor) - Verified. Has an active agreement with Client 1.
- `demo-contractor2@example.com` (Sanjay Builder) - Verified. Has a completed project with reviews from Client 1.
- `demo-contractor3@example.com` (Vikram Electricals) - Verification pending (Admin queue). Has an active disputed project.

### Admin Account
- Use any account created with the role `admin` (can be created manually or via DB). If none exists, create an account, then change `role` to `admin` in the Supabase Dashboard.
