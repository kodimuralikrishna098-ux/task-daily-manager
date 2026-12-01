const DATABASE_NAME = "employee-task-manager";
const STORE_NAME = "plan-evidence";

let databasePromise;

const openDatabase = () => {
  if (!("indexedDB" in window)) {
    return Promise.reject(new Error("This browser does not support persistent evidence uploads."));
  }

  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DATABASE_NAME, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Could not open evidence storage."));
    });
  }

  return databasePromise;
};

export const saveEvidenceFiles = async (planId, files) => {
  const database = await openDatabase();
  const uploadedAt = Date.now();
  const evidence = files.map((file, index) => ({
    id: `${planId}-${uploadedAt}-${index}-${window.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)}`,
    planId,
    name: file.name,
    type: file.type,
    size: file.size,
    uploadedAt,
    blob: file,
  }));
  const transaction = database.transaction(STORE_NAME, "readwrite");

  evidence.forEach((item) => transaction.objectStore(STORE_NAME).put(item));

  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve(
      evidence.map(({ id, name, type, size, uploadedAt: timestamp }) => ({
        id,
        name,
        type,
        size,
        uploadedAt: timestamp,
      }))
    );
    transaction.onerror = () => reject(transaction.error || new Error("Could not save evidence files."));
    transaction.onabort = () => reject(transaction.error || new Error("Evidence upload was cancelled."));
  });
};

export const getEvidenceFile = async (id) => {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE_NAME, "readonly")
      .objectStore(STORE_NAME)
      .get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error("Could not load an evidence file."));
  });
};

export const deleteEvidenceFiles = async (ids) => {
  if (ids.length === 0) {
    return;
  }

  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, "readwrite");
  ids.forEach((id) => transaction.objectStore(STORE_NAME).delete(id));

  return new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("Could not delete evidence files."));
    transaction.onabort = () => reject(transaction.error || new Error("Evidence deletion was cancelled."));
  });
};
