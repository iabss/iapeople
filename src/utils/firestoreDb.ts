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
import type {
  AssessmentRecord,
  DiscAnswerMap,
  GenderOption,
  ProfileCode,
} from '../types/disc';
import {
  calculateMmiScores,
  computeGraphMetricsFromTotals,
  countCompletedBlocks,
  resolveThreeGraphProfiles,
} from './discEngine';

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

export function formatUserFriendlyFirestoreError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  const lower = raw.toLowerCase();
  if (lower.includes('missing or insufficient permissions') || lower.includes('permission-denied')) {
    return 'Izin akses ditolak. Silakan keluar lalu masuk kembali dengan akun Google Anda, atau hubungi Admin.';
  }
  if (lower.includes('quota exceeded')) {
    return 'Kuota harian database cloud telah tercapai dan akan direset besok.';
  }
  if (lower.includes('client is offline') || lower.includes('network')) {
    return 'Koneksi ke database cloud terputus. Periksa jaringan internet Anda lalu coba lagi.';
  }
  if (raw.startsWith('{') && raw.includes('"operationType"')) {
    return fallback;
  }
  return raw || fallback;
}

export async function checkIsAdminUser(user: User): Promise<boolean> {
  if (user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

function clampOptionIndex(val: unknown, fallback: number): number {
  const num = Number(val);
  if (Number.isFinite(num) && num >= 0 && num <= 3) {
    return Math.round(num);
  }
  return fallback;
}

function answersMapToList(answers: DiscAnswerMap): number[] {
  const list: number[] = [];
  for (let b = 1; b <= 24; b++) {
    const entry = answers[b];
    const m = clampOptionIndex(entry?.most, 0);
    let l = clampOptionIndex(entry?.least, m === 0 ? 1 : 0);
    if (l === m) {
      l = (m + 1) % 4;
    }
    list.push(m, l);
  }
  return list;
}

function answersListToMap(rawAnswers: unknown): DiscAnswerMap {
  const map: DiscAnswerMap = {};
  if (Array.isArray(rawAnswers) && rawAnswers.length === 48) {
    for (let b = 0; b < 24; b++) {
      map[b + 1] = {
        most: clampOptionIndex(rawAnswers[b * 2], 0),
        least: clampOptionIndex(rawAnswers[b * 2 + 1], 1),
      };
    }
  }
  return map;
}

function clampTally(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(24, Math.round(num)));
}

function clampIntensity(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 50;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function sanitizeProfile(raw: unknown, fallback: ProfileCode = 'D'): ProfileCode {
  const code = String(raw || fallback) as ProfileCode;
  return ALL_PROFILE_CODES.includes(code) ? code : fallback;
}

function sanitizeGender(raw: unknown): GenderOption {
  if (raw === 'Pria' || raw === 'Wanita') return raw;
  return '';
}

function sanitizeDocumentId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (cleaned.length >= 4 && ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `DISC-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function docToAssessmentRecord(docId: string, data: DocumentData): AssessmentRecord {
  const isMmi = data.testFormat === 'MMI_FORM_A' || data.mostD !== undefined;
  const fallbackProfile = sanitizeProfile(data.profileType, 'D');

  if (isMmi) {
    const parsedAnswers = answersListToMap(data.answers);
    const hasCompleteAnswers = countCompletedBlocks(parsedAnswers) === 24;

    const metrics = hasCompleteAnswers
      ? calculateMmiScores(parsedAnswers)
      : computeGraphMetricsFromTotals(
          {
            D: clampTally(data.mostD),
            I: clampTally(data.mostI),
            S: clampTally(data.mostS),
            C: clampTally(data.mostC),
          },
          {
            D: clampTally(data.leastD),
            I: clampTally(data.leastI),
            S: clampTally(data.leastS),
            C: clampTally(data.leastC),
          }
        );

    // Hitung ulang profil Grafik 1 (Mask), Grafik 2 (Core), dan Grafik 3 (Mirror) secara dinamis
    // dari 24 jawaban M/L (atau skor mentah MOST & LEAST) agar data yang sudah tersubmit selalu akurat.
    const profiles = resolveThreeGraphProfiles(metrics);

    return {
      id: typeof data.id === 'string' && data.id ? data.id : docId,
      timestamp: typeof data.timestamp === 'string' ? data.timestamp : new Date().toISOString(),
      participantName: typeof data.participantName === 'string' ? data.participantName : 'Tanpa Nama',
      gender: sanitizeGender(data.gender),
      roleDepartment: typeof data.roleDepartment === 'string' ? data.roleDepartment : '',
      assessmentDate:
        typeof data.assessmentDate === 'string' && DATE_PATTERN.test(data.assessmentDate)
          ? data.assessmentDate
          : new Date().toISOString().slice(0, 10),
      testFormat: 'MMI_FORM_A',
      mostScores: metrics.most,
      leastScores: metrics.least,
      changeScores: metrics.change,
      scores: {
        D: clampIntensity(metrics.intensity.D),
        I: clampIntensity(metrics.intensity.I),
        S: clampIntensity(metrics.intensity.S),
        C: clampIntensity(metrics.intensity.C),
      },
      profileType: profiles.profileType,
      publicProfileType: profiles.publicProfileType,
      coreProfileType: profiles.coreProfileType,
      answers: parsedAnswers,
    };
  }

  // Backward-compatible reader for older Likert records already stored in Firestore
  const profileType = fallbackProfile;
  const legacyD = Math.max(8, Math.min(32, Math.round(Number(data.scoreD ?? 20))));
  const legacyI = Math.max(8, Math.min(32, Math.round(Number(data.scoreI ?? 20))));
  const legacyS = Math.max(8, Math.min(32, Math.round(Number(data.scoreS ?? 20))));
  const legacyC = Math.max(8, Math.min(32, Math.round(Number(data.scoreC ?? 20))));

  return {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    timestamp: typeof data.timestamp === 'string' ? data.timestamp : new Date().toISOString(),
    participantName: typeof data.participantName === 'string' ? data.participantName : 'Tanpa Nama',
    gender: sanitizeGender(data.gender),
    roleDepartment: typeof data.roleDepartment === 'string' ? data.roleDepartment : '',
    assessmentDate:
      typeof data.assessmentDate === 'string' && DATE_PATTERN.test(data.assessmentDate)
        ? data.assessmentDate
        : new Date().toISOString().slice(0, 10),
    testFormat: 'LEGACY_LIKERT',
    mostScores: { D: 6, I: 6, S: 6, C: 6 },
    leastScores: { D: 6, I: 6, S: 6, C: 6 },
    changeScores: {
      D: legacyD - 20,
      I: legacyI - 20,
      S: legacyS - 20,
      C: legacyC - 20,
    },
    scores: { D: legacyD, I: legacyI, S: legacyS, C: legacyC },
    profileType,
    publicProfileType: profileType,
    coreProfileType: profileType,
    answers: {},
  };
}

function buildValidatedAssessmentPayload(record: AssessmentRecord, user: User) {
  const safeId = sanitizeDocumentId(record.id);
  const safeName = record.participantName.trim().slice(0, 120) || 'Peserta';
  const safeGender = sanitizeGender(record.gender);
  const safeRole = record.roleDepartment.trim().slice(0, 160);
  const safeDate = DATE_PATTERN.test(record.assessmentDate)
    ? record.assessmentDate
    : new Date().toISOString().slice(0, 10);
  const safeTimestamp = (record.timestamp || new Date().toISOString()).slice(0, 40);
  const safeEmail = user.emailVerified && user.email ? user.email.slice(0, 254) : '';

  const mostD = clampTally(record.mostScores.D);
  const mostI = clampTally(record.mostScores.I);
  const mostS = clampTally(record.mostScores.S);
  const mostC = clampTally(record.mostScores.C);

  const leastD = clampTally(record.leastScores.D);
  const leastI = clampTally(record.leastScores.I);
  const leastS = clampTally(record.leastScores.S);
  const leastC = clampTally(record.leastScores.C);

  const metrics = computeGraphMetricsFromTotals(
    { D: mostD, I: mostI, S: mostS, C: mostC },
    { D: leastD, I: leastI, S: leastS, C: leastC }
  );
  const profiles = resolveThreeGraphProfiles(metrics);

  return {
    id: safeId,
    ownerId: user.uid,
    submittedByEmail: safeEmail,
    participantName: safeName,
    gender: safeGender,
    roleDepartment: safeRole,
    assessmentDate: safeDate,
    timestamp: safeTimestamp,
    testFormat: 'MMI_FORM_A' as const,
    mostD,
    mostI,
    mostS,
    mostC,
    leastD,
    leastI,
    leastS,
    leastC,
    changeD: metrics.change.D,
    changeI: metrics.change.I,
    changeS: metrics.change.S,
    changeC: metrics.change.C,
    scoreD: clampIntensity(metrics.intensity.D),
    scoreI: clampIntensity(metrics.intensity.I),
    scoreS: clampIntensity(metrics.intensity.S),
    scoreC: clampIntensity(metrics.intensity.C),
    profileType: profiles.profileType,
    publicProfileType: profiles.publicProfileType,
    coreProfileType: profiles.coreProfileType,
    answers: answersMapToList(record.answers),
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
  const toUpload = localRecords.filter(
    (r) => !existingCloudIds.has(r.id) && r.testFormat === 'MMI_FORM_A'
  );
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
