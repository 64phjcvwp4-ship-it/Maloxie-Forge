import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  setPersistence,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  serverTimestamp,
  setDoc,
  type Firestore,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyA9-XaR6nPTOpshgc_qUS4lmQSKC6-I6wY',
  authDomain: 'maloxie-forge.firebaseapp.com',
  projectId: 'maloxie-forge',
  storageBucket: 'maloxie-forge.firebasestorage.app',
  messagingSenderId: '1065571772481',
  appId: '1:1065571772481:web:c993f533eadbdd7d3c3ec0',
  measurementId: 'G-4X32HN4PHD',
};

const app = initializeApp(firebaseConfig);

export let analytics: Analytics | null = null;
if (typeof window !== 'undefined') {
  void isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics is optional and may be blocked in restricted browsers/frames.
    });
}

function createFirestoreClient(): Firestore {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    return getFirestore(app);
  }
}

function createPersistentAuth(): Auth {
  if (typeof window === 'undefined') {
    return getAuth(app);
  }
  try {
    return initializeAuth(app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    const fallbackAuth = getAuth(app);
    void setPersistence(fallbackAuth, browserLocalPersistence).catch(() => {
      // Keep default persistence if browser blocks local storage.
    });
    return fallbackAuth;
  }
}

export const db = createFirestoreClient();
export const auth = createPersistentAuth();
const googleProvider = new GoogleAuthProvider();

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
  path: string | null,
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

export async function testFirestoreConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration — client is offline.');
      return false;
    }
    return true;
  }
}

export async function signInWithGoogle() {
  googleProvider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, googleProvider);
}

export async function signOutForge() {
  return signOut(auth);
}

export async function ensureUserWorkspace(user: User): Promise<void> {
  const userDocRef = doc(db, 'users', user.uid);
  const privateProfileRef = doc(db, 'users', user.uid, 'private', 'profile');
  const displayName = (user.displayName || user.email?.split('@')[0] || 'Maloxie Member').slice(0, 120);
  const email = (user.email || '').slice(0, 254);

  try {
    const rootSnap = await getDoc(userDocRef);
    if (!rootSnap.exists()) {
      await setDoc(userDocRef, {
        ownerId: user.uid,
        displayName,
        preferredWeightUnit: 'kg',
        bodyUnitSystem: 'metric',
        activeDeloadWeek: false,
        deloadLabel: 'Standard Overload Block',
        bodyGoals: {
          goalTitle: 'Lean Strength & Energy',
          targetWeightKg: 74,
          targetBodyFatPct: 14,
          heightCm: 176,
          targetDate: '2027-03-01',
          targetMeasurementsCm: { waist: 78, chest: 102, arms: 38 },
          showBmiCalculator: true,
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const privSnap = await getDoc(privateProfileRef);
    if (!privSnap.exists() && email) {
      await setDoc(privateProfileRef, {
        ownerId: user.uid,
        email,
        displayName,
        ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 512) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}
