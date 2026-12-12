# MIỀN KÝ ỨC — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **RBAC Isolation**: A user can NEVER self-assign `role: "ADMIN"` in `/users/{userId}` or create a document in `/admins/{uid}`. Only the bootstrapped verified admin (`dhoangkha6@gmail.com` with `email_verified == true`) or an existing UID in `/admins/{uid}` has admin privileges.
2. **PII Protection**: `/users/{userId}` contains email and account metadata; only the owner (`request.auth.uid == userId`) or `isAdmin()` may read it.
3. **Player Ownership**: Every `playerProfiles`, `characterConfigurations`, `questProgress`, and `learningResults` document stores `ownerUid == request.auth.uid` on creation; non-admin players can only read/list/update their own records and cannot transfer `ownerUid` or `createdAt`.
4. **CMS Integrity**: Only verified `isAdmin()` users can create, update, or delete `heritageLocations`, `npcs`, `quests`, `questionBank`, and `systemSettings`. Public/players can only read `published` / `active` CMS records.
5. **Audit Trail Integrity**: `activityLogs` are append-only; non-admins cannot read other users' logs, cannot forge `actorRole: "ADMIN"`, and cannot update or delete any log.
6. **Payload Bounds & Path Hardening**: Every single-doc path variable satisfies `isValidId(id)`; every string enforces `.size()` bounds; every write passes a standalone `isValid[Entity](incoming())` helper with strict `hasOnly()` key allowlists.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Privilege Escalation (User Role)**: Player creates `/users/{uid}` with `{ uid, role: "ADMIN", ... }`.
2. **Privilege Escalation (Admin Collection)**: Player creates `/admins/{uid}` with `{ uid, email, role: "ADMIN", createdAt }`.
3. **Email Spoofing**: Unverified token (`email: "dhoangkha6@gmail.com", email_verified: false`) attempts to list `/playerProfiles`.
4. **Shadow Field Injection**: Player updates `/playerProfiles/{playerId}` adding ghost field `isVerified: true`.
5. **Cross-Player Data Theft**: Player A calls `get` or `list` on `/playerProfiles` belonging to Player B.
6. **Owner Hijack**: Player A updates their profile trying to change `ownerUid` to Player B's UID.
7. **Immutable Timestamp Tampering**: Player updates `/playerProfiles/{playerId}` changing `createdAt`.
8. **Client-Forged Timestamp**: Player creates `/learningResults/{id}` with a client timestamp instead of `request.time`.
9. **Path ID Poisoning**: Attacker writes `/playerProfiles/bad$id..1500chars` violating `isValidId()`.
10. **Value Poisoning**: Player updates `displayName` to a 500-char string (exceeds `maxLength: 30`) or empty string.
11. **Unauthorized CMS Mutation**: Regular player attempts to publish or edit `/quests/{questId}` or `/npcs/{npcId}`.
12. **Audit Log Forgery / Erasure**: Player attempts to write `/activityLogs/{id}` with `actorRole: "ADMIN"` or delete an existing log.
