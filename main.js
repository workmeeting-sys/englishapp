import { auth, db, googleProvider } from './firebase-config.js';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, updateDoc, deleteDoc, doc, query, onSnapshot } from 'firebase/firestore';

// DOM Elements
const loginSection = document.getElementById('login-section');
const dashboardSection = document.getElementById('dashboard-section');
const loginBtn = document.getElementById('login-btn');
const logoutBtn = document.getElementById('logout-btn');

const userAvatar = document.getElementById('user-avatar');
const userName = document.getElementById('user-name');

const addWordForm = document.getElementById('add-word-form');
const wordInput = document.getElementById('word-input');
const meaningInput = document.getElementById('meaning-input');

const wordsList = document.getElementById('words-list');

// Edit Modal
const editModal = document.getElementById('edit-modal');
const editWordForm = document.getElementById('edit-word-form');
const editIdInput = document.getElementById('edit-id-input');
const editWordInput = document.getElementById('edit-word-input');
const editMeaningInput = document.getElementById('edit-meaning-input');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

let currentUser = null;
let unsubscribeSnapshot = null;

// Handle Auth State
onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUser = user;
    userAvatar.src = user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`;
    userName.textContent = `Hello, ${user.displayName || 'User'}!`;
    
    loginSection.classList.add('hidden');
    loginSection.classList.remove('active');
    dashboardSection.classList.remove('hidden');
    
    loadWords(user.uid);
  } else {
    currentUser = null;
    loginSection.classList.remove('hidden');
    loginSection.classList.add('active');
    dashboardSection.classList.add('hidden');
    wordsList.innerHTML = '';
    
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  }
});

// Login
loginBtn.addEventListener('click', async () => {
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (error) {
    console.error("Error signing in: ", error);
    alert("Failed to sign in. Please try again.");
  }
});

// Logout
logoutBtn.addEventListener('click', async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Error signing out: ", error);
  }
});

// Load Words Real-time
function loadWords(userId) {
  const q = query(collection(db, `users/${userId}/words`));
  
  unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
    wordsList.innerHTML = '';
    
    if (snapshot.empty) {
      wordsList.innerHTML = '<p style="grid-column: 1/-1; color: var(--text-secondary); text-align: center;">Your vocabulary list is empty. Add some words above!</p>';
      return;
    }

    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const id = docSnap.id;
      
      const card = document.createElement('div');
      card.className = 'word-card';
      
      card.innerHTML = `
        <h4>${escapeHTML(data.word)}</h4>
        <p>${escapeHTML(data.meaning)}</p>
        <div class="card-actions">
          <button class="secondary-btn edit-btn" data-id="${id}" data-word="${escapeHTML(data.word)}" data-meaning="${escapeHTML(data.meaning)}">Edit</button>
          <button class="danger-btn delete-btn" data-id="${id}">Delete</button>
        </div>
      `;
      
      wordsList.appendChild(card);
    });

    // Attach event listeners for dynamically created buttons
    document.querySelectorAll('.edit-btn').forEach(btn => {
      btn.addEventListener('click', openEditModal);
    });
    
    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', deleteWord);
    });
  }, (error) => {
    console.error("Error getting words: ", error);
    alert("Failed to load your vocabulary.");
  });
}

// Add Word
addWordForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  if (!currentUser) return;
  
  const word = wordInput.value.trim();
  const meaning = meaningInput.value.trim();
  
  if (!word || !meaning) return;
  
  const submitBtn = document.getElementById('submit-word-btn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';
  
  try {
    await addDoc(collection(db, `users/${currentUser.uid}/words`), {
      word,
      meaning,
      createdAt: new Date().toISOString()
    });
    
    wordInput.value = '';
    meaningInput.value = '';
  } catch (error) {
    console.error("Error adding word: ", error);
    alert("Failed to add word.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save Word';
  }
});

// Delete Word
async function deleteWord(e) {
  if (!currentUser) return;
  
  const id = e.target.getAttribute('data-id');
  if (!id) return;
  
  if (confirm("Are you sure you want to delete this word?")) {
    try {
      await deleteDoc(doc(db, `users/${currentUser.uid}/words`, id));
    } catch (error) {
      console.error("Error deleting word: ", error);
      alert("Failed to delete word.");
    }
  }
}

// Open Edit Modal
function openEditModal(e) {
  const btn = e.target;
  const id = btn.getAttribute('data-id');
  const word = btn.getAttribute('data-word');
  const meaning = btn.getAttribute('data-meaning');
  
  editIdInput.value = id;
  editWordInput.value = word;
  editMeaningInput.value = meaning;
  
  editModal.classList.remove('hidden');
}

// Close Edit Modal
cancelEditBtn.addEventListener('click', () => {
  editModal.classList.add('hidden');
});

// Update Word
editWordForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  if (!currentUser) return;
  
  const id = editIdInput.value;
  const word = editWordInput.value.trim();
  const meaning = editMeaningInput.value.trim();
  
  if (!id || !word || !meaning) return;
  
  try {
    await updateDoc(doc(db, `users/${currentUser.uid}/words`, id), {
      word,
      meaning,
      updatedAt: new Date().toISOString()
    });
    
    editModal.classList.add('hidden');
  } catch (error) {
    console.error("Error updating word: ", error);
    alert("Failed to update word.");
  }
});

// Basic XSS protection
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
  );
}
