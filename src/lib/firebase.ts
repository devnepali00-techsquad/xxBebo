import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  compressImageToBase64,
  extractThumbnailIdFromPath,
  getCachedThumbnailPreview,
  setCachedThumbnailPreview,
} from '../utils/media';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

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
  if (!auth.currentUser) {
    throw new Error('Please sign in to the Admin Panel before uploading a thumbnail.');
  }

  const { base64, contentType } = await compressImageToBase64(file);
  const safeSlug =
    projectSlug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'project';
  const thumbId = `${safeSlug}-${Date.now()}`;
  const path = `thumbnails/${thumbId}`;
  const apiUrl = `/api/thumbnails/${thumbId}`;

  try {
    await setDoc(doc(db, 'thumbnails', thumbId), {
      data: base64,
      contentType,
      createdAt: serverTimestamp(),
      updatedBy: auth.currentUser.uid,
    });
    setCachedThumbnailPreview(apiUrl, `data:${contentType};base64,${base64}`);
    return apiUrl;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchThumbnailDataUrl(apiPath: string): Promise<string | null> {
  const cached = getCachedThumbnailPreview(apiPath);
  if (cached) return cached;

  const thumbId = extractThumbnailIdFromPath(apiPath);
  if (!thumbId) return null;

  try {
    const snap = await getDoc(doc(db, 'thumbnails', thumbId));
    if (!snap.exists()) return null;
    const payload = snap.data() as { data?: unknown; contentType?: unknown };
    const rawData = typeof payload.data === 'string' ? payload.data : '';
    const mime =
      payload.contentType === 'image/webp' || payload.contentType === 'image/jpeg'
        ? payload.contentType
        : '';
    if (!rawData || !mime || rawData.length > 400_000) return null;
    const dataUrl = `data:${mime};base64,${rawData}`;
    setCachedThumbnailPreview(apiPath, dataUrl);
    return dataUrl;
  } catch {
    return null;
  }
}

testConnection();
