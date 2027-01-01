# Security Specification: Username-Only Sync Profiles

## Data Invariants
1. **Zero PII**: `/syncProfiles/{username}` must NEVER accept `email`, `phone`, `fullName`, or any shadow keys. Only `username`, `prefs`, `lastRead`, `bookmarkRefs`, `createdAt`, and `updatedAt` are allowed.
2. **No Directory Enumeration**: `allow list` is unconditionally `false` so no caller can list or scrape active usernames.
3. **Path Variable Hardening**: Document ID `{username}` must match `^[a-z0-9][a-z0-9_-]{2,23}$` (3–24 lowercase chars) and must equal `request.resource.data.username`.
4. **Immutability**: `username` and `createdAt` cannot be changed after creation.
5. **Strict Timestamps**: `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on both create and update.
6. **Free-Tier Size Caps**:
   - `bookmarkRefs` list capped at 40 entries; non-empty first item matches `^[0-9]{1,3}:[0-9]{1,3}$`.
   - `arabicFontSize` integer strictly between `24` and `52`.
   - `surahNomor` integer `1..114`, `ayatNomor` integer `1..286`.
   - `surahName` string `1..40`, `surahArabic` string `1..60`.
   - `qari` in `['01','02','03','04','05','06']`, `tafsirType` in `['wajiz','tahlili']`, `audioPlaybackRate` in `[0.8, 1, 1.5]`, `theme` in `['light','dark']`.
7. **Default Deny**: All other paths and collections (including `test/connection` writes) are denied.

## Adversarial Test Payloads ("Dirty Dozen")
1. Shadow PII key on create: `{ ..., email: "a@b.com" }` -> DENIED (`hasOnly` check).
2. Uppercase/junk username ID: `/syncProfiles/User!!` -> DENIED (`isValidUsername`).
3. Oversized 1KB username ID -> DENIED (`size() <= 24`).
4. Mismatched `data.username` vs path `{username}` -> DENIED (`data.username == username`).
5. Attempted `list` query on `/syncProfiles` -> DENIED (`allow list: if false`).
6. Client-spoofed `createdAt` timestamp != `request.time` -> DENIED.
7. Mutating `createdAt` or `username` on update -> DENIED (immutability gate).
8. `bookmarkRefs` array with 41 entries -> DENIED (`size() <= 40`).
9. Malformed `bookmarkRefs[0]` = `"javascript:alert(1)"` -> DENIED (regex guard).
10. Out-of-range `arabicFontSize: 999` -> DENIED (`24 <= fontSize <= 52`).
11. Out-of-range `surahNomor: 115` or `ayatNomor: 500` -> DENIED.
12. Ghost field injection inside `prefs`: `{ ..., isAdmin: true }` -> DENIED (`prefs.keys().hasOnly`).
