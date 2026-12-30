import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import {
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
} from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import { compressImageToBlob } from '../utils/media';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const BOOTSTRAPPED_ADMIN_EMAIL = 'devnepali00@gmail.com';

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
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function signInAdminWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutAdmin() {
  return signOut(auth);
}

export async function uploadProjectThumbnail(
  file: File,
  projectSlug: string
): Promise<string> {
  const { blob, ext, contentType } = await compressImageToBlob(file, 1280, 0.84);
  const safeSlug =
    projectSlug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'project';
  const filePath = `thumbnails/${safeSlug}-${Date.now()}.${ext}`;
  const storageRef = ref(storage, filePath);

  try {
    await uploadBytes(storageRef, blob, {
      contentType,
      cacheControl: 'public,max-age=31536000',
    });
    const downloadUrl = await getDownloadURL(storageRef);
    if (downloadUrl.length > 600) {
      throw new Error('Uploaded image URL exceeded the supported length.');
    }
    return downloadUrl;
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'storage/unauthorized' || code === 'storage/unauthenticated') {
      throw new Error(
        'Storage permission denied. Enable write access for your admin email on thumbnails/* in Firebase Storage Rules.'
      );
    }
    if (code === 'storage/bucket-not-found') {
      throw new Error(
        'Firebase Storage is not activated yet. Enable Storage in the Firebase Console and try again.'
      );
    }
    if (code === 'storage/retry-limit-exceeded') {
      throw new Error('Upload timed out. Please check your internet connection and try again.');
    }
    throw error instanceof Error
      ? error
      : new Error('Failed to upload thumbnail image.');
  }
}

testConnection();
