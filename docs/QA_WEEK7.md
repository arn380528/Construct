# Week 7 QA Testing Notes

## Scenarios Tested

### 1. Verification System (Contractor & Admin)
- [ ] **Contractor Upload**: Go to `/contractor/verification`. Upload an ID proof, License, and Insurance.
- [ ] **Admin Queue**: Go to `/admin/verifications`. Verify pending credentials appear.
- [ ] **Admin Review (Approval)**: Approve a credential. Verify the contractor's `is_verified` status is true if it was an insurance or license credential (checked via trigger).
- [ ] **Admin Review (Rejection)**: Reject a credential with a reason. Verify contractor sees the reason.

### 2. Admin Dashboards
- [ ] **Users Page**: Go to `/admin/users`. Verify all users display with correct verified badges. Search filters function.
- [ ] **Verifications Page**: Go to `/admin/verifications`. Verify history and pending tabs work.
- [ ] **Disputes Page**: Go to `/admin/disputes`. Verify disputes show correctly.

### 3. Milestone Disputes
- [ ] **Raise Dispute**: Go to an active tender milestone as client or contractor. Click "Something wrong?". Enter reason.
- [ ] **Check Admin**: Go to `/admin/disputes`. View the open dispute.
- [ ] **Resolve Dispute**: Add a resolution note and resolve. Check that both client and contractor see the resolution banner on the milestone.

### 4. Review System
- [ ] **Trigger Review Prompt**: A tender must reach `completed` status (all milestones released).
- [ ] **Client Reviewing Contractor**: Client goes to `/client/tenders/[id]`. Sees "Project Completed" banner. Clicks "Leave a Review". Submits rating and comment. 
- [ ] **Contractor Reviewing Client**: Contractor goes to `/contractor/tenders/[id]`. Sees "Project Completed" banner. Submits review.
- [ ] **Summary Display**: Verify the aggregate review ratings display on `/contractor/tenders` feed for clients, and on the bid comparison for contractors.

## Conclusion
Week 7 functionality is complete, aligning with the planned Admin Panels, Verification logic, Dispute flagging, and the Dual Review system.
