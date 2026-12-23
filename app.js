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
  theme: "light"
};

function getSubjects() {
  const order = ["toan", "van", "khtn", "lsdl", "anh", "tin", "congnghe", "gdcd"];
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
      theme: state.theme
    }));
  } catch (_) {}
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
  const elapsedSec = Math.max(1, Math.round((Date.now() - state.startedAt) / 1000));

  state.history.unshift({
    id: Date.now(),
    subjectId: subject.id,
    subjectName: subject.name,
    minutes: state.selectedMinutes,
    difficulty: state.selectedDifficulty,
    correct,
    total,
    score10,
    elapsedSec,
    date: new Date().toLocaleString("vi-VN")
  });
  saveState();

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

        <div class="step-label">1. Chọn thời lượng bài quiz</div>
        <div class="choice-grid">${durHtml}</div>

        <div class="step-label">2. Chọn phân bậc độ khó</div>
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
    state.view = "home";
    render();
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

  document.getElementById("btn-start-quiz").addEventListener("click", startQuiz);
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

  root.innerHTML = `
    <div class="result-hero">
      <div class="score-circle ${scoreClass}">
        <strong>${score10}</strong>
        <span>điểm / 10</span>
      </div>
      <h2>${subject.icon} ${escapeHtml(subject.name)} — ${state.selectedMinutes} phút (${diffMeta(state.selectedDifficulty).label})</h2>
      <p style="color:var(--text-muted);margin-top:4px;">${praise}</p>
      <div class="result-stats">
        <span>Đúng: <strong style="color:var(--success);">${correct}/${total} (${pct}%)</strong></span>
        <span>Sai / bỏ trống: <strong style="color:var(--danger);">${wrong}</strong></span>
      </div>
      <div class="btn-group" style="justify-content:center;">
        <button class="btn btn-primary" id="btn-retry-quiz" type="button">Làm đề mới</button>
        <button class="btn btn-secondary" id="btn-change-cfg" type="button">Đổi thời gian / độ khó</button>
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
  const rows = state.history.length === 0
    ? `<div class="card empty-state">Chưa có bài làm nào. Chọn một môn học để bắt đầu ôn tập nhé!</div>`
    : `<div class="history-list">
        ${state.history.map(h => `
          <div class="history-row">
            <div>
              <strong>${escapeHtml(h.subjectName)}</strong>
              <div style="font-size:0.82rem;color:var(--text-muted);">
                ${h.minutes} phút • Mức ${diffMeta(h.difficulty).label} • ${h.date}
              </div>
            </div>
            <div style="text-align:right;">
              <div class="history-score">${h.score10}/10</div>
              <div style="font-size:0.8rem;color:var(--text-muted);">${h.correct}/${h.total} câu đúng</div>
            </div>
          </div>
        `).join("")}
      </div>`;

  root.innerHTML = `
    <div class="setup-wrap">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
        <button class="back-btn" id="btn-back-home" type="button" style="margin:0;">← Về trang chủ</button>
        ${state.history.length > 0 ? `<button class="btn btn-secondary" id="btn-clear-history" type="button">Xóa lịch sử</button>` : ""}
      </div>
      <h1 style="font-size:1.35rem;margin-bottom:14px;">Lịch sử điểm ôn tập</h1>
      ${rows}
    </div>
  `;

  document.getElementById("btn-back-home").addEventListener("click", () => {
    state.view = "home";
    render();
  });
  const btnClear = document.getElementById("btn-clear-history");
  if (btnClear) {
    btnClear.addEventListener("click", () => {
      if (!confirm("Xóa toàn bộ lịch sử điểm đã lưu?")) return;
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
