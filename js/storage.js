// === localStorage ===

// Збереження в localStorage
function saveToLocalStorage(items) {
  try {
    localStorage.setItem('conversionHistory', JSON.stringify(items));
  } catch (e) {
    console.error('Помилка збереження в localStorage:', e);
  }
}

// Завантаження з localStorage
function loadFromLocalStorage() {
  try {
    const data = localStorage.getItem('conversionHistory');
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Помилка читання localStorage:', e);
    return [];
  }
}

// === IndexedDB ===

const DB_NAME = 'ConverterDB';
const DB_VERSION = 1;
const STORE_NAME = 'history';

// Відкриття бази даних
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
        console.log('Object store "history" створено');
      }
    };

    request.onsuccess = (event) => {
      resolve(event.target.result);
    };

    request.onerror = (event) => {
      reject(new Error('Помилка відкриття IndexedDB: ' + event.target.error));
    };
  });
}

// Додати запис (CRUD - Create)
async function addItem(record) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(record);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Отримати всі записи (CRUD - Read)
async function getAllItems() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Видалити запис (CRUD - Delete)
async function deleteItem(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

// Одноразова міграція з localStorage в IndexedDB
async function migrateFromLocalStorage() {
  try {
    const migrated = localStorage.getItem('indexedDB_migrated');
    if (migrated) return;

    const items = loadFromLocalStorage();
    if (items.length > 0) {
      for (const item of items) {
        const record = { ...item };
        delete record.id; // autoIncrement створить новий id
        await addItem(record);
      }
      console.log(`Мігровано ${items.length} записів з localStorage в IndexedDB`);
    }
    localStorage.setItem('indexedDB_migrated', 'true');
  } catch (e) {
    console.error('Помилка міграції:', e);
  }
}
