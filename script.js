const API_KEY = "PASTE_YOUR_GEMINI_API_KEY_HERE";
const MODEL = "gemini-2.5-flash";

let currentPlan = [];
let currentStepIndex = 0;
let completed = 0;
let timerInterval = null;
let secondsLeft = 300;

function showPage(pageId, button) {
  const pages = document.querySelectorAll(".page");
  pages.forEach(page => page.classList.remove("active-page"));

  document.getElementById(pageId).classList.add("active-page");

  const buttons = document.querySelectorAll(".nav-btn");
  buttons.forEach(btn => btn.classList.remove("active"));

  if (button) {
    button.classList.add("active");
  }
}

function goToPage(pageId) {
  const targetButton = [...document.querySelectorAll(".nav-btn")]
    .find(btn => btn.textContent.toLowerCase().includes(pageId));

  showPage(pageId, targetButton);
}

function analyzeTask() {
  const task = document.getElementById("taskInput").value.trim();

  // ✅ Empty input → popup
  if (task === "") {
    alert("❗ Please enter a task first");
    return;
  }

  // ✅ Task ko URL me bhejo (temporary)
  window.location.href = "planner.html?task=" + encodeURIComponent(task);
}
function getTaskFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("task");
}

async function getGeminiPlan(task, taskType, energyLevel) {
  const prompt = `
You are Startify AI, an action-focused productivity assistant.

Create a practical action plan for this task:
Task: ${task}
Task Type: ${taskType}
Energy Level: ${energyLevel}

Return in this exact format:

Quick Summary:
Urgency Level:
Estimated Total Time:
Action Steps:
- Step 1:
- Step 2:
- Step 3:
- Step 4:
- Step 5:
First 5-Minute Starter:
Smart Nudge:

Keep it motivating, simple, and focused on making the user start immediately.
`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ]
      })
    }
  );

  const data = await response.json();

  if (!data.candidates || !data.candidates[0]) {
    throw new Error("No AI response received");
  }

  return data.candidates[0].content.parts[0].text;
}

function getDemoPlan(task, taskType, energyLevel) {
  return `
Quick Summary:
You need to complete "${task}". Startify AI will make it easier by converting it into small, doable steps.

Urgency Level:
Medium to High — this task needs action, not just reminders.

Estimated Total Time:
45 to 60 minutes.

Action Steps:
- Step 1: Open all required material and remove distractions — 5 minutes
- Step 2: Understand exactly what needs to be completed — 10 minutes
- Step 3: Complete the first small section — 15 minutes
- Step 4: Continue with the main work — 20 minutes
- Step 5: Review and finalize — 10 minutes

First 5-Minute Starter:
Open the task material and write the first heading or first line. Do not aim for perfection, just begin.

Smart Nudge:
You do not need to finish everything right now. Just start for 5 minutes — momentum will do the rest.
`;
}

function extractSteps(planText) {
  const lines = planText.split("\n");

  const steps = lines.filter(line =>
    line.trim().toLowerCase().startsWith("- step")
  );

  if (steps.length === 0) {
    return [
      "Step 1: Open your task material — 5 minutes",
      "Step 2: Complete the first small part — 10 minutes",
      "Step 3: Review progress — 5 minutes"
    ];
  }

  return steps.map(step => step.replace("-", "").trim()).slice(0, 6);
}

function renderPlan(task, planText) {
  const output = document.getElementById("aiOutput");

  const stepsHTML = currentPlan.map((step, index) => {
    return `
      <div class="step-item">
        <strong>${index + 1}.</strong> ${step}
      </div>
    `;
  }).join("");

  output.innerHTML = `
    <div class="plan-grid">
      <div class="plan-card">
        <h2>📌 Task</h2>
        <p>${task}</p>
      </div>

      <div class="plan-card">
        <h2>🚀 Quick Start</h2>
        <p>Start with a 5-minute sprint. This reduces procrastination and makes action easier.</p>
        <button class="start-btn" onclick="startFocusMode()">Start 5-Min Sprint</button>
      </div>

      <div class="plan-card">
        <h2>🧠 AI Breakdown</h2>
        ${stepsHTML}
      </div>

      <div class="plan-card">
        <h2>✨ Full AI Reasoning</h2>
        <p>${planText.replace(/\n/g, "<br>")}</p>
      </div>
    </div>
  `;
}

