const STORAGE_KEYS = {
  tasks: 'focusbrew_tasks_v1',
  sessions: 'focusbrew_sessions_v1',
};

const timerDisplay = document.getElementById('timerDisplay');
const timerStatus = document.getElementById('timerStatus');
const startPauseBtn = document.getElementById('startPauseBtn');
const resetBtn = document.getElementById('resetBtn');
const modeButtons = document.querySelectorAll('.mode-btn');
const sessionsCountEl = document.getElementById('sessionsCount');

const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const taskList = document.getElementById('taskList');
const taskCounter = document.getElementById('taskCounter');
const emptyState = document.getElementById('emptyState');

let currentMode = 'focus';
let totalSeconds = 25 * 60;
let remainingSeconds = totalSeconds;
let intervalId = null;
let sessionsCompleted = Number(localStorage.getItem(STORAGE_KEYS.sessions) || 0);
let tasks = JSON.parse(localStorage.getItem(STORAGE_KEYS.tasks) || '[]');

function formatTime(sec) {
  const mins = String(Math.floor(sec / 60)).padStart(2, '0');
  const secs = String(sec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function updateTimerUI() {
  timerDisplay.textContent = formatTime(remainingSeconds);
  document.title = `${formatTime(remainingSeconds)} — FocusBrew`;
}

function stopTimer() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
  startPauseBtn.textContent = 'Mulai';
}

function playBell() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.7);
  } catch {
    // Abaikan jika audio context diblokir browser
  }
}

function startTimer() {
  if (intervalId) {
    stopTimer();
    timerStatus.textContent = 'Timer dijeda';
    return;
  }

  startPauseBtn.textContent = 'Jeda';
  timerStatus.textContent = currentMode === 'focus' ? 'Sedang fokus bekerja...' : 'Waktunya istirahat sejenak';

  intervalId = setInterval(() => {
    remainingSeconds -= 1;
    updateTimerUI();

    if (remainingSeconds <= 0) {
      stopTimer();
      playBell();
      if (currentMode === 'focus') {
        sessionsCompleted += 1;
        localStorage.setItem(STORAGE_KEYS.sessions, String(sessionsCompleted));
        sessionsCountEl.textContent = String(sessionsCompleted);
        timerStatus.textContent = 'Sesi fokus selesai! Istirahat sebentar yuk.';
      } else {
        timerStatus.textContent = 'Istirahat selesai! Siap lanjut fokus lagi.';
      }
    }
  }, 1000);
}

function resetTimer() {
  stopTimer();
  remainingSeconds = totalSeconds;
  updateTimerUI();
  timerStatus.textContent = 'Timer di-reset';
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    modeButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentMode = btn.dataset.mode;
    totalSeconds = Number(btn.dataset.minutes) * 60;
    stopTimer();
    remainingSeconds = totalSeconds;
    updateTimerUI();
    timerStatus.textContent = `Mode ${btn.textContent} siap dijalankan`;
  });
});

startPauseBtn.addEventListener('click', startTimer);
resetBtn.addEventListener('click', resetTimer);

function saveTasks() {
  localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
}

function renderTasks() {
  taskList.innerHTML = '';
  emptyState.style.display = tasks.length === 0 ? 'block' : 'none';
  const doneCount = tasks.filter((t) => t.done).length;
  taskCounter.textContent = `${doneCount}/${tasks.length} selesai`;

  tasks.forEach((task) => {
    const li = document.createElement('li');
    li.className = `task-item${task.done ? ' done' : ''}`;

    const left = document.createElement('div');
    left.className = 'task-left';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.addEventListener('change', () => {
      task.done = checkbox.checked;
      saveTasks();
      renderTasks();
    });

    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = task.text;

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'delete-btn';
    delBtn.textContent = 'Hapus';
    delBtn.addEventListener('click', () => {
      tasks = tasks.filter((t) => t.id !== task.id);
      saveTasks();
      renderTasks();
    });

    left.append(checkbox, span);
    li.append(left, delBtn);
    taskList.appendChild(li);
  });
}

taskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const value = taskInput.value.trim();
  if (!value) return;

  tasks.unshift({
    id: Date.now(),
    text: value,
    done: false,
  });
  taskInput.value = '';
  saveTasks();
  renderTasks();
});

sessionsCountEl.textContent = String(sessionsCompleted);
updateTimerUI();
renderTasks();
