# Security Specification — Academia do Bombeiro

## 1. Data Invariants
1. **Strict RBAC**: Only verified admins (`request.auth.token.email == 'raydouglasalmeidanascimento@gmail.com' && request.auth.token.email_verified == true` OR existing doc in `/admins/{uid}`) may create, update, or delete curriculum entities (`modules`, `subjects`, `levels`, `studyBlocks`, `questions`, `simulados`, `academySettings`, `admins`, `auditLogs`).
2. **No Self-Assigned Roles**: When creating `/users/{uid}`, a student must supply `role == 'student'` and `uid == request.auth.uid`, and cannot alter `role` or `uid` on update.
3. **Referential Integrity**: A `Subject` cannot be created without an existing `moduleId`; a `StudyBlock` cannot be created without existing `moduleId`, `subjectId`, and `levelId`; a `BlockProgress` or `FlaggedQuestion` or `QuestionAttempt` cannot reference a non-existent `studyBlock` or `question`.
4. **Immutable Learning History**: `questionAttempts` and `simuladoSessions` are append-only (`allow update, delete: if false` for students) so past attempts are never erased when a student retries a question.
5. **PII Isolation & Query Enforcement**: `/users/{uid}` is readable only by `isOwner(uid)` or `isAdmin()`. Subcollection `allow list` rules explicitly verify `resource.data.userId == request.auth.uid` without `get()`/`exists()` calls. Curriculum `allow list` rules require `resource.data.published == true` (or `status == 'published'`) for students.
6. **Temporal & Volumetric Integrity**: `createdAt` and `updatedAt` must match `request.time`; all IDs match `^[a-zA-Z0-9_\-]+$` with max length 128; all strings and arrays enforce strict `.size()` boundaries.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on User Registration**: Student submits `/users/uid123` with `{ role: 'admin' }`. -> **MUST RETURN PERMISSION_DENIED**.
2. **Shadow Field Injection on Progress Update**: Student updates `/users/uid123/blockProgress/b1` adding `{ adminOverride: true }`. -> **MUST RETURN PERMISSION_DENIED**.
3. **History Tampering**: Student attempts to `update` or `delete` `/users/uid123/questionAttempts/att1` to erase a wrong answer. -> **MUST RETURN PERMISSION_DENIED**.
4. **Cross-User PII Read**: Authenticated student A calls `get('/users/studentB')`. -> **MUST RETURN PERMISSION_DENIED**.
5. **Blanket List Scraping**: Authenticated student lists `/users` or `/auditLogs`. -> **MUST RETURN PERMISSION_DENIED**.
6. **Unverified Email Spoofing**: Request with matching admin email but `email_verified: false` tries to write `/modules/m1`. -> **MUST RETURN PERMISSION_DENIED**.
7. **Orphaned Study Block Creation**: Admin creates `/studyBlocks/sb1` referencing non-existent `subjectId: 'missing'`. -> **MUST RETURN PERMISSION_DENIED**.
8. **Draft Content Scraping**: Student attempts `get('/studyBlocks/draftBlock')` where `status == 'draft'`. -> **MUST RETURN PERMISSION_DENIED**.
9. **Path ID Poisoning**: Request writes document with 200-char ID or invalid characters `bad/id$123`. -> **MUST RETURN PERMISSION_DENIED**.
10. **Client Timestamp Forgery**: Student writes `/users/uid123/questionAttempts/att2` with backdated `createdAt` != `request.time`. -> **MUST RETURN PERMISSION_DENIED**.
11. **Array Exhaustion (DoW)**: Payload injects `moduleIds` with 100 items or non-string elements. -> **MUST RETURN PERMISSION_DENIED**.
12. **Student Curriculum Mutation**: Student attempts to create/update/delete `/questions/q1`. -> **MUST RETURN PERMISSION_DENIED**.
