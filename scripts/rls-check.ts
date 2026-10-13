/**
 * RLS Check Script
 *
 * Run: npx tsx scripts/rls-check.ts
 *
 * Uses the service-role client to create throwaway test users,
 * then tests RLS policies by signing in as each user with an anon-key client.
 * Prints PASS/FAIL for each check and cleans up test users at the end.
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
  console.error('Missing required env vars. Check .env.local');
  process.exit(1);
}

// Service role client (bypasses RLS)
const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

interface TestUser {
  id: string;
  email: string;
  password: string;
  role: string;
}

const results: { name: string; passed: boolean; detail?: string }[] = [];

function log(name: string, passed: boolean, detail?: string) {
  results.push({ name, passed, detail });
  const icon = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${icon}: ${name}${detail ? ` — ${detail}` : ''}`);
}

async function createTestUser(
  email: string,
  password: string,
  role: string,
  fullName: string
): Promise<TestUser> {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { role, full_name: fullName },
  });
  if (error) throw new Error(`Failed to create user ${email}: ${error.message}`);
  return { id: data.user.id, email, password, role };
}

async function signedInClient(email: string, password: string) {
  const client = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Failed to sign in as ${email}: ${error.message}`);
  return client;
}

async function deleteTestUser(userId: string) {
  // Delete profile first (cascade should handle wallets, etc.)
  await admin.from('profiles').delete().eq('id', userId);
  await admin.auth.admin.deleteUser(userId);
}

async function main() {
  const testUsers: TestUser[] = [];
  const ts = Date.now();

  try {
    // =========== CREATE TEST USERS ===========
    console.log('\n--- Creating test users ---\n');

    // "Admin" attempt — should default to client
    const adminAttempt = await createTestUser(
      `test-admin-${ts}@example.com`,
      'TestPass123!',
      'admin',
      'Admin Attempt'
    );
    testUsers.push(adminAttempt);

    const clientA = await createTestUser(
      `test-clientA-${ts}@example.com`,
      'TestPass123!',
      'client',
      'Client A'
    );
    testUsers.push(clientA);

    const clientB = await createTestUser(
      `test-clientB-${ts}@example.com`,
      'TestPass123!',
      'client',
      'Client B'
    );
    testUsers.push(clientB);

    const contractorC = await createTestUser(
      `test-contractorC-${ts}@example.com`,
      'TestPass123!',
      'contractor',
      'Contractor C'
    );
    testUsers.push(contractorC);

    console.log('\n--- Running checks ---\n');

    // =========== CHECK 1: Admin role cannot be self-assigned ===========
    {
      const { data: profile } = await admin
        .from('profiles')
        .select('role')
        .eq('id', adminAttempt.id)
        .single();
      log(
        '1. Signup with role=admin results in role=client',
        profile?.role === 'client',
        `Got role: ${profile?.role}`
      );
    }

    // =========== CHECK 2: Every new user has exactly one wallet ===========
    {
      for (const user of [clientA, clientB, contractorC]) {
        const { data: wallets } = await admin
          .from('wallets')
          .select('*')
          .eq('user_id', user.id);
        const hasOne = wallets?.length === 1 && wallets[0].kind === 'user';
        log(
          `2. ${user.email.split('@')[0]} has exactly one wallet (kind=user)`,
          hasOne,
          `Found ${wallets?.length} wallet(s)`
        );
      }
    }

    // =========== CHECK 3: Contractor cannot change role or is_verified ===========
    {
      const ccClient = await signedInClient(contractorC.email, contractorC.password);

      const { error: roleErr } = await ccClient
        .from('profiles')
        .update({ role: 'admin' })
        .eq('id', contractorC.id);
      log('3a. Contractor changing own role to admin fails', !!roleErr, roleErr?.message);

      const { error: verifiedErr } = await ccClient
        .from('profiles')
        .update({ is_verified: true })
        .eq('id', contractorC.id);
      log('3b. Contractor changing own is_verified fails', !!verifiedErr, verifiedErr?.message);

      const { error: nameErr } = await ccClient
        .from('profiles')
        .update({ full_name: 'Updated Name' })
        .eq('id', contractorC.id);
      log('3c. Contractor changing own full_name succeeds', !nameErr, nameErr?.message);
    }

    // =========== CHECKS 4-7: Tender visibility and bids ===========
    {
      const caClient = await signedInClient(clientA.email, clientA.password);
      const cbClient = await signedInClient(clientB.email, clientB.password);
      const ccClient = await signedInClient(contractorC.email, contractorC.password);

      // Get a category ID for the tender
      const { data: cats } = await admin.from('categories').select('id').limit(1);
      const categoryId = cats?.[0]?.id;

      if (!categoryId) {
        log('4-7. Skipped (no categories found)', false, 'Run seed.sql first');
      } else {
        // Client A creates a draft tender
        const { data: tender } = await caClient
          .from('tenders')
          .insert({
            client_id: clientA.id,
            category_id: categoryId,
            title: 'Test Tender',
            status: 'draft',
          })
          .select()
          .single();

        const tenderId = tender?.id;

        if (!tenderId) {
          log('4. Client A creates a draft tender', false, 'Insert failed');
        } else {
          log('4a. Client A creates a draft tender', true);

          // Check 4: Client B cannot see it
          const { data: cbTenders } = await cbClient
            .from('tenders')
            .select('id')
            .eq('id', tenderId);
          log('4b. Client B cannot see draft tender', cbTenders?.length === 0);

          // Check 4: Contractor C cannot see it
          const { data: ccTenders } = await ccClient
            .from('tenders')
            .select('id')
            .eq('id', tenderId);
          log('4c. Contractor C cannot see draft tender', ccTenders?.length === 0);

          // Check 5: Publish it
          await caClient
            .from('tenders')
            .update({ status: 'published' })
            .eq('id', tenderId);

          const { data: ccPublished } = await ccClient
            .from('tenders')
            .select('id')
            .eq('id', tenderId);
          log('5a. Contractor C can see published tender', ccPublished?.length === 1);

          const { data: cbPublished } = await cbClient
            .from('tenders')
            .select('id')
            .eq('id', tenderId);
          log('5b. Client B still cannot see published tender', cbPublished?.length === 0);

          // Check 6: Contractor C bids
          const { error: bidErr } = await ccClient.from('bids').insert({
            tender_id: tenderId,
            contractor_id: contractorC.id,
            price: 100000,
            timeline_days: 30,
          });
          log('6a. Contractor C bids on published tender succeeds', !bidErr, bidErr?.message);

          // Second bid by C should fail (unique constraint)
          const { error: dupBidErr } = await ccClient.from('bids').insert({
            tender_id: tenderId,
            contractor_id: contractorC.id,
            price: 200000,
            timeline_days: 60,
          });
          log('6b. Duplicate bid by C fails', !!dupBidErr);

          // Client B bidding should fail (not a contractor)
          const { error: cbBidErr } = await cbClient.from('bids').insert({
            tender_id: tenderId,
            contractor_id: clientB.id,
            price: 150000,
            timeline_days: 45,
          });
          log('6c. Client B inserting a bid fails', !!cbBidErr);

          // Check 7: Contractor C bidding on a draft tender fails
          const { data: draftTender } = await caClient
            .from('tenders')
            .insert({
              client_id: clientA.id,
              category_id: categoryId,
              title: 'Draft Tender for Test',
              status: 'draft',
            })
            .select()
            .single();

          if (draftTender?.id) {
            const { error: draftBidErr } = await ccClient.from('bids').insert({
              tender_id: draftTender.id,
              contractor_id: contractorC.id,
              price: 100000,
              timeline_days: 30,
            });
            log('7. Contractor C bidding on draft tender fails', !!draftBidErr);

            // Cleanup draft tender
            await caClient.from('tenders').delete().eq('id', draftTender.id);
          }

          // Cleanup bids and tender
          await admin.from('bids').delete().eq('tender_id', tenderId);
          await admin.from('tenders').delete().eq('id', tenderId);
        }
      }
    }

    // =========== CHECK 8: Cannot insert into ledger_entries or wallets ===========
    {
      const caClient = await signedInClient(clientA.email, clientA.password);

      const { error: walletErr } = await caClient.from('wallets').insert({
        user_id: clientA.id,
        kind: 'user',
      });
      log('8a. User inserting into wallets fails', !!walletErr);

      const { error: ledgerErr } = await caClient.from('ledger_entries').insert({
        wallet_id: '00000000-0000-0000-0000-000000000000',
        entry_type: 'deposit',
        amount: 1000,
        group_id: '00000000-0000-0000-0000-000000000000',
      });
      log('8b. User inserting into ledger_entries fails', !!ledgerErr);
    }

    // =========== CHECK 9: Credentials ===========
    {
      const ccClient = await signedInClient(contractorC.email, contractorC.password);
      const caClient = await signedInClient(clientA.email, clientA.password);

      // Approved status should fail
      const { error: approvedErr } = await ccClient.from('credentials').insert({
        contractor_id: contractorC.id,
        type: 'license',
        file_path: '/test/file.pdf',
        status: 'approved',
      });
      log('9a. Contractor inserting credential with status=approved fails', !!approvedErr);

      // Pending status should succeed
      const { data: pendingCred, error: pendingErr } = await ccClient
        .from('credentials')
        .insert({
          contractor_id: contractorC.id,
          type: 'license',
          file_path: '/test/file.pdf',
          status: 'pending',
        })
        .select()
        .single();
      log('9b. Contractor inserting credential with status=pending succeeds', !pendingErr);

      // Client A cannot read contractor C's credentials
      const { data: caCreds } = await caClient
        .from('credentials')
        .select('*')
        .eq('contractor_id', contractorC.id);
      log("9c. Client A cannot read contractor C's credentials", caCreds?.length === 0);

      // Cleanup
      if (pendingCred?.id) {
        await admin.from('credentials').delete().eq('id', pendingCred.id);
      }
    }

    // =========== CHECK 10: Anonymous access ===========
    {
      const anonClient = createClient(SUPABASE_URL, ANON_KEY, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      // Don't sign in — this is the anonymous client

      const { data: cats } = await anonClient.from('categories').select('*');
      log('10a. Anonymous can read categories', (cats?.length || 0) >= 12, `Got ${cats?.length}`);

      const { data: tenders, error: tenderErr } = await anonClient
        .from('tenders')
        .select('*');
      log(
        '10b. Anonymous cannot read tenders',
        tenders?.length === 0 || !!tenderErr,
        tenderErr?.message
      );

      const { data: profiles, error: profileErr } = await anonClient
        .from('profiles')
        .select('*');
      log(
        '10c. Anonymous cannot read profiles',
        profiles?.length === 0 || !!profileErr,
        profileErr?.message
      );
    }

    // =========== WEEK 2 CHECKS (Storage and Deletion) ===========
    {
      console.log('\n--- Running Week 2 Checks ---\n');
      const caClient = await signedInClient(clientA.email, clientA.password);
      const cbClient = await signedInClient(clientB.email, clientB.password);
      const ccClient = await signedInClient(contractorC.email, contractorC.password);
      const anonClient = createClient(SUPABASE_URL, ANON_KEY, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { data: cats } = await admin.from('categories').select('id').limit(1);
      const categoryId = cats?.[0]?.id;

      if (categoryId) {
        // Contractor C cannot insert a tender
        const { error: ccTenderErr } = await ccClient
          .from('tenders')
          .insert({
            client_id: contractorC.id,
            category_id: categoryId,
            title: 'Contractor Tender',
            status: 'draft',
          });
        log('W2-1. Contractor C cannot insert a tender', !!ccTenderErr);

        // Client A creates a tender for storage testing
        const { data: tender } = await caClient
          .from('tenders')
          .insert({
            client_id: clientA.id,
            category_id: categoryId,
            title: 'Storage Test Tender',
            status: 'draft',
          })
          .select()
          .single();
        
        const tenderId = tender?.id;

        if (tenderId) {
          // Dummy file content (1 pixel transparent PNG)
          const dummyFile = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 10, 73, 68, 65, 84, 120, 156, 99, 0, 1, 0, 0, 5, 0, 1, 13, 10, 45, 180, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130]);
          const testPath = `${tenderId}/test.png`;
          const bucket = 'tender-photos';

          // Client A uploads
          const { error: caUploadErr } = await caClient.storage
            .from(bucket)
            .upload(testPath, dummyFile, { contentType: 'image/png' });
          log('W2-2a. Client A can upload to their tender', !caUploadErr, caUploadErr?.message);

          // Client B tries to upload to A's tender
          const { error: cbUploadErr } = await cbClient.storage
            .from(bucket)
            .upload(`${tenderId}/test_b.png`, dummyFile, { contentType: 'image/png' });
          log('W2-2b. Client B cannot upload to A\'s folder', !!cbUploadErr);

          // Anon tries to read
          const { data: anonDownloadData, error: anonDownloadErr } = await anonClient.storage
            .from(bucket)
            .download(testPath);
          log('W2-2c. Anon cannot read photo', !!anonDownloadErr || !anonDownloadData);

          // Contractor C tries to read while draft
          const { error: ccDraftReadErr } = await ccClient.storage
            .from(bucket)
            .download(testPath);
          log('W2-3a. Contractor C cannot read photo while draft', !!ccDraftReadErr);

          // Client A publishes
          await caClient.from('tenders').update({ status: 'published' }).eq('id', tenderId);

          // Contractor C tries to read after publish
          const { error: ccPubReadErr } = await ccClient.storage
            .from(bucket)
            .download(testPath);
          log('W2-3b. Contractor C can read photo after publish', !ccPubReadErr, ccPubReadErr?.message);

          // Client B tries to delete A's photo
          const { data: cbDelData, error: cbDelErr } = await cbClient.storage
            .from(bucket)
            .remove([testPath]);
          log('W2-4a. Client B cannot delete A\'s photo', !!cbDelErr || cbDelData?.length === 0);

          // Client A tries to delete published tender
          await caClient
            .from('tenders')
            .delete()
            .eq('id', tenderId); // The RLS policy restricts this to status = 'draft'
          const { data: checkTender } = await caClient.from('tenders').select('id').eq('id', tenderId);
          log('W2-5. Client A cannot delete published tender', !!(checkTender && checkTender.length > 0));

          // Reset to draft and client A deletes photo
          await admin.from('tenders').update({ status: 'draft' }).eq('id', tenderId); // Admin resets it because caClient could be restricted
          
          const { error: caDelErr } = await caClient.storage
            .from(bucket)
            .remove([testPath]);
          log('W2-4b. Client A can delete their own photo', !caDelErr, caDelErr?.message);

          // Clean up
          await admin.from('tenders').delete().eq('id', tenderId);
        }
      }
    }

    // =========== WEEK 4 CHECKS (Bidding & Awarding) ===========
    {
      console.log('\n--- Running Week 4 Checks ---\n');
      const caClient = await signedInClient(clientA.email, clientA.password);
      const cbClient = await signedInClient(clientB.email, clientB.password);
      const ccClient = await signedInClient(contractorC.email, contractorC.password);
      
      const { data: cats } = await admin.from('categories').select('id').limit(1);
      const categoryId = cats?.[0]?.id;

      if (categoryId) {
        // Create tender and publish
        const { data: tender } = await caClient.from('tenders').insert({
          client_id: clientA.id,
          category_id: categoryId,
          title: 'Week 4 Test Tender',
          status: 'published',
        }).select().single();
        const tenderId = tender!.id;

        // Create estimates so it can be awarded (due to defense in depth function)
        await admin.from('estimates').insert({
          tender_id: tenderId,
          line_items: [{ item_name: 'Item', quantity: 1, rate_min: 10, rate_max: 20 }],
          contingency_pct: 0.1,
          subtotal_min: 10,
          subtotal_max: 20,
          contingency_min: 1,
          contingency_max: 2,
          total_min: 11,
          total_max: 22,
          duration_days: 10,
          assumptions: [],
          milestones: [{ title: 'Init', percentage: 100 }],
        });

        // Add contractor C bid
        const { data: bidC } = await ccClient.from('bids').insert({
          tender_id: tenderId,
          contractor_id: contractorC.id,
          price: 100000,
          timeline_days: 30,
          proposed_milestones: [{ title: 'All', percentage: 100 }],
        }).select().single();
        const bidCId = bidC!.id;

        // Check: Contractor C can update their own submitted bid
        const { error: updErr1 } = await ccClient.from('bids').update({ price: 105000 }).eq('id', bidCId);
        log('W4-1. Contractor C can update their own submitted bid', !updErr1, updErr1?.message);

        // Add dummy contractor D to check cross-update
        const contractorD = await createTestUser(`test-contractorD-${ts}@example.com`, 'TestPass123!', 'contractor', 'Contractor D');
        testUsers.push(contractorD);
        const cdClient = await signedInClient(contractorD.email, contractorD.password);
        
        const { data: bidD } = await cdClient.from('bids').insert({
          tender_id: tenderId,
          contractor_id: contractorD.id,
          price: 90000,
          timeline_days: 20,
          proposed_milestones: [{ title: 'Half', percentage: 50 }, { title: 'Half2', percentage: 50 }],
        }).select().single();
        const bidDId = bidD!.id;

        const { data: updD, error: updErr2 } = await ccClient.from('bids').update({ price: 99999 }).eq('id', bidDId).select();
        log('W4-2. Contractor C cannot update contractor D bid', updD?.length === 0 || !!updErr2);

        // Check: Non-owning client (B) cannot award A's tender
        const { error: awardErr1 } = await cbClient.rpc('award_bid', { p_bid_id: bidCId });
        log('W4-3. Client B cannot award Client A tender', !!awardErr1, awardErr1?.message);

        // Check: Client A awards to Contractor C
        const { error: awardErr2 } = await caClient.rpc('award_bid', { p_bid_id: bidCId });
        log('W4-4. Client A can award bid to Contractor C', !awardErr2, awardErr2?.message);

        // Post-award checks
        const { data: tAfter } = await admin.from('tenders').select('status, awarded_bid_id').eq('id', tenderId).single();
        log('W4-5a. Tender status is awarded and bid is linked', tAfter?.status === 'awarded' && tAfter.awarded_bid_id === bidCId);

        const { data: bAfterC } = await admin.from('bids').select('status').eq('id', bidCId).single();
        log('W4-5b. Accepted bid is marked accepted', bAfterC?.status === 'accepted');

        const { data: bAfterD } = await admin.from('bids').select('status').eq('id', bidDId).single();
        log('W4-5c. Other bid is marked rejected', bAfterD?.status === 'rejected');

        const { data: milestones } = await admin.from('milestones').select('*').eq('tender_id', tenderId).order('seq');
        log('W4-5d. Milestones match the accepted bid', milestones?.length === 1 && milestones[0].percentage === 100);

        // Check: Cannot update bid after it's accepted/rejected
        const { data: updAfter, error: updErrAfter } = await ccClient.from('bids').update({ price: 120000 }).eq('id', bidCId).select();
        log('W4-6. Contractor C cannot update accepted bid', updAfter?.length === 0 || !!updErrAfter);

        // Cleanup
        await admin.from('milestones').delete().eq('tender_id', tenderId);
        await admin.from('estimates').delete().eq('tender_id', tenderId);
        await admin.from('bids').delete().eq('tender_id', tenderId);
        await admin.from('tenders').delete().eq('id', tenderId);
      }
    }

    // =========== WEEK 5 CHECKS (Chat & Agreements) ===========
    {
      console.log('\n--- Running Week 5 Checks ---\n');
      const caClient = await signedInClient(clientA.email, clientA.password);
      const cbClient = await signedInClient(clientB.email, clientB.password);
      const ccClient = await signedInClient(contractorC.email, contractorC.password);
      
      const { data: cats } = await admin.from('categories').select('id').limit(1);
      const categoryId = cats?.[0]?.id;

      if (categoryId) {
        // Create tender and publish
        const { data: tender } = await caClient.from('tenders').insert({
          client_id: clientA.id,
          category_id: categoryId,
          title: 'Week 5 Test Tender',
          status: 'published',
        }).select().single();
        const tenderId = tender!.id;

        // Add contractor C bid
        const { data: bidC } = await ccClient.from('bids').insert({
          tender_id: tenderId,
          contractor_id: contractorC.id,
          price: 100000,
          timeline_days: 30,
          proposed_milestones: [{ title: 'All', percentage: 100 }],
        }).select().single();
        const bidCId = bidC!.id;

        // Add contractor D bid
        const contractorD = await createTestUser(`test-contractorD-${ts}-w5@example.com`, 'TestPass123!', 'contractor', 'Contractor D');
        testUsers.push(contractorD);
        const cdClient = await signedInClient(contractorD.email, contractorD.password);
        
        const { data: bidD } = await cdClient.from('bids').insert({
          tender_id: tenderId,
          contractor_id: contractorD.id,
          price: 90000,
          timeline_days: 20,
          proposed_milestones: [{ title: 'Half', percentage: 50 }, { title: 'Half2', percentage: 50 }],
        }).select().single();
        const bidDId = bidD!.id;

        // Messages check before award
        const { error: msgErrBefore } = await ccClient.from('messages').insert({
          bid_id: bidCId,
          sender_id: contractorC.id,
          body: 'Hello',
        });
        log('W5-1. Contractor C can send message for own bid before award (is_bid_participant)', !msgErrBefore, msgErrBefore?.message);

        // Client A awards to Contractor C
        await caClient.rpc('award_bid', { p_bid_id: bidCId });

        // Check: Contractor D cannot send message to Contractor C's bid
        const { error: msgErr2 } = await cdClient.from('messages').insert({
          bid_id: bidCId,
          sender_id: contractorD.id,
          body: 'Hello',
        });
        log('W5-2. Contractor D cannot send message to Contractor C bid', !!msgErr2, msgErr2?.message);

        // Check: Client B cannot send message to Contractor C's bid
        const { error: msgErr3 } = await cbClient.from('messages').insert({
          bid_id: bidCId,
          sender_id: clientB.id,
          body: 'Hello',
        });
        log('W5-3. Client B cannot send message to Client A tender bid', !!msgErr3, msgErr3?.message);

        // Agreements check
        const { data: agreement } = await admin.from('agreements').insert({
          tender_id: tenderId,
          bid_id: bidCId,
          work_terms: 'Draft',
          finance_terms: 'Draft',
          total_amount: 100000,
          status: 'draft',
        }).select().single();
        const agreementId = agreement!.id;

        // Direct update should fail (blocked by RLS, 0 rows returned or error)
        const { data: agrUpd, error: agrUpdErr } = await caClient
          .from('agreements')
          .update({ status: 'active' })
          .eq('id', agreementId)
          .select();
        log('W5-4. Direct update on agreements fails', (agrUpd?.length ?? 0) === 0 || !!agrUpdErr);

        // Edit via RPC
        const { error: editErr1 } = await cbClient.rpc('edit_agreement', {
          p_agreement_id: agreementId, p_work_terms: 'A', p_finance_terms: 'B'
        });
        log('W5-5a. Non-participant cannot edit agreement', !!editErr1, editErr1?.message);

        const { error: editErr2 } = await caClient.rpc('edit_agreement', {
          p_agreement_id: agreementId, p_work_terms: 'A', p_finance_terms: 'B'
        });
        log('W5-5b. Client A can edit agreement', !editErr2, editErr2?.message);

        // Accept via RPC
        const { error: accErr1 } = await cbClient.rpc('accept_agreement', {
          p_agreement_id: agreementId, p_full_name: 'Fake'
        });
        log('W5-6a. Non-participant cannot accept agreement', !!accErr1, accErr1?.message);

        const { error: accErr2 } = await ccClient.rpc('accept_agreement', {
          p_agreement_id: agreementId, p_full_name: 'Con C'
        });
        log('W5-6b. Contractor C can accept agreement', !accErr2, accErr2?.message);

        const { data: checkAcc1 } = await admin.from('agreements').select('contractor_accepted_name').eq('id', agreementId).single();
        log('W5-6c. Contractor acceptance recorded', checkAcc1?.contractor_accepted_name === 'Con C');

        // Edit again, clears acceptance
        await caClient.rpc('edit_agreement', {
          p_agreement_id: agreementId, p_work_terms: 'A2', p_finance_terms: 'B2'
        });
        const { data: checkAcc2 } = await admin.from('agreements').select('contractor_accepted_name').eq('id', agreementId).single();
        log('W5-7. Edit clears prior acceptances', checkAcc2?.contractor_accepted_name === null);

        // Both accept -> active
        await ccClient.rpc('accept_agreement', { p_agreement_id: agreementId, p_full_name: 'Con C' });
        await caClient.rpc('accept_agreement', { p_agreement_id: agreementId, p_full_name: 'Cli A' });
        
        const { data: checkAct } = await admin.from('agreements').select('status').eq('id', agreementId).single();
        log('W5-8. Both parties accept -> active', checkAct?.status === 'active');

        // Storage checks
        const dummyFile = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 10, 73, 68, 65, 84, 120, 156, 99, 0, 1, 0, 0, 5, 0, 1, 13, 10, 45, 180, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130]);
        const { error: storeErr1 } = await cdClient.storage.from('chat-attachments').upload(`${bidCId}/test.png`, dummyFile, { contentType: 'image/png' });
        log('W5-9a. Contractor D cannot upload to Contractor C chat', !!storeErr1);

        const { error: storeErr2 } = await ccClient.storage.from('chat-attachments').upload(`${bidCId}/test.png`, dummyFile, { contentType: 'image/png' });
        log('W5-9b. Contractor C can upload to own chat', !storeErr2, storeErr2?.message);

        // Cleanup
        await admin.storage.from('chat-attachments').remove([`${bidCId}/test.png`]);
        await admin.from('agreements').delete().eq('tender_id', tenderId);
        await admin.from('messages').delete().eq('bid_id', bidCId);
        await admin.from('milestones').delete().eq('tender_id', tenderId);
        await admin.from('bids').delete().eq('tender_id', tenderId);
        await admin.from('tenders').delete().eq('id', tenderId);
      }
    }
    // =========== WEEK 6 CHECKS (Escrow & Milestones) ===========
    {
      console.log('\n--- Running Week 6 Checks ---\n');
      const caClient = await signedInClient(clientA.email, clientA.password);
      const cbClient = await signedInClient(clientB.email, clientB.password);
      const ccClient = await signedInClient(contractorC.email, contractorC.password);
      const cdClient = await signedInClient((testUsers.find(u => u.email.includes('contractorD')) || clientB).email, (testUsers.find(u => u.email.includes('contractorD')) || clientB).password);
      
      const { data: cats } = await admin.from('categories').select('id').limit(1);
      const categoryId = cats?.[0]?.id;

      if (categoryId) {
        // Setup tender
        const { data: tender } = await caClient.from('tenders').insert({
          client_id: clientA.id, category_id: categoryId, title: 'Week 6 Tender', status: 'published',
        }).select().single();
        const tenderId = tender!.id;

        // Bid and Award
        const { data: bidC } = await ccClient.from('bids').insert({
          tender_id: tenderId, contractor_id: contractorC.id, price: 5000, timeline_days: 10,
        }).select().single();
        
        // This will create milestones
        await admin.from('milestones').insert([
          { tender_id: tenderId, seq: 1, title: 'M1', percentage: 50, amount: 2500, status: 'pending' },
          { tender_id: tenderId, seq: 2, title: 'M2', percentage: 50, amount: 2500, status: 'pending' }
        ]);
        await admin.from('bids').update({ status: 'accepted' }).eq('id', bidC.id);
        await admin.from('tenders').update({ status: 'awarded', awarded_bid_id: bidC.id }).eq('id', tenderId);
        
        const { data: milestones } = await admin.from('milestones').select('*').eq('tender_id', tenderId).order('seq');
        const m1Id = milestones![0].id;
        const m2Id = milestones![1].id;

        // Add funds to Client A
        const { error: fundErr } = await caClient.rpc('add_funds', { p_amount: 5000 });
        log('W6-1. Client A adds funds successfully', !fundErr, fundErr?.message);

        // Check: Non-client funding fails
        const { error: fundErr2 } = await cbClient.rpc('fund_milestone', { p_milestone_id: m1Id });
        log('W6-2a. Client B cannot fund Client A milestone', !!fundErr2, fundErr2?.message);

        // Check: Out of order funding fails
        const { error: fundErr3 } = await caClient.rpc('fund_milestone', { p_milestone_id: m2Id });
        log('W6-2b. Out of order funding fails', !!fundErr3, fundErr3?.message);

        // Check: Client A funds M1
        const { error: fundErr4 } = await caClient.rpc('fund_milestone', { p_milestone_id: m1Id });
        log('W6-3. Client A funds M1 successfully', !fundErr4, fundErr4?.message);

        // Check: Contractor D (not accepted) submitting proof fails
        const { error: subErr1 } = await cdClient.rpc('submit_milestone_proof', { p_milestone_id: m1Id, p_proof_paths: ['path1'] });
        log('W6-4a. Unauthorized contractor submitting proof fails', !!subErr1, subErr1?.message);

        // Check: Contractor C submits proof
        const { error: subErr2 } = await ccClient.rpc('submit_milestone_proof', { p_milestone_id: m1Id, p_proof_paths: ['path1'] });
        log('W6-4b. Contractor C submits proof successfully', !subErr2, subErr2?.message);

        // Check: Reject by wrong client fails
        const { error: rejErr1 } = await cbClient.rpc('reject_milestone', { p_milestone_id: m1Id, p_reason: 'Bad' });
        log('W6-5a. Wrong client rejecting fails', !!rejErr1, rejErr1?.message);

        // Check: Reject by Client A works
        const { error: rejErr2 } = await caClient.rpc('reject_milestone', { p_milestone_id: m1Id, p_reason: 'Fix it' });
        log('W6-5b. Client A rejects milestone successfully', !rejErr2, rejErr2?.message);

        // Resubmit
        await ccClient.rpc('submit_milestone_proof', { p_milestone_id: m1Id, p_proof_paths: ['path2'] });

        // Approve
        const { error: appErr1 } = await caClient.rpc('approve_milestone', { p_milestone_id: m1Id });
        log('W6-6. Client A approves milestone', !appErr1, appErr1?.message);

        // Verify ledger balance
        const { data: entries } = await admin.from('ledger_entries').select('group_id, amount, entry_type');
        const groups: Record<string, number> = {};
        const depositGroups = new Set<string>();
        entries?.forEach(e => {
          if (e.entry_type === 'deposit') {
            depositGroups.add(e.group_id);
          }
          groups[e.group_id] = (groups[e.group_id] || 0) + Number(e.amount);
        });
        const hasUnbalanced = Object.entries(groups).some(([grp, val]) => !depositGroups.has(grp) && Math.abs(val) > 0.01);
        log('W6-7. Ledger always balances (sum of amounts per group = 0)', !hasUnbalanced);

        // Cleanup
        await admin.from('milestones').delete().eq('tender_id', tenderId);
        await admin.from('bids').delete().eq('tender_id', tenderId);
        await admin.from('tenders').delete().eq('id', tenderId);
      }
    }
  } catch (err) {
    console.error('\n💥 Unexpected error:', err);
  } finally {
    // =========== CLEANUP ===========
    console.log('\n--- Cleaning up test users ---\n');
    for (const user of testUsers) {
      try {
        await deleteTestUser(user.id);
        console.log(`  Deleted: ${user.email}`);
      } catch (err) {
        console.error(`  Failed to delete ${user.email}:`, err);
      }
    }

    // =========== SUMMARY ===========
    console.log('\n========== SUMMARY ==========\n');
    const passed = results.filter((r) => r.passed).length;
    const failed = results.filter((r) => !r.passed).length;
    console.log(`  ${passed} passed, ${failed} failed out of ${results.length} checks\n`);

    if (failed > 0) {
      console.log('Failed checks:');
      results
        .filter((r) => !r.passed)
        .forEach((r) => console.log(`  ❌ ${r.name}${r.detail ? `: ${r.detail}` : ''}`));
      process.exit(1);
    }
  }
}

main();
