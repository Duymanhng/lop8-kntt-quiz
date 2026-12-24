const STORAGE_KEY = "lop8_kntt_quiz_v1";

window.SUBJECT_BANKS = window.SUBJECT_BANKS || {};

const DIFFICULTIES = [
  { id: "easy", label: "Dễ", desc: "Nhận biết kiến thức SGK" },
  { id: "medium", label: "Vừa", desc: "Thông hiểu & áp dụng cơ bản" },
  { id: "hard", label: "Khá", desc: "Vận dụng & suy luận" }
];

const DURATIONS = [
  { minutes: 10, count: 10, label: "10 phút", desc: "10 câu nhanh" },
  { minutes: 15, count: 15, label: "15 phút", desc: "15 câu kiểm tra" },
  { minutes: 30, count: 30, label: "30 phút", desc: "30 câu tổng hợp HK1" }
];

const state = {
  view: "home", // home | setup | quiz | result | history
  selectedSubjectId: null,
  selectedMinutes: 15,
  selectedDifficulty: "easy",
  // Active quiz session
  quizQuestions: [],
  quizAnswers: {},
  currentIndex: 0,
  secondsLeft: 0,
  startedAt: 0,
  timerId: null,
  // Result filter
  resultFilter: "all", // all | wrong
  // Persisted
  history: [],
  theme: "light",
  studentName: "",
  studentClass: "",
  // Setup validation
  setupError: "",
  // Cloud sync status for latest result
  cloudSaveStatus: "idle", // idle | saving | saved | unconfigured | error
  cloudSaveMessage: "",
  // History view state
  historyTab: "cloud", // cloud | local
  historySubjectFilter: "all",
  historySearch: "",
  cloudHistory: [],
  cloudLoading: false,
  cloudError: ""
};

function getSubjects() {
  const order = ["toan", "van", "khtn", "hoa", "sinh", "lsdl", "anh", "tin", "congnghe", "gdcd"];
  return order
    .map(id => window.SUBJECT_BANKS[id])
    .filter(Boolean);
}

function getSubject(id) {
  return window.SUBJECT_BANKS[id] || null;
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved) return;
    if (Array.isArray(saved.history)) state.history = saved.history;
    if (typeof saved.studentName === "string") state.studentName = saved.studentName;
    if (typeof saved.studentClass === "string") state.studentClass = saved.studentClass;
    if (saved.theme === "dark") {
      state.theme = "dark";
      document.documentElement.setAttribute("data-theme", "dark");
    }
  } catch (_) {}
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      history: state.history.slice(0, 60),
      theme: state.theme,
      studentName: state.studentName,
      studentClass: state.studentClass
    }));
  } catch (_) {}
}

function getCloudClient() {
  return window.QuizCloud || null;
}

function isCloudConfigured() {
  const cloud = getCloudClient();
  return Boolean(cloud && cloud.isConfigured());
}

function formatDuration(sec) {
  const s = Math.max(1, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m === 0) return `${rem} giây`;
  return `${m}p${String(rem).padStart(2, "0")}s`;
}

function scoreTierClass(score) {
  const n = Number(score) || 0;
  return n >= 8 ? "good" : n >= 5 ? "mid" : "low";
}