function startFocusMode() {
  if (currentPlan.length === 0) {
    alert("Generate a plan first.");
    return;
  }

  goToPage("focus");
  currentStepIndex = 0;
  secondsLeft = 300;

  renderFocusStep();
  startTimer();
  setNudge("Great choice. Forget the whole task. Just complete the current step.");
}

function renderFocusStep() {
  const focusBox = document.getElementById("focusBox");

  if (currentStepIndex >= currentPlan.length) {
    focusBox.innerHTML = `
      <h2>🎉 Task Completed</h2>
      <p>You converted planning into action. That is the goal of Startify AI.</p>
    `;
    setNudge("Task completed! This is how Startify turns intention into action.");
    clearInterval(timerInterval);
    return;
  }

  focusBox.innerHTML = `
    <h2>Current Step</h2>
    <p>${currentPlan[currentStepIndex]}</p>
    <div class="timer" id="timer">05:00</div>
    <p>Focus only on this one step. You are not doing the whole task right now.</p>
  `;
}

// let totalSteps = 5;
function startTimer() {
  clearInterval(timerInterval);

  timerInterval = setInterval(() => {
    secondsLeft--;

    const min = Math.floor(secondsLeft / 60);
    const sec = secondsLeft % 60;

    const timer = document.getElementById("timer");

    if (timer) {
      timer.innerText =
        `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    }
    updateTimerCircle();   // ✅ ADD THIS LINE

    if (secondsLeft <= 0) {
      clearInterval(timerInterval);
      setNudge("Your 5-minute sprint is complete. Mark the step complete if you made progress.");
    }
  }, 1000);
}
function updateTimerCircle() {
  const progress = (300 - secondsLeft) / 300;

  let color;

  if (progress < 0.4) {
    color = "#00f5d4";   // ✅ green (start)
  } else if (progress < 0.7) {
    color = "#ffd166";   // ✅ yellow (mid)
  } else {
    color = "#ff4d4d";   // ✅ red (end)
  }

  const percent = progress * 100;

  const circle = document.querySelector(".timer-circle");

  if (circle) {
    circle.style.background =
      `conic-gradient(${color} ${percent}%, rgba(255,255,255,0.1) ${percent}%)`;
  }
}



function completeStep() {
  if (currentPlan.length === 0) {
    alert("No active plan yet.");
    return;
  }

  if (currentStepIndex < currentPlan.length) {
    completed++;
    currentStepIndex++;
    secondsLeft = 300;

    updateInsights();
    updateFocusUI();
    renderFocusStep();

    if (currentStepIndex < currentPlan.length) {
      startTimer();
      setNudge("Nice progress. One small step completed. Continue with the next one.");
    }
  }
}

let totalSteps = 5;
function updateFocusScoreCircle() {
  //  const total = currentPlan.length || 5;
   const total = currentPlan.length;
  const score = Math.min(100, Math.round((completed / totalSteps) * 100));
  // const score = Math.round((completed / total) * 100);
  // const score = total === 0 ? 0 : Math.round((completed / total) * 100);

  const circle = document.querySelector(".focus-circle");
  const text = document.querySelector(".focus-score-text");

  if (circle) {
    circle.style.background =
      `conic-gradient(#00f5d4 ${score}%, rgba(255,255,255,0.1) ${score}%)`;
  }

  if (text) {
    text.innerText = score + "%";
  }
}

function updateStreakCircle() {
  const streak = Math.min(5, completed); // ✅ max 7

  const percent = (streak / 5) * 100;

  const circle = document.querySelector(".streak-circle");
  const text = document.querySelector(".streak-text");

  if (circle) {
    circle.style.background =
      `conic-gradient(#00f5d4 ${percent}%, rgba(255,255,255,0.1) ${percent}%)`;
  }

  if (text) {
    text.innerText = streak;
  }

  // 🎁 REWARD
  if (streak === 5) {
    showReward();
  }
}

function showReward() {
  const box = document.getElementById("rewardBox");

  if (box) {
    box.style.display = "flex";   // ✅ popup at right time
  }
}

function updateDeepWork() {
  const percent = Math.round((completed / totalSteps) * 100);

  const bar = document.getElementById("deepWorkBar");
  if (bar) bar.style.width = percent + "%";
}

function updateDistractionControl() {
  const percent = 100 - Math.round((completed / totalSteps) * 100);

  const bar = document.getElementById("distractionBar");
  if (bar) bar.style.width = percent + "%";
}

function updateEnergyLevel() {
  const percent = Math.min(100, 40 + completed * 15);

  const bar = document.getElementById("energyBar");
  if (bar) bar.style.width = percent + "%";
}

function markDone() {
  completed++;

  console.log("Completed:", completed);   // DEBUG (देखने के लिए)

  updateFocusScoreCircle();
  updateStreakCircle();
  updateDeepWork();
  updateDistractionControl();
  updateEnergyLevel();

  document.querySelector(".current-focus-text").innerText =
    "✅ Step completed!";
}


// INSIGHTS PAGE
function loadCircleStats() {
  const completedSteps = parseInt(localStorage.getItem("completedSteps")) || 0;
  const totalSteps = parseInt(localStorage.getItem("totalSteps")) || 5;


  const percent = Math.min(100, Math.floor((completedSteps / totalSteps) * 100));
  // const percent = Math.floor((completedSteps / totalSteps) * 100);

  // ✅ completed
  document.getElementById("completedCircle").innerText = percent + "%";

  // ✅ focus
  document.getElementById("focusCircle").innerText = percent + "%";

  // ✅ consistency (धीमी build)
  const consistency = Math.min(100, completedSteps * 15);
  document.getElementById("consistencyCircle").innerText = consistency + "%";
}

function loadWeeklyPerformance() {

  // ✅ realistic day-wise variation
  const base = completed * 15;

  const data = [
    base,             // Monday
    base - 10,        // Tuesday
    base + 5,         // Wednesday
    base - 5,         // Thursday
    base + 15,        // Friday
    base - 20,        // Saturday
    base + 10         // Sunday
  ];

  const bars = [
    "monBar","tueBar","wedBar","thuBar","friBar","satBar","sunBar"
  ];

  bars.forEach((id, index) => {
    const bar = document.getElementById(id);

    if (bar) {
      const percent = Math.max(10, Math.min(100, data[index])); // ✅ control range
      bar.style.width = percent + "%";
    }
  });
}

function delayTask() {
  if (currentPlan.length === 0) {
    alert("Generate a plan first.");
    return;
  }

  document.getElementById("delayModal").classList.remove("hidden");
}

function submitDelay() {
  const reason = document.getElementById("delayReason").value;
  closeDelayModal();

  let message = "";

  if (reason === "Task feels too big") {
    message = "Startify suggestion: make it smaller. Do only the first 5-minute step.";
  } else if (reason === "I don't know where to start") {
    message = "Startify suggestion: start from the first visible action, not the hardest part.";
  } else if (reason === "I am distracted") {
    message = "Startify suggestion: close one distraction and begin a 5-minute sprint.";
  } else {
    message = "Startify suggestion: choose the easiest step and do only that much.";
  }

  setNudge(message);
}

function closeDelayModal() {
  document.getElementById("delayModal").classList.add("hidden");
}

function updateInsights() {
  const total = currentPlan.length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  const score = Math.min(100, completed * 20 + (currentStepIndex > 0 ? 10 : 0));

  document.getElementById("totalSteps").innerText = total;
  document.getElementById("completedSteps").innerText = completed;
  document.getElementById("focusScore").innerText = score;
  document.getElementById("progressText").innerText = percent + "%";
  document.getElementById("progressFill").style.width = percent + "%";
}

function setStatus(text) {
  document.getElementById("statusBadge").innerText = text;
}

function setNudge(text) {
  document.getElementById("nudgeText").innerText = text;
}

window.addEventListener("load", () => {

  // ✅ Step 1: Task Card slide in (RIGHT se)
  setTimeout(() => {
    const taskCard = document.querySelector(".task-card");
    if (taskCard) {
      taskCard.classList.add("show");
    }
  }, 200);

  // ✅ Step 2: Feature Cards POP-UP (one by one)
  setTimeout(() => {
    const cards = document.querySelectorAll(".feature-card");

    cards.forEach((card, index) => {
      setTimeout(() => {
        card.classList.add("show");
      }, index * 200); // delay one by one
    });

  }, 1000);

});

// Today Page
function completeDay() {
  const toast = document.getElementById("toast");
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}
document.querySelector(".progress-bar div")

function updateAllProgress() {
  const checkboxes = document.querySelectorAll('input[type="checkbox"]');

  let totalTasks = checkboxes.length;
  let completedTasks = 0;

  checkboxes.forEach(cb => {
    if (cb.checked) completedTasks++;
  });

  let percent = Math.round((completedTasks / totalTasks) * 100);

  // ✅ Circle text
  const textEl = document.querySelector(".progress-text");
  if (textEl) textEl.innerText = percent + "%";

  // ✅ Circle fill
  const circle = document.querySelector(".circle");
  if (circle) {
    circle.style.background =
      `conic-gradient(#00f5d4 ${percent}%, rgba(255,255,255,0.1) ${percent}%)`;
  }

  // ✅ Top bar
  const topBar = document.querySelector(".progress-bar div");
  if (topBar) topBar.style.width = percent + "%";

  // ✅ Bottom bars
  const bars = document.querySelectorAll(".stat-bar");

  bars.forEach(bar => {
    bar.style.width = percent + "%";
  });

  console.log("✅ FIXED:", percent);
}

// ✅ Show task
function loadTask() {
  const task = getTaskFromURL();

  if (task) {
    const title = document.querySelector(".task-title");
    if (title) title.innerText = "📌 " + task;
  }
}

// ✅ Generate steps
function renderPlannerSteps() {
  const task = getTaskFromURL();

  const container = document.querySelector(".steps-container");
  if (!container) return;

  if (!task) {
    container.innerHTML = "<p>No task selected</p>";
    return;
  }

  const steps = generateSteps(task);

  container.innerHTML = "";

  steps.forEach(step => {
    container.innerHTML += `
      <div class="step-item">
        <input type="checkbox">
        <span>${step}</span>
      </div>
    `;
  });
}

// ✅ Suggestions
function renderSuggestions() {
  const task = localStorage.getItem("userTask") || "";

  const suggestions = [
    `Break "${task}" into smaller steps`,
    "Avoid overplanning",
    "Focus on execution",
    "Use a timer"
  ];

  const container = document.querySelector(".ai-suggestions");
  if (!container) return;

  container.innerHTML = "";

  suggestions.forEach(s => {
    container.innerHTML += `<div class="step-item">🔹 ${s}</div>`;
  });
}

function generateSteps(task) {
  task = task.toLowerCase();

  if (task.includes("assignment") || task.includes("study")) {
    return [
      "📍 Understand the assignment requirements",
      "📚 Collect notes and materials",
      "✍️ Start writing answers",
      "✅ Complete remaining questions",
      "🔍 Review and finalize"
    ];
  }

  else if (task.includes("coding") || task.includes("learn")) {
    return [
      "⚙️ Set up environment",
      "📘 Learn basic concepts",
      "🧠 Practice small problems",
      "💻 Build mini project",
      "🚀 Revise and improve"
    ];
  }

  else if (task.includes("exam") || task.includes("test")) {
    return [
      "📋 Check syllabus",
      "📖 Revise important topics",
      "📝 Solve practice questions",
      "⏱ Take mock test",
      "🔎 Review mistakes"
    ];
  }

  else {
    return [
      "📍 Understand the task",
      "🧩 Break into small parts",
      "🚀 Start first step",
      "⏳ Work in short sprints",
      "🔁 Review progress"
    ];
  }
}

function regeneratePlan() {
  renderPlannerSteps();
  renderSuggestions();
}

// Focus page
function loadCurrentFocus() {
  const params = new URLSearchParams(window.location.search);
  const step = params.get("step");

  const box = document.querySelector(".current-focus-text");

  if (box) {
    if (step) {
      box.innerText = "✏️ " + step;
    } else {
      box.innerText = "No active step 🚀";
    }
  }
}

function loadTask() {
  const task = localStorage.getItem("userTask");

  if (task) {
    const title = document.querySelector(".task-title");
    if (title) title.innerText = "📌 " + task;
  }
}

window.onload = () => {
  // renderFocusStep();
  const task = getTaskFromURL();

  if (task) {
    currentPlan = generateSteps(task);   // ✅ actual steps load
    totalSteps = currentPlan.length;     // ✅ dynamic total
  }

  loadCurrentFocus();

  updateFocusScoreCircle();
  updateStreakCircle();

  // // ✅ LOAD DATA
  // completed = parseInt(localStorage.getItem("completedSteps")) || 0;
  // totalSteps = parseInt(localStorage.getItem("totalSteps")) || 5;

  loadCircleStats();
  loadWeeklyPerformance();
};

function startFirstStep() {
  const task = getTaskFromURL();

  if (!task) {
    alert("No task found ❗ Please add task first.");
    return;
  }

  const firstStep = generateSteps(task)[0];

  // ✅ step bhi URL me bhej do
  window.location.href =
    "focus.html?step=" + encodeURIComponent(firstStep);
}