# Maloxie Forge Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections is strictly owner-isolated to `request.auth.uid == userId` with verified email (`request.auth.token.email_verified == true`).
2. PII (`email`, `photoURL`) is isolated in `/users/{userId}/private/profile` and never stored on the root `/users/{userId}` document or shared paths.
3. Immutable ownership (`ownerId == userId`) and immutable creation timestamp (`createdAt`) cannot be altered after creation.
4. All `createdAt` and `updatedAt` fields must equal `request.time` on creation and update respectively.
5. Every path ID variable passes `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and all strings/lists/maps enforce bounded `.size()` limits to prevent resource exhaustion and shadow-field injection.
6. Every `allow list` rule enforces `resource.data.ownerId == request.auth.uid` without relying on client-side query filters alone.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: `get(/users/alice)` with `auth = null`.
2. **Cross-Tenant Read**: `get(/users/alice/private/profile)` authenticated as `bob`.
3. **Unverified Email Write**: `create(/users/alice/habits/h1)` authenticated as `alice` with `email_verified: false`.
4. **Shadow Field Injection on Create**: `create(/users/alice/habits/h1)` including an undeclared `isAdmin: true` ghost key.
5. **OwnerId Spoofing on Create**: `create(/users/alice/workouts/w1)` with `ownerId: "bob"`.
6. **Immutable OwnerId Tampering on Update**: `update(/users/alice/workouts/w1)` changing `ownerId` from `"alice"` to `"bob"`.
7. **Immutable CreatedAt Tampering on Update**: `update(/users/alice/habits/h1)` changing `createdAt`.
8. **Fake Client Timestamp on Create**: `create(/users/alice/weightLogs/wl1)` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
9. **Path ID Poisoning**: `create(/users/alice/habits/invalid$id..with..dots)` exceeding pattern `^[a-zA-Z0-9_\-]+$`.
10. **Oversized String / Denial-of-Wallet**: `create(/users/alice/bodyWins/bw1)` with `content` length > 1000 chars.
11. **Unbounded Array Injection**: `create(/users/alice/habits/h1)` with `notes` list size > 50 or `history` size != 7.
12. **Terminal State Violation on TrainingGoal**: `update(/users/alice/trainingGoals/g1)` modifying a goal whose `existing().status == 'achieved'`.
