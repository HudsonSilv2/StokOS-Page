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

const state = {
  inventory: [],
  currentUser: null,
  unsubscribeSnapshot: null,
  productToDelete: null,
  useLocalMode: false,
  db: null,
  auth: null,
  appId: "stokos-app",
};

const listeners = {
  onInventoryChange: [],
  onAuthChange: [],
};

function emit(eventName, payload) {
  listeners[eventName].forEach((callback) => callback(payload));
}

export function subscribe(eventName, callback) {
  if (!listeners[eventName]) return;
  listeners[eventName].push(callback);
}

export function getState() {
  return state;
}

export function getInventory() {
  return state.inventory;
}

export function getProductById(id) {
  return state.inventory.find((item) => item.id === id);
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

function loadLocalInventory() {
  const data = localStorage.getItem("stokos_inventory");
  state.inventory = data ? JSON.parse(data) : [];
  state.inventory.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  emit("onInventoryChange", state.inventory);
}

function saveLocalInventory() {
  localStorage.setItem("stokos_inventory", JSON.stringify(state.inventory));
  emit("onInventoryChange", state.inventory);
}

function setupRealtimeListener() {
  if (!state.currentUser || !state.db) return;

  const collectionPath = `artifacts/${state.appId}/users/${state.currentUser.uid}/inventory`;
  const inventoryRef = collection(state.db, collectionPath);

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

export async function initAuth() {
  try {
    const hasInjectedConfig =
      typeof __firebase_config !== "undefined" && __firebase_config;

    if (!hasInjectedConfig) {
      console.warn("Firebase não configurado. Rodando em modo local.");
      state.useLocalMode = true;
      loadLocalInventory();
      emit("onAuthChange", null);
      return;
    }

    const firebaseConfig = JSON.parse(__firebase_config);
    const app = initializeApp(firebaseConfig);

    state.auth = getAuth(app);
    state.db = getFirestore(app);
    state.appId = typeof __app_id !== "undefined" ? __app_id : "stokos-app";

    if (typeof __initial_auth_token !== "undefined" && __initial_auth_token) {
      await signInWithCustomToken(state.auth, __initial_auth_token);
    } else {
      await signInAnonymously(state.auth);
    }

    onAuthStateChanged(state.auth, (user) => {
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
  } catch (error) {
    console.error("Erro ao iniciar Firebase. Rodando em modo local.", error);
    state.useLocalMode = true;
    loadLocalInventory();
    emit("onAuthChange", null);
  }
}

export async function saveProduct(productData, id = "") {
  const docId =
    id || Date.now().toString(36) + Math.random().toString(36).slice(2);

  const existing = id ? getProductById(id) : null;

  const product = {
    ...productData,
    id: docId,
    updatedAt: Date.now(),
    createdAt: existing ? existing.createdAt : Date.now(),
  };

  if (state.useLocalMode) {
    const index = state.inventory.findIndex((item) => item.id === docId);

    if (index >= 0) {
      state.inventory[index] = product;
    } else {
      state.inventory.unshift(product);
    }

    saveLocalInventory();
    return;
  }

  if (!state.currentUser || !state.db) return;

  try {
    const docRef = doc(
      state.db,
      `artifacts/${state.appId}/users/${state.currentUser.uid}/inventory`,
      docId
    );
    await setDoc(docRef, product);
  } catch (error) {
    console.error("Erro ao salvar produto no banco:", error);
  }
}

export async function removeProduct(id) {
  if (state.useLocalMode) {
    state.inventory = state.inventory.filter((item) => item.id !== id);
    saveLocalInventory();
    return;
  }

  if (!state.currentUser || !state.db || !id) return;

  try {
    const docRef = doc(
      state.db,
      `artifacts/${state.appId}/users/${state.currentUser.uid}/inventory`,
      id
    );
    await deleteDoc(docRef);
  } catch (error) {
    console.error("Erro ao excluir produto no banco:", error);
  }
}