export const STORES = {
    rows: 'match_rows',
    details: 'match_details',
    scopes: 'sync_scopes',
    players: 'players',
    kv: 'kv',
} as const;

const DB_NAME = 'apextrace-web';
const DB_VERSION = 1;

let connection: Promise<IDBDatabase> | undefined;

export function openDb(): Promise<IDBDatabase> {
    connection ??= new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
            const db = request.result;
            const keyPath = ['uid', 'matchId'];
            db.createObjectStore(STORES.rows, { keyPath }).createIndex('startTime', ['uid', 'startTime']);
            db.createObjectStore(STORES.details, { keyPath });
            db.createObjectStore(STORES.scopes, { keyPath: ['uid', 'scope'] });
            db.createObjectStore(STORES.players, { keyPath: 'uid' }).createIndex('openedAt', 'openedAt');
            db.createObjectStore(STORES.kv);
        };
        request.onsuccess = () => {
            const db = request.result;
            db.onversionchange = () => {
                connection = undefined;
                db.close();
            };
            db.onclose = () => { connection = undefined; };
            resolve(db);
        };
        request.onerror = () => {
            connection = undefined;
            reject(request.error);
        };
    });
    return connection;
}

export function resultOf<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

export function committed(tx: IDBTransaction): Promise<void> {
    return new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    });
}

export async function readValue<T>(store: string, key: IDBValidKey): Promise<T | undefined> {
    const db = await openDb();
    return resultOf<T | undefined>(db.transaction(store).objectStore(store).get(key));
}

export async function writeValue(store: string, value: unknown, key?: IDBValidKey): Promise<void> {
    const db = await openDb();
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value, key);
    await committed(tx);
}
