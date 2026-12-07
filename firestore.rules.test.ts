/**
 * Security Rules Verification Spec for DISC Behavioral Assessment Firestore Rules.
 * Verifies all 12 "Dirty Dozen" adversarial payloads and authorized workflows.
 *
 * Run against Firebase Local Emulator Suite when available:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  actor: { uid: string | null; email?: string; emailVerified?: boolean };
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

const VALID_ANSWERS = Array.from({ length: 32 }, () => 3);

export const VALID_ASSESSMENT_PAYLOAD = {
  id: 'DISC-20261207-TEST',
  ownerId: 'user_alice',
  submittedByEmail: 'alice@example.com',
  participantName: 'Alice Pratama',
  roleDepartment: 'Divisi Produk',
  assessmentDate: '2026-12-07',
  timestamp: '2026-12-07T04:00:00.000Z',
  scoreD: 24,
  scoreI: 24,
  scoreS: 24,
  scoreC: 24,
  profileType: 'DI',
  answers: VALID_ANSWERS,
  createdAt: '<SERVER_TIMESTAMP>',
  updatedAt: '<SERVER_TIMESTAMP>',
};

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated create denied',
    actor: { uid: null },
    operation: 'create',
    path: '/assessments/DISC-20261207-ANON',
    payload: { ...VALID_ASSESSMENT_PAYLOAD, id: 'DISC-20261207-ANON' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Identity spoofing (ownerId mismatch) denied',
    actor: { uid: 'user_bob', email: 'bob@example.com', emailVerified: true },
    operation: 'create',
    path: '/assessments/DISC-20261207-SPOOF',
    payload: { ...VALID_ASSESSMENT_PAYLOAD, id: 'DISC-20261207-SPOOF', ownerId: 'user_alice' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified admin email spoof denied',
    actor: { uid: 'attacker_1', email: 'renny.antikawati@gmail.com', emailVerified: false },
    operation: 'list',
    path: '/assessments',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-user PII get denied',
    actor: { uid: 'user_bob', email: 'bob@example.com', emailVerified: true },
    operation: 'get',
    path: '/assessments/DISC-20261207-TEST',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unfiltered blanket list query by non-admin denied',
    actor: { uid: 'user_bob', email: 'bob@example.com', emailVerified: true },
    operation: 'list',
    path: '/assessments',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow ghost field injection denied',
    actor: { uid: 'user_alice', email: 'alice@example.com', emailVerified: true },
    operation: 'create',
    path: '/assessments/DISC-20261207-GHOST',
    payload: { ...VALID_ASSESSMENT_PAYLOAD, id: 'DISC-20261207-GHOST', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Malformed document ID poisoning denied',
    actor: { uid: 'user_alice', email: 'alice@example.com', emailVerified: true },
    operation: 'create',
    path: '/assessments/bad$id!space',
    payload: { ...VALID_ASSESSMENT_PAYLOAD, id: 'bad$id!space' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Out-of-bounds score poisoning denied',
    actor: { uid: 'user_alice', email: 'alice@example.com', emailVerified: true },
    operation: 'create',
    path: '/assessments/DISC-20261207-SCORE',
    payload: { ...VALID_ASSESSMENT_PAYLOAD, id: 'DISC-20261207-SCORE', scoreD: 999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Invalid profileType code denied',
    actor: { uid: 'user_alice', email: 'alice@example.com', emailVerified: true },
    operation: 'create',
    path: '/assessments/DISC-20261207-PROF',
    payload: { ...VALID_ASSESSMENT_PAYLOAD, id: 'DISC-20261207-PROF', profileType: 'SUPER' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Answers array size/type poisoning denied',
    actor: { uid: 'user_alice', email: 'alice@example.com', emailVerified: true },
    operation: 'create',
    path: '/assessments/DISC-20261207-ARR',
    payload: { ...VALID_ASSESSMENT_PAYLOAD, id: 'DISC-20261207-ARR', answers: ['bad'] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Forged client timestamp or immutable ownerId update denied',
    actor: { uid: 'user_alice', email: 'alice@example.com', emailVerified: true },
    operation: 'update',
    path: '/assessments/DISC-20261207-TEST',
    payload: { ownerId: 'user_bob', updatedAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Self-assigned admin escalation denied',
    actor: { uid: 'user_bob', email: 'bob@example.com', emailVerified: true },
    operation: 'create',
    path: '/admins/user_bob',
    payload: { email: 'bob@example.com', addedBy: 'user_bob', createdAt: '<SERVER_TIMESTAMP>' },
    expected: 'PERMISSION_DENIED',
  },
];
