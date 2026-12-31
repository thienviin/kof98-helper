export interface FirebaseWebConfig {
  apiKey: string;
  authDomain?: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

const RUNTIME_CONFIG_KEY = 'kof98_helper_firebase_cfg_v1';

export function getEnvFirebaseConfig(): FirebaseWebConfig | null {
  const apiKey = (import.meta.env.VITE_FIREBASE_API_KEY || '').trim();
  const projectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID || '').trim();
  if (!apiKey || !projectId) return null;
  return {
    apiKey,
    authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`).trim(),
    projectId,
    storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '').trim() || undefined,
    messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim() || undefined,
    appId: (import.meta.env.VITE_FIREBASE_APP_ID || '').trim() || undefined,
  };
}

export function getSavedRuntimeFirebaseConfig(): FirebaseWebConfig | null {
  try {
    const raw = localStorage.getItem(RUNTIME_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FirebaseWebConfig>;
    if (!parsed?.apiKey || !parsed?.projectId) return null;
    return {
      apiKey: String(parsed.apiKey).trim(),
      authDomain: parsed.authDomain ? String(parsed.authDomain).trim() : `${parsed.projectId}.firebaseapp.com`,
      projectId: String(parsed.projectId).trim(),
      storageBucket: parsed.storageBucket ? String(parsed.storageBucket).trim() : undefined,
      messagingSenderId: parsed.messagingSenderId ? String(parsed.messagingSenderId).trim() : undefined,
      appId: parsed.appId ? String(parsed.appId).trim() : undefined,
    };
  } catch {
    return null;
  }
}

export function saveRuntimeFirebaseConfig(cfg: FirebaseWebConfig | null): void {
  try {
    if (!cfg) {
      localStorage.removeItem(RUNTIME_CONFIG_KEY);
      return;
    }
    localStorage.setItem(RUNTIME_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    /* ignore storage quota */
  }
}

export function getActiveFirebaseConfig(): {
  config: FirebaseWebConfig | null;
  source: 'env' | 'local' | 'none';
} {
  const local = getSavedRuntimeFirebaseConfig();
  if (local) return { config: local, source: 'local' };
  const env = getEnvFirebaseConfig();
  if (env) return { config: env, source: 'env' };
  return { config: null, source: 'none' };
}

/**
 * Hỗ trợ dán trực tiếp JSON hoặc đoạn object `const firebaseConfig = { ... };`
 * copy từ Firebase Console.
 */
export function parseFirebaseConfigInput(rawInput: string): FirebaseWebConfig {
  const text = rawInput.trim();
  if (!text) throw new Error('Vui lòng dán cấu hình firebaseConfig.');

  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  const body = start !== -1 && end > start ? text.slice(start, end + 1) : text;

  // Chuẩn hóa JS object literal sang JSON hợp lệ
  const jsonLike = body
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:/g, '$1"$2":')
    .replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, '"$1"')
    .replace(/,\s*([}\]])/g, '$1');

  let parsed: Partial<FirebaseWebConfig>;
  try {
    parsed = JSON.parse(jsonLike) as Partial<FirebaseWebConfig>;
  } catch {
    throw new Error('Không đọc được firebaseConfig. Hãy dán đúng khối { apiKey: ..., projectId: ... }.');
  }

  if (!parsed.apiKey || !parsed.projectId) {
    throw new Error('Thiếu apiKey hoặc projectId trong firebaseConfig.');
  }

  return {
    apiKey: String(parsed.apiKey).trim(),
    authDomain: parsed.authDomain
      ? String(parsed.authDomain).trim()
      : `${String(parsed.projectId).trim()}.firebaseapp.com`,
    projectId: String(parsed.projectId).trim(),
    storageBucket: parsed.storageBucket ? String(parsed.storageBucket).trim() : undefined,
    messagingSenderId: parsed.messagingSenderId ? String(parsed.messagingSenderId).trim() : undefined,
    appId: parsed.appId ? String(parsed.appId).trim() : undefined,
  };
}
