# Security Specification — NP-26 Santa Tracker

## 1. Data Invariants
1. Every document in `/wishes/{wishId}` must have a valid ID (`^[a-zA-Z0-9_\-]+$`, length 1–128).
2. On `create`, a wish must contain **only** and **all** of: `nickname`, `province`, `wish`, `code`, `createdAt`.
3. Field boundaries:
   - `nickname`: string, 1–20 chars.
   - `province`: string, 1–30 chars.
   - `wish`: string, 1–50 chars.
   - `code`: string matching `^NP26-TH-[1-9][0-9]{3}$`.
   - `createdAt`: server timestamp equal to `request.time`.
4. Wishes are immutable (`update` is always denied).
5. `get`, `list`, and `delete` on `/wishes/{wishId}` are restricted strictly to the verified owner email (`buysenaapphawin72@gmail.com` with `email_verified == true`).
6. All other collections and paths are denied by default (`match /{document=**}`).

## 2. The "Dirty Dozen" Malicious Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated list**: Unauthenticated `list` on `/wishes`.
2. **Non-admin list**: Authenticated user with email `stranger@gmail.com` attempting `list` on `/wishes`.
3. **Spoofed unverified admin email**: Authenticated user with `email == 'buysenaapphawin72@gmail.com'` and `email_verified == false` attempting `list` on `/wishes`.
4. **Shadow/Ghost field on create**: Create wish with extra key `{ isAdmin: true }`.
5. **Missing required field**: Create wish omitting `wish`.
6. **Oversized nickname**: Create wish with `nickname` length > 20.
7. **Oversized province**: Create wish with `province` length > 30.
8. **Oversized wish text**: Create wish with `wish` length > 50.
9. **Invalid pass code pattern**: Create wish with `code: 'FAKE-123'`.
10. **Client-forged timestamp**: Create wish with `createdAt` set to a past/future timestamp instead of `request.time`.
11. **Update tampering**: Even verified admin attempting `update` on `/wishes/{wishId}`.
12. **Poisoned document ID / non-admin delete**: Create with invalid ID `'bad!id$'` or delete by non-admin user.
