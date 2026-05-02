import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
import { getFirestore, collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, onSnapshot } from "firebase/firestore";

const firebaseConfig = {
  projectId: "test-202605-1a68c",
  appId: "1:498530611775:web:402129e58870717f497e8a",
  storageBucket: "test-202605-1a68c.firebasestorage.app",
  apiKey: "AIzaSyBOGfpjPON55n16ZeYgaacRfeR8dv7Jgxk",
  authDomain: "test-202605-1a68c.firebaseapp.com",
  messagingSenderId: "498530611775",
  measurementId: "G-TDCBRPJNSY",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