async function loadCloudHistory() {
  const cloud = getCloudClient();
  if (!cloud || !cloud.isConfigured()) {
    state.cloudLoading = false;
    state.cloudError = "";
    state.cloudHistory = [];
    if (state.view === "history") render();
    return;
  }

  state.cloudLoading = true;
  state.cloudError = "";
  if (state.view === "history") render();

  try {
    state.cloudHistory = await cloud.fetchAttempts(200);
  } catch (err) {
    console.error("Failed to fetch cloud history:", err);
    state.cloudError = "Không tải được lịch sử từ Firebase. Vui lòng kiểm tra kết nối mạng hoặc quy tắc bảo mật Firestore.";
  } finally {
    state.cloudLoading = false;
    if (state.view === "history") render();
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function formatTime(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function diffMeta(id) {
  return DIFFICULTIES.find(d => d.id === id) || DIFFICULTIES[0];
}

function buildQuizPool(subject, targetCount, difficulty) {
  const byDiff = {
    easy: shuffle(subject.questions.filter(q => q.level === "easy")),
    medium: shuffle(subject.questions.filter(q => q.level === "medium")),
    hard: shuffle(subject.questions.filter(q => q.level === "hard"))
  };

  let priority = [];
  if (difficulty === "easy") priority = ["easy", "medium", "hard"];
  else if (difficulty === "medium") priority = ["medium", "easy", "hard"];
  else priority = ["hard", "medium", "easy"];

  const picked = [];
  const breakdown = { easy: 0, medium: 0, hard: 0 };

  for (const lvl of priority) {
    for (const q of byDiff[lvl]) {
      if (picked.length >= targetCount) break;
      picked.push(q);
      breakdown[lvl]++;
    }
  }

  // Shuffle options while tracking correct index
  const letters = ["A", "B", "C", "D"];
  const prepared = picked.map((q, idx) => {
    const tagged = q.options.map((text, i) => ({
      text,
      isCorrect: i === q.answer
    }));
    const shuffledOpts = shuffle(tagged);
    return {
      order: idx + 1,
      level: q.level,
      topic: q.topic,
      question: q.question,
      options: shuffledOpts.map((o, i) => ({ key: letters[i], text: o.text })),
      correctKey: letters[shuffledOpts.findIndex(o => o.isCorrect)],
      explanation: q.explanation
    };
  });

  return { questions: prepared, breakdown };
}

function stopTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function startTimer() {
  stopTimer();
  state.timerId = setInterval(() => {
    if (state.view !== "quiz") {
      stopTimer();
      return;
    }
    state.secondsLeft--;
    const el = document.getElementById("quiz-timer");
    if (el) {
      el.textContent = `⏱ ${formatTime(state.secondsLeft)}`;
      el.classList.toggle("urgent", state.secondsLeft <= 60);
    }
    if (state.secondsLeft <= 0) {
      finishQuiz();
    }
  }, 1000);
}

function startQuiz() {
  const subject = getSubject(state.selectedSubjectId);
  if (!subject) return;
  const dur = DURATIONS.find(d => d.minutes === state.selectedMinutes) || DURATIONS[1];
  const { questions } = buildQuizPool(subject, dur.count, state.selectedDifficulty);

  state.quizQuestions = questions;
  state.quizAnswers = {};
  state.currentIndex = 0;
  state.secondsLeft = dur.minutes * 60;
  state.startedAt = Date.now();
  state.resultFilter = "all";
  state.cloudSaveStatus = "idle";
  state.cloudSaveMessage = "";
  state.view = "quiz";
  startTimer();
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function finishQuiz() {
  stopTimer();
  const subject = getSubject(state.selectedSubjectId);
  const total = state.quizQuestions.length;
  let correct = 0;
  state.quizQuestions.forEach((q, idx) => {
    if (state.quizAnswers[idx] === q.correctKey) correct++;
  });
  const score10 = total > 0 ? Number(((correct / total) * 10).toFixed(2)) : 0;
  const elapsedSec = Math.max(1, Math.min(7200, Math.round((Date.now() - state.startedAt) / 1000)));
  const entry = {
    id: Date.now(),
    studentName: (state.studentName || "").trim() || "Ẩn danh",
    studentClass: (state.studentClass || "").trim(),
    subjectId: subject.id,
    subjectName: subject.name,
    minutes: state.selectedMinutes,
    difficulty: state.selectedDifficulty,
    correct,
    total,
    score10,
    elapsedSec,
    date: new Date().toLocaleString("vi-VN")
  };

  state.history.unshift(entry);
  saveState();

  const cloud = getCloudClient();
  if (cloud && cloud.isConfigured()) {
    state.cloudSaveStatus = "saving";
    state.cloudSaveMessage = "Đang lưu lịch sử bài làm lên Firebase...";
    cloud.saveAttempt(entry)
      .then(() => {
        state.cloudSaveStatus = "saved";
        state.cloudSaveMessage = "Đã lưu lịch sử bài làm lên Firebase";
        if (state.view === "result") render();
      })
      .catch(err => {
        console.error("Failed to save attempt to Firebase:", err);
        state.cloudSaveStatus = "error";
        state.cloudSaveMessage = "Đã lưu trên máy này, nhưng chưa gửi được lên Firebase.";
        if (state.view === "result") render();
      });
  } else {
    state.cloudSaveStatus = "unconfigured";
    state.cloudSaveMessage = "Đã lưu trên máy này (chưa liên kết cấu hình Firebase).";
  }

  state.view = "result";
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function syncThemeBtn() {
  const btn = document.getElementById("btn-theme");
  btn.textContent = state.theme === "dark" ? "☀ Sáng" : "🌙 Tối";
}

function renderHome(root) {
  const subjects = getSubjects();
  const cardsHtml = subjects.map(s => {
    const best = state.history
      .filter(h => h.subjectId === s.id)
      .reduce((m, h) => Math.max(m, h.score10), -1);
    const bestText = best >= 0 ? `Cao nhất: ${best}/10` : `${s.questions.length} câu hỏi`;

    return `
      <button class="subject-card" data-subject="${s.id}" type="button"
        style="--accent:${s.color};--accent-soft:${s.colorSoft};">
        <span class="subject-icon">${s.icon}</span>
        <h2>${escapeHtml(s.name)}</h2>
        <p>${escapeHtml(s.subtitle)}</p>
        <div class="subject-meta">
          <span>${bestText}</span>
          <span>Ôn tập →</span>
        </div>
      </button>`;
  }).join("");

  root.innerHTML = `
    <div class="hero">
      <h1>Chọn môn học để bắt đầu ôn tập</h1>
      <p>Kiến thức Học kì 1 Lớp 8 • SGK Kết nối tri thức với cuộc sống • Đề 10 / 15 / 30 phút • 3 mức độ Dễ, Vừa, Khá</p>
    </div>
    <div class="subjects-grid">${cardsHtml}</div>
  `;

  root.querySelectorAll("[data-subject]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.selectedSubjectId = btn.dataset.subject;
      state.view = "setup";
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

function renderSetup(root) {
  const subject = getSubject(state.selectedSubjectId);
  if (!subject) {
    state.view = "home";
    renderHome(root);
    return;
  }

  const durObj = DURATIONS.find(d => d.minutes === state.selectedMinutes) || DURATIONS[1];
  const easyC = subject.questions.filter(q => q.level === "easy").length;
  const medC = subject.questions.filter(q => q.level === "medium").length;
  const hardC = subject.questions.filter(q => q.level === "hard").length;

  let mixNote = "";
  if (durObj.count === 10) {
    mixNote = `Toàn bộ 10 câu ở mức <strong>${diffMeta(state.selectedDifficulty).label}</strong>.`;
  } else if (durObj.count === 15) {
    mixNote = `Ưu tiên tối đa câu <strong>${diffMeta(state.selectedDifficulty).label}</strong>, phần còn lại bổ sung mức liền kề.`;
  } else {
    mixNote = `Đủ 30 câu tổng hợp HK1 (Dễ ${easyC} • Vừa ${medC} • Khá ${hardC}), ưu tiên mức <strong>${diffMeta(state.selectedDifficulty).label}</strong> lên đầu.`;
  }

  const durHtml = DURATIONS.map(d => `
    <button class="choice-card ${state.selectedMinutes === d.minutes ? "active" : ""}" data-min="${d.minutes}" type="button">
      <div class="choice-title">⏱ ${d.label}</div>
      <div class="choice-sub">${d.desc}</div>
    </button>
  `).join("");

  const diffHtml = DIFFICULTIES.map(d => `
    <button class="choice-card diff-${d.id} ${state.selectedDifficulty === d.id ? "active" : ""}" data-diff="${d.id}" type="button">
      <div class="choice-title">${d.label}</div>
      <div class="choice-sub">${d.desc}</div>
    </button>
  `).join("");

  root.innerHTML = `
    <div class="setup-wrap">
      <button class="back-btn" id="btn-back-home" type="button">← Chọn môn khác</button>
      <div class="card">
        <div class="setup-header">
          <span class="subject-icon" style="--accent-soft:${subject.colorSoft};">${subject.icon}</span>
          <div>
            <h1>${escapeHtml(subject.name)}</h1>
            <p>${escapeHtml(subject.subtitle)}</p>
          </div>
        </div>

        <div class="step-label">1. Nhập thông tin người làm bài</div>
        <div class="student-grid">
          <div class="field-group">
            <label class="field-label" for="input-student-name">Họ và tên <span class="field-required">*</span></label>
            <input class="text-input" id="input-student-name" type="text" maxlength="60" placeholder="Ví dụ: Nguyễn Văn An" value="${escapeHtml(state.studentName)}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="input-student-class">Lớp (tùy chọn)</label>
            <input class="text-input" id="input-student-class" type="text" maxlength="30" placeholder="Ví dụ: 8A1" value="${escapeHtml(state.studentClass)}" />
          </div>
        </div>
        ${state.setupError ? `<div class="form-error">${escapeHtml(state.setupError)}</div>` : ""}

        <div class="step-label">2. Chọn thời lượng bài quiz</div>
        <div class="choice-grid">${durHtml}</div>

        <div class="step-label">3. Chọn phân bậc độ khó</div>
        <div class="choice-grid">${diffHtml}</div>

        <div class="setup-summary">
          <span>${mixNote}</span>
          <strong>${durObj.count} câu / ${durObj.minutes} phút</strong>
        </div>

        <div class="setup-actions">
          <button class="btn btn-primary btn-lg" id="btn-start-quiz" type="button">Bắt đầu làm bài →</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById("btn-back-home").addEventListener("click", () => {
    state.setupError = "";
    state.view = "home";
    render();
  });

  const nameInput = document.getElementById("input-student-name");
  const classInput = document.getElementById("input-student-class");

  nameInput.addEventListener("input", () => {
    state.studentName = nameInput.value;
    if (state.setupError && nameInput.value.trim()) {
      state.setupError = "";
      const errEl = root.querySelector(".form-error");
      if (errEl) errEl.remove();
    }
    saveState();
  });

  classInput.addEventListener("input", () => {
    state.studentClass = classInput.value;
    saveState();
  });

  root.querySelectorAll("[data-min]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.selectedMinutes = Number(btn.dataset.min);
      render();
    });
  });

  root.querySelectorAll("[data-diff]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.selectedDifficulty = btn.dataset.diff;
      render();
    });
  });

  document.getElementById("btn-start-quiz").addEventListener("click", () => {
    const trimmedName = (state.studentName || "").trim();
    if (!trimmedName) {
      state.setupError = "Vui lòng nhập Họ và tên trước khi bắt đầu để lưu lịch sử làm bài nhé!";
      render();
      const input = document.getElementById("input-student-name");
      if (input) input.focus();
      return;
    }
    state.studentName = trimmedName;
    state.studentClass = (state.studentClass || "").trim();
    state.setupError = "";
    saveState();
    startQuiz();
  });
}

function renderQuiz(root) {
  const subject = getSubject(state.selectedSubjectId);
  const total = state.quizQuestions.length;
  const q = state.quizQuestions[state.currentIndex];
  const answeredCount = Object.keys(state.quizAnswers).length;
  const progressPct = total > 0 ? Math.round((answeredCount / total) * 100) : 0;
  const selectedKey = state.quizAnswers[state.currentIndex] || null;
  const dInfo = diffMeta(q.level);

  const optsHtml = q.options.map(opt => `
    <button class="option-item ${selectedKey === opt.key ? "selected" : ""}" data-key="${opt.key}" type="button">
      <span class="opt-key">${opt.key}</span>
      <span>${escapeHtml(opt.text)}</span>
    </button>
  `).join("");

  const navHtml = state.quizQuestions.map((_, idx) => {
    let cls = "nav-item";
    if (idx === state.currentIndex) cls += " current";
    if (state.quizAnswers[idx]) cls += " answered";
    return `<button class="${cls}" data-idx="${idx}" type="button">${idx + 1}</button>`;
  }).join("");

  root.innerHTML = `
    <div class="quiz-layout">
      <div>
        <div class="quiz-progress-bar">
          <div class="quiz-progress-top">
            <strong>${subject.icon} ${escapeHtml(subject.name)} • ${state.selectedMinutes} phút (${diffMeta(state.selectedDifficulty).label})</strong>
            <span style="color:var(--text-muted);">Đã làm ${answeredCount}/${total} câu</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${progressPct}%"></div>
          </div>
        </div>

        <div class="card">
          <div class="q-header">
            <div class="badges">
              <span class="badge">Câu ${state.currentIndex + 1} / ${total}</span>
              <span class="badge topic">${escapeHtml(q.topic)}</span>
              <span class="badge diff-${q.level}">${dInfo.label}</span>
            </div>
          </div>

          <div class="q-text">${escapeHtml(q.question)}</div>
          <div class="options-list">${optsHtml}</div>

          <div class="q-footer">
            <div class="btn-group">
              <button class="btn btn-secondary" id="btn-prev" type="button" ${state.currentIndex === 0 ? "disabled" : ""}>← Câu trước</button>
              <button class="btn btn-primary" id="btn-next" type="button" ${state.currentIndex === total - 1 ? "disabled" : ""}>Câu tiếp →</button>
            </div>
            <button class="btn btn-success" id="btn-submit" type="button">Nộp bài</button>
          </div>
          <div class="shortcut-hint">Phím tắt: ← / → chuyển câu • 1–4 chọn đáp án • Enter sang câu tiếp</div>
        </div>
      </div>

      <aside class="sidebar">
        <div class="card">
          <div class="timer-box ${state.secondsLeft <= 60 ? "urgent" : ""}" id="quiz-timer">⏱ ${formatTime(state.secondsLeft)}</div>
          <h3>
            <span>Bảng câu hỏi</span>
            <span style="color:var(--text-muted);font-weight:500;">${answeredCount}/${total}</span>
          </h3>
          <div class="nav-grid">${navHtml}</div>
          <button class="btn btn-secondary" id="btn-quit" type="button" style="width:100%;margin-top:14px;">Thoát bài làm</button>
        </div>
      </aside>
    </div>
  `;

  root.querySelectorAll("[data-key]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.quizAnswers[state.currentIndex] = btn.dataset.key;
      render();
    });
  });

  root.querySelectorAll("[data-idx]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.currentIndex = Number(btn.dataset.idx);
      render();
    });
  });

  document.getElementById("btn-prev").addEventListener("click", () => {
    if (state.currentIndex > 0) {
      state.currentIndex--;
      render();
    }
  });

  document.getElementById("btn-next").addEventListener("click", () => {
    if (state.currentIndex < total - 1) {
      state.currentIndex++;
      render();
    }
  });

  document.getElementById("btn-submit").addEventListener("click", () => {
    if (answeredCount < total) {
      if (!confirm(`Bạn mới trả lời ${answeredCount}/${total} câu. Bạn có chắc muốn nộp bài ngay không?`)) return;
    }
    finishQuiz();
  });

  document.getElementById("btn-quit").addEventListener("click", () => {
    if (!confirm("Thoát bài làm hiện tại? Kết quả chưa nộp sẽ không được lưu.")) return;
    stopTimer();
    state.view = "setup";
    render();
  });
}

function renderResult(root) {
  const subject = getSubject(state.selectedSubjectId);
  const total = state.quizQuestions.length;
  let correct = 0;
  let wrong = 0;
  state.quizQuestions.forEach((q, idx) => {
    if (state.quizAnswers[idx] === q.correctKey) correct++;
    else wrong++;
  });
  const score10 = total > 0 ? ((correct / total) * 10).toFixed(2) : "0.00";
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
  const scoreClass = Number(score10) >= 8 ? "good" : Number(score10) >= 5 ? "mid" : "low";
  const praise = Number(score10) >= 8.5
    ? "Xuất sắc! Em nắm rất chắc kiến thức 🎉"
    : Number(score10) >= 6.5
      ? "Làm tốt lắm! Ôn thêm vài câu sai là đạt điểm cao 👍"
      : "Cố gắng lên nhé! Xem lại giải thích bên dưới để hiểu bài hơn 💪";

  const itemsToShow = state.quizQuestions
    .map((q, idx) => ({ q, idx, userKey: state.quizAnswers[idx] || null }))
    .filter(item => state.resultFilter === "all" || item.userKey !== item.q.correctKey);

  const reviewHtml = itemsToShow.length === 0
    ? `<div class="card empty-state">🎉 Tuyệt vời! Không có câu nào làm sai.</div>`
    : itemsToShow.map(({ q, idx, userKey }) => {
        const isOk = userKey === q.correctKey;
        const optsHtml = q.options.map(o => {
          let cls = "review-opt";
          let mark = "";
          if (o.key === q.correctKey) {
            cls += " is-ans";
            mark = " ✅";
          } else if (o.key === userKey && !isOk) {
            cls += " is-user-wrong";
            mark = " ✖ (Em chọn)";
          }
          return `<div class="${cls}"><strong>${o.key}.</strong> ${escapeHtml(o.text)}${mark}</div>`;
        }).join("");

        return `
          <div class="review-card ${isOk ? "is-ok" : "is-bad"}">
            <div class="q-header" style="margin-bottom:8px;">
              <div class="badges">
                <span class="badge">Câu ${idx + 1}</span>
                <span class="badge topic">${escapeHtml(q.topic)}</span>
                <span class="badge diff-${q.level}">${diffMeta(q.level).label}</span>
                <span class="badge" style="background:${isOk ? "var(--success-soft)" : "var(--danger-soft)"};color:${isOk ? "var(--success)" : "var(--danger)"};">
                  ${isOk ? "Đúng" : userKey ? "Sai" : "Bỏ trống"}
                </span>
              </div>
            </div>
            <div class="q-text" style="font-size:1.02rem;margin-bottom:10px;">${escapeHtml(q.question)}</div>
            <div>${optsHtml}</div>
            <div class="review-exp"><strong>Giải thích:</strong> ${escapeHtml(q.explanation)}</div>
          </div>
        `;
      }).join("");

  let syncBannerHtml = "";
  if (state.cloudSaveStatus === "saving") {
    syncBannerHtml = `<div class="sync-banner saving">⏳ ${escapeHtml(state.cloudSaveMessage)}</div>`;
  } else if (state.cloudSaveStatus === "saved") {
    syncBannerHtml = `<div class="sync-banner saved">✅ ${escapeHtml(state.cloudSaveMessage)}</div>`;
  } else if (state.cloudSaveStatus === "unconfigured") {
    syncBannerHtml = `<div class="sync-banner warn">ℹ️ ${escapeHtml(state.cloudSaveMessage)}</div>`;
  } else if (state.cloudSaveStatus === "error") {
    syncBannerHtml = `<div class="sync-banner error">⚠️ ${escapeHtml(state.cloudSaveMessage)}</div>`;
  }

  const studentLine = state.studentName
    ? `${escapeHtml(state.studentName)}${state.studentClass ? ` (${escapeHtml(state.studentClass)})` : ""}`
    : "";

  root.innerHTML = `
    <div class="result-hero">
      <div class="score-circle ${scoreClass}">
        <strong>${score10}</strong>
        <span>điểm / 10</span>
      </div>
      <h2>${subject.icon} ${escapeHtml(subject.name)} — ${state.selectedMinutes} phút (${diffMeta(state.selectedDifficulty).label})</h2>
      ${studentLine ? `<p style="font-weight:600;margin-top:4px;">👤 ${studentLine}</p>` : ""}
      <p style="color:var(--text-muted);margin-top:4px;">${praise}</p>
      ${syncBannerHtml}
      <div class="result-stats">
        <span>Đúng: <strong style="color:var(--success);">${correct}/${total} (${pct}%)</strong></span>
        <span>Sai / bỏ trống: <strong style="color:var(--danger);">${wrong}</strong></span>
      </div>
      <div class="btn-group" style="justify-content:center;">
        <button class="btn btn-primary" id="btn-retry-quiz" type="button">Làm đề mới</button>
        <button class="btn btn-secondary" id="btn-change-cfg" type="button">Đổi thời gian / độ khó</button>
        <button class="btn btn-secondary" id="btn-view-history" type="button">Xem lịch sử chung</button>
        <button class="btn btn-secondary" id="btn-go-home" type="button">Về trang chủ</button>
      </div>
    </div>

    <div class="filter-tabs">
      <button class="chip ${state.resultFilter === "all" ? "active" : ""}" data-rf="all" type="button">Tất cả (${total})</button>
      <button class="chip ${state.resultFilter === "wrong" ? "active" : ""}" data-rf="wrong" type="button">Chỉ câu sai / bỏ trống (${wrong})</button>
    </div>

    <div>${reviewHtml}</div>
  `;

  document.getElementById("btn-retry-quiz").addEventListener("click", startQuiz);
  document.getElementById("btn-change-cfg").addEventListener("click", () => {
    state.view = "setup";
    render();
  });
  document.getElementById("btn-view-history").addEventListener("click", () => {
    state.view = "history";
    state.historyTab = "cloud";
    render();
    loadCloudHistory();
  });
  document.getElementById("btn-go-home").addEventListener("click", () => {
    state.view = "home";
    render();
  });
  root.querySelectorAll("[data-rf]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.resultFilter = btn.dataset.rf;
      render();
    });
  });
}

function renderHistory(root) {
  const subjects = getSubjects();
  const isCloud = state.historyTab === "cloud";
  const cloudReady = isCloudConfigured();
  const sourceList = isCloud ? state.cloudHistory : state.history;

  const searchQ = (state.historySearch || "").trim().toLowerCase();
  const filtered = sourceList.filter(h => {
    if (state.historySubjectFilter !== "all" && h.subjectId !== state.historySubjectFilter) {
      return false;
    }
    if (searchQ) {
      const hay = `${h.studentName || ""} ${h.studentClass || ""}`.toLowerCase();
      if (!hay.includes(searchQ)) return false;
    }
    return true;
  });

  const avgScore = filtered.length > 0
    ? (filtered.reduce((s, h) => s + Number(h.score10 || 0), 0) / filtered.length).toFixed(2)
    : "0.00";
  const bestScore = filtered.length > 0
    ? filtered.reduce((m, h) => Math.max(m, Number(h.score10 || 0)), 0).toFixed(2)
    : "0.00";

  const subjectOptionsHtml = subjects
    .map(s => `<option value="${s.id}" ${state.historySubjectFilter === s.id ? "selected" : ""}>${escapeHtml(s.name)}</option>`)
    .join("");

  let noticeHtml = "";
  if (isCloud && !cloudReady) {
    noticeHtml = `<div class="notice-card">⚠️ <strong>Chưa liên kết Firebase:</strong> Hãy điền thông tin cấu hình vào file <code>firebase-config.js</code> để bật đồng bộ lịch sử chung cho tất cả mọi người. Hiện bạn vẫn có thể xem tab <strong>Trên máy này</strong>.</div>`;
  } else if (isCloud && state.cloudError) {
    noticeHtml = `<div class="notice-card">⚠️ ${escapeHtml(state.cloudError)}</div>`;
  }

  let bodyHtml = "";
  if (isCloud && cloudReady && state.cloudLoading) {
    bodyHtml = `<div class="card empty-state">⏳ Đang tải lịch sử làm bài từ Firebase...</div>`;
  } else if (isCloud && !cloudReady) {
    bodyHtml = `<div class="card empty-state">Chưa có dữ liệu đồng bộ vì dự án chưa cấu hình Firebase.</div>`;
  } else if (filtered.length === 0) {
    bodyHtml = `<div class="card empty-state">${
      sourceList.length === 0
        ? "Chưa có bài làm nào. Chọn một môn học để bắt đầu ôn tập nhé!"
        : "Không tìm thấy bài làm phù hợp với bộ lọc hiện tại."
    }</div>`;
  } else {
    bodyHtml = `<div class="history-list">
      ${filtered.map(h => `
        <div class="history-row">
          <div>
            <div class="history-student">
              <strong>${escapeHtml(h.studentName || "Ẩn danh")}</strong>
              ${h.studentClass ? `<span class="class-badge">${escapeHtml(h.studentClass)}</span>` : ""}
            </div>
            <div style="font-size:0.88rem;font-weight:600;">${escapeHtml(h.subjectName)}</div>
            <div style="font-size:0.8rem;color:var(--text-muted);">
              ${h.minutes} phút • Mức ${diffMeta(h.difficulty).label}${h.elapsedSec ? ` • Làm trong ${formatDuration(h.elapsedSec)}` : ""} • ${escapeHtml(h.date || "")}
            </div>
          </div>
          <div style="text-align:right;">
            <div class="history-score ${scoreTierClass(h.score10)}">${h.score10}/10</div>
            <div style="font-size:0.8rem;color:var(--text-muted);">${h.correct}/${h.total} câu đúng</div>
          </div>
        </div>
      `).join("")}
    </div>`;
  }

  const statsHtml = (!isCloud || (cloudReady && !state.cloudLoading)) && filtered.length > 0
    ? `<div class="history-stats">
        <div class="stat-card"><strong>${filtered.length}</strong><span>Lượt làm bài</span></div>
        <div class="stat-card"><strong>${avgScore}</strong><span>Điểm trung bình</span></div>
        <div class="stat-card"><strong>${bestScore}</strong><span>Điểm cao nhất</span></div>
      </div>`
    : "";

  root.innerHTML = `
    <div class="setup-wrap">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
        <button class="back-btn" id="btn-back-home" type="button" style="margin:0;">← Về trang chủ</button>
        ${!isCloud && state.history.length > 0 ? `<button class="btn btn-secondary" id="btn-clear-history" type="button">Xóa lịch sử máy này</button>` : ""}
      </div>
      <h1 style="font-size:1.35rem;margin-bottom:14px;">Lịch sử điểm ôn tập</h1>

      <div class="filter-tabs">
        <button class="chip ${isCloud ? "active" : ""}" data-htab="cloud" type="button">☁️ Lịch sử chung (Firebase)</button>
        <button class="chip ${!isCloud ? "active" : ""}" data-htab="local" type="button">💻 Trên máy này (${state.history.length})</button>
      </div>

      ${noticeHtml}

      <div class="history-toolbar">
        <select class="select-input" id="filter-subject" aria-label="Lọc theo môn học">
          <option value="all" ${state.historySubjectFilter === "all" ? "selected" : ""}>Tất cả môn học</option>
          ${subjectOptionsHtml}
        </select>
        <input class="text-input" id="filter-search" type="search" placeholder="Tìm theo họ tên hoặc lớp..." value="${escapeHtml(state.historySearch)}" />
        ${isCloud ? `<button class="btn btn-secondary" id="btn-refresh-cloud" type="button" ${!cloudReady || state.cloudLoading ? "disabled" : ""}>↻ Tải lại</button>` : ""}
      </div>

      ${statsHtml}
      ${bodyHtml}
    </div>
  `;

  document.getElementById("btn-back-home").addEventListener("click", () => {
    state.view = "home";
    render();
  });

  root.querySelectorAll("[data-htab]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.historyTab = btn.dataset.htab;
      render();
      if (state.historyTab === "cloud" && state.cloudHistory.length === 0 && isCloudConfigured()) {
        loadCloudHistory();
      }
    });
  });

  document.getElementById("filter-subject").addEventListener("change", e => {
    state.historySubjectFilter = e.target.value;
    render();
  });

  const searchInput = document.getElementById("filter-search");
  searchInput.addEventListener("input", () => {
    const pos = searchInput.selectionStart;
    state.historySearch = searchInput.value;
    render();
    const nextInput = document.getElementById("filter-search");
    if (nextInput) {
      nextInput.focus();
      try {
        nextInput.setSelectionRange(pos, pos);
      } catch (_) {}
    }
  });

  const btnRefresh = document.getElementById("btn-refresh-cloud");
  if (btnRefresh) {
    btnRefresh.addEventListener("click", () => {
      loadCloudHistory();
    });
  }

  const btnClear = document.getElementById("btn-clear-history");
  if (btnClear) {
    btnClear.addEventListener("click", () => {
      if (!confirm("Xóa toàn bộ lịch sử điểm đã lưu trên máy này?")) return;
      state.history = [];
      saveState();
      render();
    });
  }
}

function render() {
  syncThemeBtn();
  const root = document.getElementById("app-root");
  if (state.view === "home") renderHome(root);
  else if (state.view === "setup") renderSetup(root);
  else if (state.view === "quiz") renderQuiz(root);
  else if (state.view === "result") renderResult(root);
  else if (state.view === "history") renderHistory(root);
}

function init() {
  loadState();

  document.getElementById("btn-home").addEventListener("click", () => {
    if (state.view === "quiz") {
      if (!confirm("Thoát bài làm hiện tại?")) return;
      stopTimer();
    }
    state.view = "home";
    render();
  });

  document.getElementById("btn-history").addEventListener("click", () => {
    if (state.view === "quiz") {
      if (!confirm("Thoát bài làm hiện tại để xem lịch sử?")) return;
      stopTimer();
    }
    state.view = "history";
    render();
    if (state.historyTab === "cloud" && isCloudConfigured()) {
      loadCloudHistory();
    }
  });

  window.addEventListener("quizcloud:ready", () => {
    if (state.view === "history" && state.historyTab === "cloud" && isCloudConfigured()) {
      loadCloudHistory();
    }
  });

  document.getElementById("btn-theme").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", state.theme);
    saveState();
    syncThemeBtn();
  });

  document.addEventListener("keydown", e => {
    if (state.view !== "quiz") return;
    const total = state.quizQuestions.length;
    const q = state.quizQuestions[state.currentIndex];
    if (!q) return;

    if (e.key === "ArrowLeft" && state.currentIndex > 0) {
      state.currentIndex--;
      render();
    } else if ((e.key === "ArrowRight" || e.key === "Enter") && state.currentIndex < total - 1) {
      state.currentIndex++;
      render();
    } else if (["1", "2", "3", "4"].includes(e.key)) {
      const idx = Number(e.key) - 1;
      if (q.options[idx]) {
        state.quizAnswers[state.currentIndex] = q.options[idx].key;
        render();
      }
    }
  });

  render();
}

document.addEventListener("DOMContentLoaded", init);
