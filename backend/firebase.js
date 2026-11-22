const admin = require('firebase-admin');
require('dotenv').config();

const firebaseProjectId = process.env.FIREBASE_PROJECT_ID;
const firebaseClientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const firebasePrivateKey = process.env.FIREBASE_PRIVATE_KEY 
  ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') 
  : null;

let db;

try {
  if (firebaseProjectId && firebaseClientEmail && firebasePrivateKey) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: firebaseProjectId,
        clientEmail: firebaseClientEmail,
        privateKey: firebasePrivateKey,
      })
    });
    console.log("[+] Firebase Admin SDK connected successfully.");
  } else {
    console.warn("[!] Firebase variables missing. Falling back to local in-memory DB.");
    db = createMockDb();
  }
} catch (error) {
  console.error("[x] Firebase initialization error:", error.message);
  db = createMockDb();
}

if (!db) {
  db = admin.firestore();
}

function createMockDb() {
  const localCache = new Map();
  console.log("[+] In-memory database initialization complete.");
  
  return {
    collection: (colName) => ({
      doc: (docId = Math.random().toString(36).substring(7)) => ({
        set: async (data) => {
          localCache.set(`${colName}/${docId}`, data);
          return { id: docId, ...data };
        },
        get: async () => {
          const val = localCache.get(`${colName}/${docId}`);
          return {
            exists: !!val,
            data: () => val
          };
        },
        delete: async () => {
          localCache.delete(`${colName}/${docId}`);
          return true;
        }
      }),
      add: async (data) => {
        const id = Math.random().toString(36).substring(7);
        localCache.set(`${colName}/${id}`, { id, ...data, createdAt: new Date() });
        return { id };
      },
      get: async () => {
        const results = [];
        localCache.forEach((v, k) => {
          if (k.startsWith(`${colName}/`)) results.push({ id: v.id, data: () => v });
        });
        return {
          docs: results
        };
      }
    })
  };
}

module.exports = db;
