import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../firebase';

export const DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive'] as const;

const driveProvider = new GoogleAuthProvider();
for (const scope of DRIVE_SCOPES) {
  driveProvider.addScope(scope);
}
driveProvider.setCustomParameters({
  prompt: 'select_account',
});

// Cache Google Drive OAuth access token strictly in memory (never localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

export function subscribeToAuthState(
  onAuthChange: (user: User | null, driveToken: string | null) => void
): () => void {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (!user) {
      cachedAccessToken = null;
      onAuthChange(null, null);
      return;
    }
    onAuthChange(user, cachedAccessToken);
  });
}

// Standard 1-click Google Sign-In for all participants & Admin (central Firestore database)
export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleAuthProvider);
  return result.user;
}

// Elevated Google Sign-In requesting Google Drive folder scope for Drive backup/sync
export async function signInWithGoogleDrive(): Promise<{ user: User; accessToken: string }> {
  const result = await signInWithPopup(auth, driveProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Gagal mendapatkan akses token Google Drive. Silakan coba masuk kembali.');
  }
  cachedAccessToken = credential.accessToken;
  return { user: result.user, accessToken: cachedAccessToken };
}

export function getDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export async function signOutAccount(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
}

export interface ParsedAuthError {
  code: string;
  isUnauthorizedDomain: boolean;
  title: string;
  message: string;
}

export function parseFirebaseAuthError(err: unknown, fallbackTitle = 'Login Google gagal'): ParsedAuthError {
  const rawCode =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  const combined = `${rawCode} ${rawMessage}`.toLowerCase();

  if (combined.includes('auth/unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
    return {
      code: 'auth/unauthorized-domain',
      isUnauthorizedDomain: true,
      title: 'Domain belum didaftarkan di Firebase',
      message: `Domain "${host}" belum masuk daftar Authorized Domains di Firebase Console. Tambahkan domain ini di Authentication → Settings → Authorized domains.`,
    };
  }

  if (combined.includes('auth/popup-closed-by-user') || combined.includes('auth/cancelled-popup-request')) {
    return {
      code: 'auth/popup-closed-by-user',
      isUnauthorizedDomain: false,
      title: 'Login Google dibatalkan',
      message: 'Jendela login Google ditutup sebelum selesai. Silakan klik tombol masuk kembali.',
    };
  }

  if (combined.includes('auth/popup-blocked')) {
    return {
      code: 'auth/popup-blocked',
      isUnauthorizedDomain: false,
      title: 'Pop-up login diblokir browser',
      message: 'Browser memblokir jendela login Google. Izinkan pop-up untuk situs ini lalu coba kembali.',
    };
  }

  if (combined.includes('auth/network-request-failed')) {
    return {
      code: 'auth/network-request-failed',
      isUnauthorizedDomain: false,
      title: 'Koneksi jaringan terganggu',
      message: 'Tidak dapat menghubungi layanan login Google. Periksa koneksi internet Anda lalu coba lagi.',
    };
  }

  return {
    code: rawCode || 'auth/unknown',
    isUnauthorizedDomain: false,
    title: fallbackTitle,
    message: rawMessage || 'Gagal masuk dengan akun Google. Silakan coba lagi.',
  };
}

