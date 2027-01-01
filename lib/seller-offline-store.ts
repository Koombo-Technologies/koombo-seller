type SellerSnapshot = {
  seller: Record<string, unknown>;
  listings: Record<string, unknown>[];
  savedAt: number;
};

type EncryptedRecord = {
  id: string;
  iv: string;
  ciphertext: string;
  updatedAt: number;
};

export type QueuedSellerReply = {
  conversationId: string;
  text: string;
  clientMutationId: string;
  createdAt: string;
};

export type CachedSellerNotification = {
  _id: string;
  title: string;
  body: string;
  url?: string;
  category?: string;
  createdAt: string;
  readAt?: string | null;
};

const DB_NAME = 'koombo-seller-private-v1';
const STORE_NAME = 'encrypted-records';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open private offline storage.'));
  });
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function encryptionKey(token: string): Promise<CryptoKey> {
  if (!globalThis.crypto?.subtle) throw new Error('Secure offline storage is unavailable.');
  const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function putEncrypted(token: string, id: string, value: unknown): Promise<void> {
  const db = await openDatabase();
  try {
    const key = await encryptionKey(token);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = new TextEncoder().encode(JSON.stringify(value));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
    const record: EncryptedRecord = { id, iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(encrypted)), updatedAt: Date.now() };
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).put(record);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Could not save private offline data.'));
      transaction.onabort = () => reject(transaction.error || new Error('Private offline save was cancelled.'));
    });
  } finally {
    db.close();
  }
}

async function getDecrypted<T>(token: string, id: string): Promise<T | null> {
  const db = await openDatabase();
  try {
    const record = await new Promise<EncryptedRecord | undefined>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve(request.result as EncryptedRecord | undefined);
      request.onerror = () => reject(request.error || new Error('Could not read private offline data.'));
    });
    if (!record) return null;
    const key = await encryptionKey(token);
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(record.iv) }, key, fromBase64(record.ciphertext));
    return JSON.parse(new TextDecoder().decode(plaintext)) as T;
  } catch {
    await deleteRecord(id).catch(() => undefined);
    return null;
  } finally {
    db.close();
  }
}

async function deleteRecord(id: string): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Could not clear offline data.'));
    });
  } finally {
    db.close();
  }
}

function dashboardId(sellerId: string): string {
  return `dashboard:${sellerId}`;
}

function profileQueueId(sellerId: string): string {
  return `profile-queue:${sellerId}`;
}

function replyQueueId(sellerId: string): string {
  return `reply-queue:${sellerId}`;
}

function consentQueueId(sellerId: string): string {
  return `consent-queue:${sellerId}`;
}

function notificationsCacheId(sellerId: string): string {
  return `notifications:${sellerId}`;
}

function notificationReadsQueueId(sellerId: string): string {
  return `notification-reads:${sellerId}`;
}

export function saveSellerDashboardCache(token: string, sellerId: string, seller: Record<string, unknown>, listings: Record<string, unknown>[]): Promise<void> {
  return putEncrypted(token, dashboardId(sellerId), { seller, listings, savedAt: Date.now() } satisfies SellerSnapshot);
}

export function loadSellerDashboardCache(token: string, sellerId: string): Promise<SellerSnapshot | null> {
  return getDecrypted<SellerSnapshot>(token, dashboardId(sellerId));
}

export function saveSellerNotificationsCache(token: string, sellerId: string, notifications: CachedSellerNotification[]): Promise<void> {
  return putEncrypted(token, notificationsCacheId(sellerId), notifications);
}

export function loadSellerNotificationsCache(token: string, sellerId: string): Promise<CachedSellerNotification[] | null> {
  return getDecrypted<CachedSellerNotification[]>(token, notificationsCacheId(sellerId));
}

export async function enqueueNotificationRead(token: string, sellerId: string, notificationId: string): Promise<void> {
  const queued = await getDecrypted<string[]>(token, notificationReadsQueueId(sellerId)) || [];
  if (!queued.includes(notificationId)) queued.push(notificationId);
  await putEncrypted(token, notificationReadsQueueId(sellerId), queued);
}

export function loadQueuedNotificationReads(token: string, sellerId: string): Promise<string[] | null> {
  return getDecrypted<string[]>(token, notificationReadsQueueId(sellerId));
}

export function clearQueuedNotificationReads(sellerId: string): Promise<void> {
  return deleteRecord(notificationReadsQueueId(sellerId));
}

export function saveQueuedSellerProfile(token: string, sellerId: string, payload: Record<string, unknown>): Promise<void> {
  return putEncrypted(token, profileQueueId(sellerId), payload);
}

export function loadQueuedSellerProfile(token: string, sellerId: string): Promise<Record<string, unknown> | null> {
  return getDecrypted<Record<string, unknown>>(token, profileQueueId(sellerId));
}

export function clearQueuedSellerProfile(sellerId: string): Promise<void> {
  return deleteRecord(profileQueueId(sellerId));
}

export async function enqueueSellerReply(token: string, sellerId: string, reply: QueuedSellerReply): Promise<void> {
  const queued = await getDecrypted<QueuedSellerReply[]>(token, replyQueueId(sellerId)) || [];
  if (!queued.some((item) => item.clientMutationId === reply.clientMutationId)) queued.push(reply);
  await putEncrypted(token, replyQueueId(sellerId), queued);
}

export function loadQueuedSellerReplies(token: string, sellerId: string): Promise<QueuedSellerReply[] | null> {
  return getDecrypted<QueuedSellerReply[]>(token, replyQueueId(sellerId));
}

export async function removeQueuedSellerReply(token: string, sellerId: string, clientMutationId: string): Promise<void> {
  const queued = await getDecrypted<QueuedSellerReply[]>(token, replyQueueId(sellerId)) || [];
  const remaining = queued.filter((item) => item.clientMutationId !== clientMutationId);
  if (remaining.length) await putEncrypted(token, replyQueueId(sellerId), remaining);
  else await deleteRecord(replyQueueId(sellerId));
}

export function saveQueuedMessagingConsent(token: string, sellerId: string, consent: 'enabled' | 'disabled'): Promise<void> {
  return putEncrypted(token, consentQueueId(sellerId), consent);
}

export function loadQueuedMessagingConsent(token: string, sellerId: string): Promise<'enabled' | 'disabled' | null> {
  return getDecrypted<'enabled' | 'disabled'>(token, consentQueueId(sellerId));
}

export function clearQueuedMessagingConsent(sellerId: string): Promise<void> {
  return deleteRecord(consentQueueId(sellerId));
}

export function clearSellerOfflineData(sellerId: string): Promise<void> {
  return Promise.all([
    deleteRecord(dashboardId(sellerId)),
    deleteRecord(profileQueueId(sellerId)),
    deleteRecord(replyQueueId(sellerId)),
    deleteRecord(consentQueueId(sellerId)),
    deleteRecord(notificationsCacheId(sellerId)),
    deleteRecord(notificationReadsQueueId(sellerId)),
  ]).then(() => undefined);
}
