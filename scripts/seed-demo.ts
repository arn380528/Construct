import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function run() {
  console.log("Starting seed script...");
  
  const usersToCreate = [
    { email: 'demo-client1@example.com', name: 'Rajesh Client', role: 'client', city: 'Nagpur' },
    { email: 'demo-client2@example.com', name: 'Priya Client', role: 'client', city: 'Nagpur' },
    { email: 'demo-contractor1@example.com', name: 'Amit Contractor', role: 'contractor', city: 'Nagpur' },
    { email: 'demo-contractor2@example.com', name: 'Sanjay Builder', role: 'contractor', city: 'Nagpur' },
    { email: 'demo-contractor3@example.com', name: 'Vikram Electricals', role: 'contractor', city: 'Nagpur' },
  ];

  const userIds: Record<string, string> = {};

  for (const u of usersToCreate) {
    const { data: createdAuthUser, error } = await supabase.auth.admin.createUser({
      email: u.email,
      password: 'DemoPassword123!',
      email_confirm: true,
    });
    
    if (error && error.message.includes('already exists')) {
      console.log(`${u.email} already exists, fetching...`);
      const { data: existing } = await supabase.from('profiles').select('id').eq('email', u.email).single();
      if (existing) {
        userIds[u.email] = existing.id;
      }
    } else if (createdAuthUser?.user) {
      console.log(`Created ${u.email}`);
      userIds[u.email] = createdAuthUser.user.id;
      
      // Update profile
      await supabase.from('profiles').update({
        full_name: u.name,
        role: u.role,
        city: u.city,
      }).eq('id', createdAuthUser.user.id);
    }
  }

  // Credentials
  console.log("Seeding credentials...");
  const { data: creds } = await supabase.from('contractor_credentials').select('id');
  if (!creds || creds.length === 0) {
    await supabase.from('contractor_credentials').insert([
      { contractor_id: userIds['demo-contractor1@example.com'], type: 'license', status: 'approved', review_notes: 'Looks good' },
      { contractor_id: userIds['demo-contractor2@example.com'], type: 'insurance', status: 'approved', review_notes: 'Valid until 2028' },
      { contractor_id: userIds['demo-contractor3@example.com'], type: 'license', status: 'pending' },
    ]);
    await supabase.from('profiles').update({ is_verified: true }).in('id', [userIds['demo-contractor1@example.com'], userIds['demo-contractor2@example.com']]);
  }

  // Tenders
  console.log("Seeding tenders...");
  const { data: categories } = await supabase.from('categories').select('id').limit(2);
  const cat1 = categories?.[0]?.id;
  const cat2 = categories?.[1]?.id;

  if (cat1 && cat2) {
    const { data: existingTenders } = await supabase.from('tenders').select('id');
    if (!existingTenders || existingTenders.length === 0) {
      // 1 Draft
      await supabase.from('tenders').insert({
        client_id: userIds['demo-client1@example.com'], category_id: cat1,
        title: 'Draft Renovation', city: 'Nagpur', status: 'draft',
        form_data: { sqft: 1500, rooms: 3 }
      });
      // 2 Published
      const { data: t1 } = await supabase.from('tenders').insert({
        client_id: userIds['demo-client1@example.com'], category_id: cat1,
        title: 'Complete Home Painting', city: 'Nagpur', status: 'published',
        budget_min: 50000, budget_max: 80000,
        form_data: { type: 'Interior', sqft: 2000 }
      }).select().single();
      const { data: t2 } = await supabase.from('tenders').insert({
        client_id: userIds['demo-client2@example.com'], category_id: cat2,
        title: 'Kitchen Remodel', city: 'Nagpur', status: 'published',
        budget_min: 100000, budget_max: 150000,
        form_data: { cabinets: true, countertops: true }
      }).select().single();

      // Bids for published
      await supabase.from('bids').insert([
        { tender_id: t1.id, contractor_id: userIds['demo-contractor1@example.com'], price: 60000, timeline_days: 14, proposed_milestones: [{title:'Start', percentage:50}, {title:'End', percentage:50}] },
        { tender_id: t1.id, contractor_id: userIds['demo-contractor2@example.com'], price: 55000, timeline_days: 10, proposed_milestones: [{title:'Start', percentage:50}, {title:'End', percentage:50}] },
      ]);

      // 1 Awarded Tender (with chat & agreement)
      const { data: t3 } = await supabase.from('tenders').insert({
        client_id: userIds['demo-client1@example.com'], category_id: cat1,
        title: 'Roof Repair', city: 'Nagpur', status: 'awarded',
        budget_min: 40000, budget_max: 60000, form_data: {}
      }).select().single();
      
      const { data: b3 } = await supabase.from('bids').insert({
        tender_id: t3.id, contractor_id: userIds['demo-contractor1@example.com'], 
        price: 45000, timeline_days: 7, status: 'accepted',
        proposed_milestones: [{title:'Start', percentage:50}, {title:'End', percentage:50}]
      }).select().single();

      await supabase.from('agreements').insert({
        tender_id: t3.id, bid_id: b3.id,
        work_terms: 'Repair roof leaks', finance_terms: '50% advance',
        total_amount: 45000, status: 'active',
        client_accepted_at: new Date().toISOString(), contractor_accepted_at: new Date().toISOString(),
        client_accepted_name: 'Rajesh Client', contractor_accepted_name: 'Amit Contractor'
      });

      await supabase.from('messages').insert([
        { bid_id: b3.id, sender_id: userIds['demo-contractor1@example.com'], body: 'Hello! I can start tomorrow.' },
        { bid_id: b3.id, sender_id: userIds['demo-client1@example.com'], body: 'Great, I will accept the agreement now.' }
      ]);

      // 1 Active Tender with funded milestone and a disputed milestone
      const { data: t4 } = await supabase.from('tenders').insert({
        client_id: userIds['demo-client2@example.com'], category_id: cat2,
        title: 'Electrical Rewiring', city: 'Nagpur', status: 'awarded',
        budget_min: 30000, budget_max: 40000, form_data: {}
      }).select().single();
      const { data: b4 } = await supabase.from('bids').insert({
        tender_id: t4.id, contractor_id: userIds['demo-contractor3@example.com'], 
        price: 35000, timeline_days: 10, status: 'accepted',
        proposed_milestones: [{title:'M1', percentage:50}, {title:'M2', percentage:50}]
      }).select().single();
      const { data: a4 } = await supabase.from('agreements').insert({
        tender_id: t4.id, bid_id: b4.id, work_terms: 'Rewire', finance_terms: '50/50',
        total_amount: 35000, status: 'active', client_accepted_at: new Date().toISOString(), contractor_accepted_at: new Date().toISOString(),
        client_accepted_name: 'Priya', contractor_accepted_name: 'Vikram'
      }).select().single();
      
      // Milestones for T4
      await supabase.from('milestones').insert([
        { tender_id: t4.id, agreement_id: a4.id, seq: 1, title: 'Phase 1', amount: 17500, status: 'released' },
        { tender_id: t4.id, agreement_id: a4.id, seq: 2, title: 'Phase 2', amount: 17500, status: 'funded', disputed: true, dispute_reason: 'Work not done properly', dispute_raised_by: userIds['demo-client2@example.com'], dispute_raised_at: new Date().toISOString() }
      ]);

      // 1 Completed Tender with Reviews
      const { data: t5 } = await supabase.from('tenders').insert({
        client_id: userIds['demo-client1@example.com'], category_id: cat1,
        title: 'Bathroom Tile Replacement', city: 'Nagpur', status: 'completed',
        budget_min: 15000, budget_max: 20000, form_data: {}
      }).select().single();
      const { data: b5 } = await supabase.from('bids').insert({
        tender_id: t5.id, contractor_id: userIds['demo-contractor2@example.com'], 
        price: 18000, timeline_days: 5, status: 'accepted',
        proposed_milestones: [{title:'Full', percentage:100}]
      }).select().single();
      const { data: a5 } = await supabase.from('agreements').insert({
        tender_id: t5.id, bid_id: b5.id, work_terms: 'Tiles', finance_terms: '100',
        total_amount: 18000, status: 'active', client_accepted_at: new Date().toISOString(), contractor_accepted_at: new Date().toISOString(),
        client_accepted_name: 'Rajesh', contractor_accepted_name: 'Sanjay'
      }).select().single();
      await supabase.from('milestones').insert([
        { tender_id: t5.id, agreement_id: a5.id, seq: 1, title: 'Full Payment', amount: 18000, status: 'released' }
      ]);
      await supabase.from('reviews').insert([
        { tender_id: t5.id, reviewer_id: userIds['demo-client1@example.com'], reviewee_id: userIds['demo-contractor2@example.com'], rating: 5, comment: 'Great job, fast and clean.' },
        { tender_id: t5.id, reviewer_id: userIds['demo-contractor2@example.com'], reviewee_id: userIds['demo-client1@example.com'], rating: 4, comment: 'Good client.' }
      ]);
    }
  }

  console.log("Demo seed complete! Check docs/DEMO_LOGINS.md for credentials.");
}

run().catch(console.error);
