import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { ALL_PROFILE_CODES } from '../data/discData';
import { auth, db } from '../firebase';
import type { AssessmentRecord, ProfileCode } from '../types/disc';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'renny.antikawati@gmail.com';
const ASSESSMENTS_COLLECTION = 'assessments';
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function checkIsAdminUser(user: User): Promise<boolean> {
  if (user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  if (!user.emailVerified) {
    return false;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

function answersRecordToList(answers: Record<number, number>): number[] {
  const list: number[] = [];
  for (let q = 1; q <= 32; q++) {
    const raw = Number(answers[q]);
    const clamped = Number.isFinite(raw) ? Math.max(1, Math.min(4, Math.round(raw))) : 2;
    list.push(clamped);
  }
  return list;
}

function answersListToRecord(rawAnswers: unknown): Record<number, number> {
  const record: Record<number, number> = {};
  if (Array.isArray(rawAnswers)) {
    for (let i = 0; i < 32; i++) {
      const val = Number(rawAnswers[i]);
      record[i + 1] = Number.isFinite(val) ? Math.max(1, Math.min(4, Math.round(val))) : 2;
    }
  } else if (rawAnswers && typeof rawAnswers === 'object') {
    const map = rawAnswers as Record<string, unknown>;
    for (let q = 1; q <= 32; q++) {
      const val = Number(map[String(q)]);
      record[q] = Number.isFinite(val) ? Math.max(1, Math.min(4, Math.round(val))) : 2;
    }
  }
  return record;
}

function clampScore(val: number): number {
  return Math.max(8, Math.min(32, Math.round(val)));
}

function sanitizeDocumentId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (cleaned.length >= 4 && ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `DISC-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function docToAssessmentRecord(docId: string, data: DocumentData): AssessmentRecord {
  const rawProfile = String(data.profileType || 'D') as ProfileCode;
  const profileType: ProfileCode = ALL_PROFILE_CODES.includes(rawProfile) ? rawProfile : 'D';

  return {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    timestamp: typeof data.timestamp === 'string' ? data.timestamp : new Date().toISOString(),
    participantName: typeof data.participantName === 'string' ? data.participantName : 'Tanpa Nama',
    roleDepartment: typeof data.roleDepartment === 'string' ? data.roleDepartment : '',
    assessmentDate:
      typeof data.assessmentDate === 'string' && DATE_PATTERN.test(data.assessmentDate)
        ? data.assessmentDate
        : new Date().toISOString().slice(0, 10),
    scores: {
      D: clampScore(Number(data.scoreD ?? 20)),
      I: clampScore(Number(data.scoreI ?? 20)),
      S: clampScore(Number(data.scoreS ?? 20)),
      C: clampScore(Number(data.scoreC ?? 20)),
    },
    profileType,
    answers: answersListToRecord(data.answers),
  };
}

function buildValidatedAssessmentPayload(record: AssessmentRecord, user: User) {
  const safeId = sanitizeDocumentId(record.id);
  const safeName = record.participantName.trim().slice(0, 120) || 'Peserta';
  const safeRole = record.roleDepartment.trim().slice(0, 160);
  const safeDate = DATE_PATTERN.test(record.assessmentDate)
    ? record.assessmentDate
    : new Date().toISOString().slice(0, 10);
  const safeTimestamp = (record.timestamp || new Date().toISOString()).slice(0, 40);
  const safeEmail = (user.email || '').slice(0, 254);

  return {
    id: safeId,
    ownerId: user.uid,
    submittedByEmail: safeEmail,
    participantName: safeName,
    roleDepartment: safeRole,
    assessmentDate: safeDate,
    timestamp: safeTimestamp,
    scoreD: clampScore(record.scores.D),
    scoreI: clampScore(record.scores.I),
    scoreS: clampScore(record.scores.S),
    scoreC: clampScore(record.scores.C),
    profileType: record.profileType,
    answers: answersRecordToList(record.answers),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export function subscribeToAssessments(options: {
  user: User;
  isAdmin: boolean;
  onData: (records: AssessmentRecord[]) => void;
  onError: (error: Error) => void;
}): () => void {
  const { user, isAdmin, onData, onError } = options;

  // Admin queries all assessments across all users; non-admin scopes strictly to own ownerId
  const liveQuery = isAdmin
    ? query(collection(db, ASSESSMENTS_COLLECTION), orderBy('createdAt', 'desc'), limit(250))
    : query(
        collection(db, ASSESSMENTS_COLLECTION),
        where('ownerId', '==', user.uid),
        limit(100)
      );

  return onSnapshot(
    liveQuery,
    (snapshot) => {
      const items = snapshot.docs.map((d) => docToAssessmentRecord(d.id, d.data()));
      // Sort descending by timestamp so non-admin view (without composite index) stays newest-first
      items.sort((a, b) => (b.timestamp > a.timestamp ? 1 : b.timestamp < a.timestamp ? -1 : 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ASSESSMENTS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createAssessmentInFirestore(
  record: AssessmentRecord,
  user: User
): Promise<string> {
  const payload = buildValidatedAssessmentPayload(record, user);
  const path = `${ASSESSMENTS_COLLECTION}/${payload.id}`;
  try {
    await setDoc(doc(db, ASSESSMENTS_COLLECTION, payload.id), payload);
    return payload.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAssessmentFromFirestore(id: string): Promise<void> {
  const path = `${ASSESSMENTS_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, ASSESSMENTS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteBulkAssessmentsFromFirestore(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const chunkSize = 450;
    for (let i = 0; i < ids.length; i += chunkSize) {
      const batch = writeBatch(db);
      const chunk = ids.slice(i, i + chunkSize);
      for (const id of chunk) {
        batch.delete(doc(db, ASSESSMENTS_COLLECTION, id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, ASSESSMENTS_COLLECTION);
  }
}

export async function uploadLocalRecordsToFirestore(
  localRecords: AssessmentRecord[],
  existingCloudIds: Set<string>,
  user: User
): Promise<number> {
  const toUpload = localRecords.filter((r) => !existingCloudIds.has(r.id));
  if (toUpload.length === 0) return 0;

  try {
    const chunkSize = 400;
    for (let i = 0; i < toUpload.length; i += chunkSize) {
      const batch = writeBatch(db);
      const chunk = toUpload.slice(i, i + chunkSize);
      for (const rec of chunk) {
        const payload = buildValidatedAssessmentPayload(rec, user);
        batch.set(doc(db, ASSESSMENTS_COLLECTION, payload.id), payload);
      }
      await batch.commit();
    }
    return toUpload.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ASSESSMENTS_COLLECTION);
  }
}

export interface AdminUserEntry {
  uid: string;
  email: string;
}

export async function listAdminsFromFirestore(): Promise<AdminUserEntry[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => ({
      uid: d.id,
      email: typeof d.data().email === 'string' ? d.data().email : d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function addAdminToFirestore(
  targetUid: string,
  targetEmail: string,
  currentUser: User
): Promise<void> {
  const cleanUid = targetUid.trim();
  const cleanEmail = targetEmail.trim().slice(0, 254);
  if (!ID_PATTERN.test(cleanUid) || cleanUid.length > 128) {
    throw new Error('Format UID akun tidak valid.');
  }
  if (cleanEmail.length < 3) {
    throw new Error('Email admin wajib diisi.');
  }

  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      email: cleanEmail,
      addedBy: currentUser.uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminFromFirestore(targetUid: string): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

