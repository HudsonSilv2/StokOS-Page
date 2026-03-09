import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  signInWithCustomToken,
  signInAnonymously,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig =
  typeof __firebase_config !== "undefined" ? JSON.parse(__firebase_config) : {};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== "undefined" ? __app_id : "stokos-app";

const state = {
  inventory: [],
  currentUser: null,
  unsubscribeSnapshot: null,
  productToDelete: null,
};

const listeners = {
  onInventoryChange: [],
  onAuthChange: [],
};

function emit(eventName, payload) {
  listeners[eventName].forEach((callback) => callback(payload));
}

export function getState() {
  return state;
}

export async function initAuth() {
  try {
    if (typeof __initial_auth_token !== "undefined" && __initial_auth_token) {
      await signInWithCustomToken(auth, __initial_auth_token);
    } else {
      await signInAnonymously(auth);
    }
  } catch (error) {
    console.error("Erro na autenticação:", error);
  }

  onAuthStateChanged(auth, (user) => {
    state.currentUser = user;
    emit("onAuthChange", user);

    if (user) {
      setupRealtimeListener();
    } else {
      if (state.unsubscribeSnapshot) state.unsubscribeSnapshot();
      state.inventory = [];
      emit("onInventoryChange", state.inventory);
    }
  });
}

function setupRealtimeListener() {
  if (!state.currentUser) return;

  const collectionPath = `artifacts/${appId}/users/${state.currentUser.uid}/inventory`;
  const inventoryRef = collection(db, collectionPath);

  if (state.unsubscribeSnapshot) state.unsubscribeSnapshot();

  state.unsubscribeSnapshot = onSnapshot(
    inventoryRef,
    (snapshot) => {
      state.inventory = [];

      snapshot.forEach((docItem) => {
        state.inventory.push({ id: docItem.id, ...docItem.data() });
      });

      state.inventory.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      emit("onInventoryChange", state.inventory);
    },
    (error) => {
      console.error("Erro ao buscar inventário:", error);
    }
  );
}

export function subscribe(eventName, callback) {
  if (!listeners[eventName]) return;
  listeners[eventName].push(callback);
}

export function getInventory() {
  return state.inventory;
}

export function getProductById(id) {
  return state.inventory.find((item) => item.id === id);
}

export async function saveProduct(productData, id = "") {
  if (!state.currentUser) return;

  const docId =
    id || Date.now().toString(36) + Math.random().toString(36).slice(2);

  const existing = id ? getProductById(id) : null;

  const product = {
    ...productData,
    updatedAt: Date.now(),
    createdAt: existing ? existing.createdAt : Date.now(),
  };

  try {
    const docRef = doc(
      db,
      `artifacts/${appId}/users/${state.currentUser.uid}/inventory`,
      docId
    );
    await setDoc(docRef, product);
  } catch (error) {
    console.error("Erro ao salvar produto no banco:", error);
  }
}

export async function removeProduct(id) {
  if (!state.currentUser || !id) return;

  try {
    const docRef = doc(
      db,
      `artifacts/${appId}/users/${state.currentUser.uid}/inventory`,
      id
    );
    await deleteDoc(docRef);
  } catch (error) {
    console.error("Erro ao excluir produto no banco:", error);
  }
}

export function setProductToDelete(id) {
  state.productToDelete = id;
}

export function getProductToDelete() {
  return state.productToDelete;
}

export function clearProductToDelete() {
  state.productToDelete = null;
}