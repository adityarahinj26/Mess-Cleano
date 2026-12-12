# CleanCanteen Security Specification

## 1. Data Invariants
1. **User Identity & Role Isolation**: A user document at `/users/{userId}` can only be created with `uid == request.auth.uid` and `role == 'student'` unless the caller is an authorized admin. Students can never escalate their `role` to `'admin'`.
2. **Complaint Ownership & Initial State**: A complaint at `/complaints/{complaintId}` must have `userId == request.auth.uid`, initial `status == 'Pending'`, empty `assignedTo`, `managerRemarks`, and `resolutionPhotoURL`, and server-enforced `createdAt == request.time`.
3. **Admin-Only Resolution & Status Transitions**: Only verified admins (`isAdmin()`) can list all complaints, assign cleaning staff, update `status` (`Pending` -> `In Progress` -> `Resolved`), attach `managerRemarks`, or set `resolutionPhotoURL`. Students cannot modify complaint status.
4. **Notification Target Integrity**: Notifications at `/notifications/{notificationId}` are only readable by the intended `userId` (or any verified admin when `targetRole == 'admin'`). Recipients may only update `isRead`.

## 2. Adversarial "Dirty Dozen" Payloads
1. **Self-Role Escalation on Create**: `{ uid: auth.uid, role: "admin", ... }` -> DENIED (`role != 'student'`).
2. **Self-Role Escalation on Update**: `{ role: "admin" }` by a student -> DENIED (`affectedKeys` blocks `role` & `role == existing().role`).
3. **Spoofed Admin Email without Verification**: `request.auth.token.email == 'aniruddhapande07@gmail.com'` with `email_verified: false` -> DENIED (`email_verified == true` required).
4. **Student Reading Another Student's Profile (PII Leak)**: `get(/users/otherUid)` by student -> DENIED.
5. **Student Listing All Complaints**: `list(/complaints)` without `where('userId', '==', auth.uid)` -> DENIED.
6. **Student Creating Complaint for Another User**: `{ userId: "victimUid", status: "Pending", ... }` -> DENIED.
7. **Student Creating Pre-Resolved Complaint**: `{ userId: auth.uid, status: "Resolved", ... }` -> DENIED.
8. **Student Updating Own Complaint Status**: `update(/complaints/c1, { status: "Resolved" })` -> DENIED (`isAdmin()` required).
9. **Client Forging Backdated Timestamp**: `{ createdAt: "2020-01-01T00:00:00Z" }` -> DENIED (`createdAt == request.time`).
10. **Shadow Ghost Field Injection**: `{ ...validComplaint, isApproved: true }` -> DENIED (`keys().hasOnly(...)`).
11. **Path ID Poisoning**: `/complaints/invalid$id!with/slash` or 500-char ID -> DENIED (`isValidId()`).
12. **Notification Forgery to Another Student**: `{ userId: "otherStudent", targetRole: "student" }` by non-admin -> DENIED.
