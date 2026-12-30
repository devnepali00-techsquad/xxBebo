# Security Specification — xxBebo Portfolio Admin CMS

## 1. Data Invariants
1. **Default Deny**: Every path not explicitly allowed under `/siteConfig/{configId}`, `/projects/{projectId}`, or `/admins/{userId}` denies all reads and writes.
2. **Admin-Only Mutations**: Only a verified Google-authenticated administrator (`request.auth.token.email_verified == true && request.auth.token.email == 'devnepali00@gmail.com'`, or a UID present in `/admins/{uid}`) may create, update, or delete `/siteConfig/main` or `/projects/{projectId}`.
3. **Immutable Role Registry**: `/admins/{userId}` is never writable from client SDKs, blocking self-assigned admin escalation.
4. **Public Read Scope**: Visitors may read `/siteConfig/main` and read/list `/projects` (strictly public showcase content; zero PII is stored in either collection).
5. **Strict Schema & Bounds**: Every write validates required & allowed keys (`hasAll` + `hasOnly`), exact types, string `.size()` limits, bounded arrays (`focusAreas <= 5`, `socialLinks <= 6`, `deliverables <= 10`), hex color regex, valid document ID regex (`^[a-zA-Z0-9_\-]+$`), numeric slider ranges, and `updatedBy == request.auth.uid` + `updatedAt == request.time`.
6. **Site Config Singleton**: Only document ID `main` is writable under `/siteConfig/{configId}`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Anonymous visitor attempts `setDoc('/projects/hack', ...)`. -> Expected: `PERMISSION_DENIED`.
2. **Non-Admin Signed-In Write**: Random Google user attempts `updateDoc('/siteConfig/main', ...)`. -> Expected: `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: User claims `email: 'devnepali00@gmail.com'` with `email_verified: false`. -> Expected: `PERMISSION_DENIED`.
4. **Self-Assigned Admin Escalation**: Attacker attempts `setDoc('/admins/<attackerUid>', { email: 'x', role: 'admin' })`. -> Expected: `PERMISSION_DENIED`.
5. **Shadow Ghost Field**: Admin attempts adding `{ isVerified: true, extra: 'hack' }` to `/projects/test`. -> Expected: `PERMISSION_DENIED`.
6. **Poisoned Document ID**: Admin attempts creating `/projects/bad$id/with..spaces` or a 200-char ID. -> Expected: `PERMISSION_DENIED`.
7. **Forged `updatedBy` UID**: Admin sends `updatedBy: 'some-other-uid'`. -> Expected: `PERMISSION_DENIED`.
8. **Client-Spoofed Timestamp**: Admin sends `updatedAt: new Date('2020-01-01')` instead of `serverTimestamp()`. -> Expected: `PERMISSION_DENIED`.
9. **Invalid Hex Accent Color**: Admin sends `accentColor: 'javascript:alert(1)'` or `'red'`. -> Expected: `PERMISSION_DENIED`.
10. **Out-of-Bounds Slider Number**: Admin sends `heroPhotoPosY: 9999` or `heroScrimOpacity: -50`. -> Expected: `PERMISSION_DENIED`.
11. **Unbounded Array Flood**: Admin sends `deliverables` with 50 items or `focusAreas` with 20 items. -> Expected: `PERMISSION_DENIED`.
12. **Invalid Category Enum / Oversized String**: Admin sends `category: 'Unknown'` or `description` exceeding 1600 characters. -> Expected: `PERMISSION_DENIED`.
