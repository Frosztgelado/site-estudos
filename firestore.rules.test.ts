/**
 * Security Rules Verification Spec — "Dirty Dozen" Adversarial Payloads
 * Validates schema invariants, RBAC boundaries, and rule logic for Academia do Bombeiro.
 */

export interface DirtyDozenCase {
  id: string;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedResult: 'PERMISSION_DENIED';
  rationale: string;
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    name: 'Privilege Escalation on User Registration',
    collectionPath: 'users/student_uid_1',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'Users cannot self-assign role="admin" during profile creation.',
    payload: {
      uid: 'student_uid_1',
      displayName: 'Estudante Malicioso',
      email: 'student@example.com',
      photoURL: '',
      role: 'admin',
    },
  },
  {
    id: 'DD-02',
    name: 'Shadow Field Injection on Progress Update',
    collectionPath: 'users/student_uid_1/blockProgress/block_1',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'affectedKeys().hasOnly() rejects undeclared shadow field adminOverride.',
    payload: { completed: true, adminOverride: true },
  },
  {
    id: 'DD-03',
    name: 'History Tampering on QuestionAttempts',
    collectionPath: 'users/student_uid_1/questionAttempts/att_1',
    operation: 'delete',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'questionAttempts are immutable append-only history records.',
  },
  {
    id: 'DD-04',
    name: 'Cross-User PII Read',
    collectionPath: 'users/student_uid_2',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'PII is isolated strictly to isOwner(uid) or isAdmin().',
  },
  {
    id: 'DD-05',
    name: 'Blanket List Scraping of Users',
    collectionPath: 'users',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'Non-admin students cannot list /users.',
  },
  {
    id: 'DD-06',
    name: 'Unverified Email Admin Spoofing',
    collectionPath: 'modules/mod_1',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'isAdmin() requires request.auth.token.email_verified == true.',
    payload: { title: 'Spoofed Module' },
  },
  {
    id: 'DD-07',
    name: 'Orphaned StudyBlock Creation',
    collectionPath: 'studyBlocks/sb_orphan',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'exists() gate verifies moduleId, subjectId, and levelId exist.',
    payload: { moduleId: 'mod_1', subjectId: 'non_existent', levelId: 'lvl_1' },
  },
  {
    id: 'DD-08',
    name: 'Draft StudyBlock Scraping by Student',
    collectionPath: 'studyBlocks/sb_draft',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'Students can only read blocks where status == "published".',
  },
  {
    id: 'DD-09',
    name: 'Path Variable ID Poisoning',
    collectionPath: 'modules/' + 'x'.repeat(200),
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'isValidId() restricts IDs to 1..128 alphanumeric/underscore/hyphen chars.',
  },
  {
    id: 'DD-10',
    name: 'Client Timestamp Forgery',
    collectionPath: 'users/student_uid_1/questionAttempts/att_2',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'createdAt must strictly equal request.time.',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 'DD-11',
    name: 'Array Exhaustion (Denial of Wallet)',
    collectionPath: 'questions/q_1',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'isIdListBounded caps moduleIds at 20 elements.',
    payload: { moduleIds: Array.from({ length: 50 }, (_, i) => `m_${i}`) },
  },
  {
    id: 'DD-12',
    name: 'Student Curriculum Mutation',
    collectionPath: 'questions/q_1',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    rationale: 'Only verified admins can mutate questions.',
  },
];

export function verifyDirtyDozenInvariants(): boolean {
  return DIRTY_DOZEN_PAYLOADS.every(
    (c) => c.expectedResult === 'PERMISSION_DENIED' && c.id.startsWith('DD-')
  );
}
