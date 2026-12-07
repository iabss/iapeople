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
