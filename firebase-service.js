import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

const cfg = window.FIREBASE_CONFIG || {};
const collectionName = window.FIREBASE_COLLECTION || "attempts";

const configured = Boolean(
  cfg.apiKey &&
  cfg.projectId &&
  cfg.appId &&
  !String(cfg.apiKey).startsWith("YOUR_") &&
  !String(cfg.projectId).startsWith("YOUR_")
);

let db = null;
let initError = null;

if (configured) {
  try {
    const app = initializeApp(cfg);
    db = getFirestore(app);
  } catch (err) {
    initError = err;
    console.error("Firebase init failed:", err);
  }
}

window.QuizCloud = {
  isConfigured() {
    return configured && Boolean(db);
  },

  getInitError() {
    return initError ? String(initError.message || initError) : null;
  },

  async saveAttempt(attempt) {
    if (!this.isConfigured()) {
      throw new Error("FIREBASE_NOT_CONFIGURED");
    }

    const total = Math.trunc(Number(attempt.total) || 0);
    const correct = Math.max(0, Math.min(total, Math.trunc(Number(attempt.correct) || 0)));
    const minutes = Math.trunc(Number(attempt.minutes) || total);
    const elapsedSec = Math.max(1, Math.min(7200, Math.trunc(Number(attempt.elapsedSec) || 1)));
    const score10 = total > 0 ? Number(((correct / total) * 10).toFixed(2)) : 0;

    // Must match firestore.rules exact allowed keys & types
    const payload = {
      studentName: String(attempt.studentName || "").trim().slice(0, 60),
      studentClass: String(attempt.studentClass || "").trim().slice(0, 30),
      subjectId: String(attempt.subjectId || ""),
      subjectName: String(attempt.subjectName || "").trim().slice(0, 80),
      minutes,
      difficulty: String(attempt.difficulty || "easy"),
      correct,
      total,
      score10,
      elapsedSec,
      dateLabel: String(attempt.date || new Date().toLocaleString("vi-VN")).slice(0, 50),
      createdAt: serverTimestamp()
    };

    const docRef = await addDoc(collection(db, collectionName), payload);
    return docRef.id;
  },

  async fetchAttempts(maxItems = 200) {
    if (!this.isConfigured()) {
      throw new Error("FIREBASE_NOT_CONFIGURED");
    }

    const q = query(
      collection(db, collectionName),
      orderBy("createdAt", "desc"),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => {
      const d = doc.data();
      let dateText = d.dateLabel || "";
      if (!dateText && d.createdAt && typeof d.createdAt.toDate === "function") {
        dateText = d.createdAt.toDate().toLocaleString("vi-VN");
      }
      return {
        id: doc.id,
        studentName: d.studentName || "Ẩn danh",
        studentClass: d.studentClass || "",
        subjectId: d.subjectId || "",
        subjectName: d.subjectName || "",
        minutes: d.minutes || 0,
        difficulty: d.difficulty || "easy",
        correct: d.correct ?? 0,
        total: d.total ?? 0,
        score10: d.score10 ?? 0,
        elapsedSec: d.elapsedSec ?? 0,
        date: dateText,
        createdAtMs:
          d.createdAt && typeof d.createdAt.toMillis === "function"
            ? d.createdAt.toMillis()
            : 0
      };
    });
  }
};

window.dispatchEvent(new CustomEvent("quizcloud:ready"));
