# Firestore Security Specification (Phase 0 — Payload-First TDD)

## 1. Data Invariants

1. **Authentication & Verification Gate**: Every read and write operation requires a signed-in user with `request.auth.token.email_verified == true`. Unauthenticated requests are strictly denied.
2. **Ownership & Role Separation**:
   - Standard verified users may create an assessment ONLY when `incoming().ownerId == request.auth.uid` and `incoming().id == assessmentId`.
   - Standard verified users may `get`, `list`, `update`, or `delete` ONLY documents where `existing().ownerId == request.auth.uid`.
   - Administrators (bootstrapped admin `renny.antikawati@gmail.com` with verified email, or UID present in `/admins/{uid}`) may `get`, `list`, `update`, and `delete` all documents in `/assessments` and manage `/admins`.
3. **Strict Schema & Boundary Enforcement**:
   - Document IDs must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
   - Every string field enforces strict `.size()` bounds matching `firebase-blueprint.json` (`participantName` 1–120, `roleDepartment` 0–160, `assessmentDate` `^\d{4}-\d{2}-\d{2}$`, `submittedByEmail` <= 254, `timestamp` 10–40).
   - Scores `scoreD`, `scoreI`, `scoreS`, `scoreC` must be integers in `[8, 32]`.
   - `profileType` must belong to the exact 16-code allowlist.
   - `answers` must be a list of exact length `32`, with bounded integer values (`1..4`).
   - Strict `hasAll` + `hasOnly` prevents shadow/ghost fields on create, and `affectedKeys().hasOnly(...)` restricts update mutations.
4. **Temporal & Immutability Integrity**:
   - `createdAt == request.time` and `updatedAt == request.time` on create.
   - `id`, `ownerId`, and `createdAt` are immutable on update; `updatedAt == request.time`.
5. **Privilege Escalation Prevention**: Non-admin users can never read or write `/admins/{adminUid}`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)

1. **Unauthenticated Create**: Anonymous/logged-out client attempts to create `/assessments/DISC-1`.
2. **Identity Spoofing (`ownerId` Mismatch)**: Authenticated user `uid_A` creates `/assessments/DISC-2` with `ownerId: "uid_B"`.
3. **Unverified Email Spoof**: User claims `email: "renny.antikawati@gmail.com"` with `email_verified: false` and tries to list all assessments.
4. **Cross-User PII Read (`get`)**: Non-admin user `uid_B` tries to `get` `/assessments/DISC-owned-by-A`.
5. **Blanket Query Scraping (`list`)**: Non-admin user `uid_B` queries `collection('assessments')` without `where('ownerId', '==', 'uid_B')`.
6. **Shadow / Ghost Field Injection**: User creates assessment with extra field `isAdmin: true` or `verified: true`.
7. **ID Poisoning**: User attempts to write to `/assessments/../../evil$id` or a 200-character ID.
8. **Score Range Poisoning**: User submits `scoreD: 999` (outside `[8, 32]`) or `scoreD: "30"` (wrong type).
9. **Invalid Profile Code**: User submits `profileType: "ADMIN"` (outside 16-code allowlist).
10. **Answer Array Overflow / Type Poisoning**: User submits `answers` with 100 elements or string elements `["hack"]`.
11. **Client-Forged Timestamp / Immutable Field Tampering**: User creates with a forged past `createdAt` instead of `request.time`, or updates `ownerId` / `createdAt`.
12. **Self-Assigned Admin Escalation**: Non-admin user attempts to create `/admins/{theirOwnUid}`.
