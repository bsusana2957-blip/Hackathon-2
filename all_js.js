const STORAGE_KEY = "daywell-dashboard";
const DEFAULT_CALORIE_GOAL = 2000;
const MACRO_GOALS = { protein: 120, fat: 70, sugar: 50 };
const RING_CIRCUMFERENCE = 2 * Math.PI * 49;

const savedState = localStorage.getItem(STORAGE_KEY);
const appState = savedState
  ? JSON.parse(savedState)
  : { days: {}, calorieGoal: DEFAULT_CALORIE_GOAL };

if (!appState.days || typeof appState.days !== "object") {
  throw new Error("Saved dashboard data is invalid. Clear the daywell-dashboard browser storage and reload.");
}

const ui = {
  selectedDate: document.getElementById("selectedDate"),
  topDate: document.getElementById("topDate"),
  calorieGoal: document.getElementById("calorieGoal"),
  calorieTotal: document.getElementById("calorieTotal"),
  calorieGoalLabel: document.getElementById("calorieGoalLabel"),
  calorieRemaining: document.getElementById("calorieRemaining"),
  calorieRing: document.getElementById("calorieRing"),
  mealCount: document.getElementById("mealCount"),
  mealList: document.getElementById("mealList"),
  proteinValue: document.getElementById("proteinValue"),
  fatValue: document.getElementById("fatValue"),
  sugarValue: document.getElementById("sugarValue"),
  proteinBar: document.getElementById("proteinBar"),
  fatBar: document.getElementById("fatBar"),
  sugarBar: document.getElementById("sugarBar"),
  workoutTotal: document.getElementById("workoutTotal"),
  workoutSubtitle: document.getElementById("workoutSubtitle"),
  workoutList: document.getElementById("workoutList"),
  mealDialog: document.getElementById("mealDialog"),
  mealForm: document.getElementById("mealForm"),
  mealTime: document.getElementById("mealTime"),
  workoutDialog: document.getElementById("workoutDialog"),
  workoutForm: document.getElementById("workoutForm"),
  workoutTime: document.getElementById("workoutTime"),
  toast: document.getElementById("toast"),
};

let currentDate = getTodayKey();
let toastTimer;

function getTodayKey() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function getDayData(date = currentDate) {
  if (!appState.days[date]) {
    appState.days[date] = { meals: [], workouts: [] };
  }

  const dayData = appState.days[date];
  if (!Array.isArray(dayData.meals) || !Array.isArray(dayData.workouts)) {
    throw new Error(`Saved dashboard data for ${date} is invalid.`);
  }
  return dayData;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

function formatNumber(number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(number);
}

function formatDate(dateKey, options = { month: "short", day: "numeric", year: "numeric" }) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, options);
}

function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function setCurrentTime(input) {
  const now = new Date();
  input.value = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function showToast(message) {
  ui.toast.textContent = message;
  ui.toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => ui.toast.classList.remove("show"), 2800);
}

function renderMeal(meal) {
  const row = document.createElement("div");
  row.className = "meal-item";

  const main = document.createElement("div");
  main.className = "meal-main";
  const symbol = document.createElement("div");
  symbol.className = "meal-symbol";
  symbol.setAttribute("aria-hidden", "true");
  symbol.textContent = ({ Breakfast: "☀", Lunch: "◉", Snack: "◇", Dinner: "☾" })[meal.type] || "•";

  const details = document.createElement("div");
  const name = document.createElement("strong");
  name.textContent = meal.name;
  const info = document.createElement("span");
  info.textContent = `${meal.type} · ${formatTime(meal.time)}`;
  details.append(name, info);
  main.append(symbol, details);

  const calories = document.createElement("div");
  calories.className = "meal-calories";
  calories.textContent = `${formatNumber(meal.calories)} kcal`;
  row.append(main, calories);
  return row;
}

function renderWorkout(workout) {
  const row = document.createElement("div");
  row.className = "workout-item";

  const main = document.createElement("div");
  main.className = "workout-main";
  const symbol = document.createElement("div");
  symbol.className = "workout-symbol";
  symbol.setAttribute("aria-hidden", "true");
  symbol.textContent = "↗";

  const details = document.createElement("div");
  const name = document.createElement("strong");
  name.textContent = workout.type;
  const info = document.createElement("span");
  info.textContent = `${formatTime(workout.time)} · ${workout.duration} min`;
  details.append(name, info);
  main.append(symbol, details);
  row.append(main);
  return row;
}

function renderList(list, entries, renderEntry, emptyMessage) {
  list.replaceChildren();
  if (entries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = emptyMessage;
    list.append(empty);
    return;
  }

  [...entries]
    .sort((first, second) => first.time.localeCompare(second.time))
    .forEach((entry) => list.append(renderEntry(entry)));
}

function renderMacro(name, amount) {
  const percentage = Math.min((amount / MACRO_GOALS[name]) * 100, 100);
  const bar = ui[`${name}Bar`];
  ui[`${name}Value`].textContent = formatNumber(amount);
  bar.style.width = `${percentage}%`;
  bar.parentElement.setAttribute("aria-valuenow", String(Math.round(percentage)));
}

function render() {
  const dayData = getDayData();
  const calories = dayData.meals.reduce((total, meal) => total + meal.calories, 0);
  const protein = dayData.meals.reduce((total, meal) => total + meal.protein, 0);
  const fat = dayData.meals.reduce((total, meal) => total + meal.fat, 0);
  const sugar = dayData.meals.reduce((total, meal) => total + meal.sugar, 0);
  const activeMinutes = dayData.workouts.reduce((total, workout) => total + workout.duration, 0);
  const goal = Number(appState.calorieGoal) || DEFAULT_CALORIE_GOAL;
  const today = currentDate === getTodayKey();
  const readableDate = formatDate(currentDate);

  ui.topDate.textContent = today
    ? "Today"
    : formatDate(currentDate, { weekday: "short", month: "short", day: "numeric" });
  document.querySelector("#meals .card-title").textContent = today ? "Today's meals" : `Meals for ${readableDate}`;
  document.querySelector("#workouts .card-title").textContent = today ? "Movement today" : `Movement for ${readableDate}`;

  ui.calorieTotal.textContent = formatNumber(calories);
  ui.calorieGoalLabel.textContent = `${formatNumber(goal)} kcal`;
  ui.calorieRemaining.textContent = `${formatNumber(Math.max(goal - calories, 0))} kcal`;
  ui.mealCount.textContent = `${dayData.meals.length} ${dayData.meals.length === 1 ? "meal" : "meals"}`;
  ui.calorieRing.style.strokeDasharray = `${Math.min(calories / goal, 1) * RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`;
  ui.calorieRing.setAttribute("aria-label", `${formatNumber(calories)} of ${formatNumber(goal)} calories consumed`);

  ui.workoutTotal.textContent = `${activeMinutes} min active`;
  ui.workoutSubtitle.textContent = dayData.workouts.length
    ? `${dayData.workouts.length} ${dayData.workouts.length === 1 ? "workout" : "workouts"} logged`
    : "Ready when you are";

  renderMacro("protein", protein);
  renderMacro("fat", fat);
  renderMacro("sugar", sugar);
  renderList(ui.mealList, dayData.meals, renderMeal, "No meals logged for this day yet.");
  renderList(ui.workoutList, dayData.workouts, renderWorkout, "No workouts logged for this day yet.");

  document.querySelectorAll("[data-goal]").forEach((button) => {
    button.setAttribute("aria-pressed", String(Number(button.dataset.goal) === goal));
  });
}

function makeId() {
  return window.crypto && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/* ---------- Sidebar tabs + dropdown menus ---------- */
const TAB_FOR_SECTION = { overview: "overview", meals: "meals", nutrients: "meals", workouts: "workouts", goals: "goals" };
const mobileNav = window.matchMedia("(max-width: 760px)");

function setActiveTab(tabName) {
  document.querySelectorAll(".nav-tab").forEach((tab) => {
    const isActive = tab.dataset.target === tabName;
    tab.classList.toggle("active", isActive);
    if (isActive) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });
}

function setMenuOpen(group, open) {
  group.classList.toggle("open", open);
  group.querySelector(".nav-tab").setAttribute("aria-expanded", String(open));
}

function closeAllMenus(except) {
  document.querySelectorAll(".nav-group.open").forEach((group) => {
    if (group !== except) setMenuOpen(group, false);
  });
}

function goToSection(id) {
  const section = document.getElementById(id);
  if (!section) return;
  if (location.hash === `#${id}`) {
    // Re-trigger the highlight animation when the same section is chosen again.
    section.style.animation = "none";
    void section.offsetWidth;
    section.style.animation = "";
  }
  location.hash = id; // drives the :target highlight in the CSS
  section.scrollIntoView({ behavior: "smooth", block: id === "overview" ? "start" : "center" });
  setActiveTab(TAB_FOR_SECTION[id] || "overview");
}

function setCalorieGoal(value) {
  ui.calorieGoal.value = String(value);
  appState.calorieGoal = Number(value);
  saveState();
  render();
  showToast(`Daily goal set to ${formatNumber(value)} kcal.`);
}

document.querySelectorAll(".nav-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const group = tab.closest(".nav-group");
    const willOpen = !group.classList.contains("open");
    closeAllMenus(group);
    setMenuOpen(group, willOpen);
    setActiveTab(tab.dataset.target);
    // On desktop, clicking a tab also takes you to its section.
    if (!mobileNav.matches) goToSection(tab.dataset.target);
  });
});

document.querySelectorAll(".submenu").forEach((menu) => {
  menu.addEventListener("click", (event) => {
    const item = event.target.closest("button");
    if (!item) return;

    if (item.dataset.goto) goToSection(item.dataset.goto);
    if (item.dataset.goal) setCalorieGoal(Number(item.dataset.goal));

    switch (item.dataset.action) {
      case "today":
        currentDate = getTodayKey();
        ui.selectedDate.value = currentDate;
        render();
        goToSection("overview");
        showToast("Showing today.");
        break;
      case "pick-date":
        ui.selectedDate.focus();
        if (typeof ui.selectedDate.showPicker === "function") {
          try { ui.selectedDate.showPicker(); } catch { /* some browsers block this; focus is enough */ }
        }
        break;
      case "add-meal":
        openDialog(ui.mealDialog, ui.mealTime);
        break;
      case "add-workout":
        openDialog(ui.workoutDialog, ui.workoutTime);
        break;
    }

    // On mobile the menu floats over the page, so close it after a choice.
    if (mobileNav.matches) closeAllMenus();
  });
});

document.addEventListener("click", (event) => {
  if (mobileNav.matches && !event.target.closest(".nav-group")) closeAllMenus();
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const openGroup = document.querySelector(".nav-group.open");
  if (openGroup) {
    setMenuOpen(openGroup, false);
    openGroup.querySelector(".nav-tab").focus();
  }
});

mobileNav.addEventListener("change", () => closeAllMenus());

// Highlight the right tab if the page loads with a section in the URL.
const initialSection = location.hash.slice(1);
if (TAB_FOR_SECTION[initialSection]) setActiveTab(TAB_FOR_SECTION[initialSection]);

function openDialog(dialog, timeInput) {
  setCurrentTime(timeInput);
  dialog.showModal();
}

document.getElementById("addMealButton").addEventListener("click", () => {
  openDialog(ui.mealDialog, ui.mealTime);
});
document.getElementById("mealsAddLink").addEventListener("click", () => {
  openDialog(ui.mealDialog, ui.mealTime);
});
document.getElementById("addWorkoutButton").addEventListener("click", () => {
  openDialog(ui.workoutDialog, ui.workoutTime);
});
document.getElementById("workoutAddLink").addEventListener("click", () => {
  openDialog(ui.workoutDialog, ui.workoutTime);
});

document.addEventListener("click", (event) => {
  const closeButton = event.target.closest("[data-close]");
  if (closeButton) {
    document.getElementById(closeButton.dataset.close).close();
  }
});

ui.mealForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(ui.mealForm);
  const meal = {
    id: makeId(),
    name: String(form.get("name")).trim(),
    type: String(form.get("type")),
    time: String(form.get("time")),
    calories: Number(form.get("calories")),
    protein: Number(form.get("protein")),
    fat: Number(form.get("fat")),
    sugar: Number(form.get("sugar")),
  };

  if (
    !meal.name ||
    !meal.time ||
    [meal.calories, meal.protein, meal.fat, meal.sugar].some((value) => !Number.isFinite(value) || value < 0)
  ) {
    showToast("Please enter valid meal details.");
    return;
  }

  getDayData().meals.push(meal);
  saveState();
  render();
  ui.mealForm.reset();
  ui.mealDialog.close();
  showToast("Meal saved.");
});

ui.workoutForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(ui.workoutForm);
  const workout = {
    id: makeId(),
    type: String(form.get("type")),
    time: String(form.get("time")),
    duration: Number(form.get("duration")),
  };

  if (!workout.type || !workout.time || !Number.isInteger(workout.duration) || workout.duration < 1) {
    showToast("Please enter valid workout details.");
    return;
  }

  getDayData().workouts.push(workout);
  saveState();
  render();
  ui.workoutForm.reset();
  ui.workoutDialog.close();
  showToast("Workout saved.");
});

ui.selectedDate.value = currentDate;
ui.selectedDate.addEventListener("change", () => {
  if (!ui.selectedDate.value) return;
  currentDate = ui.selectedDate.value;
  render();
});

document.getElementById("todayButton").addEventListener("click", () => {
  currentDate = getTodayKey();
  ui.selectedDate.value = currentDate;
  render();
});

const savedGoal = Number(appState.calorieGoal);
if (Array.from(ui.calorieGoal.options).some((option) => Number(option.value) === savedGoal)) {
  ui.calorieGoal.value = String(savedGoal);
}
appState.calorieGoal = Number(ui.calorieGoal.value);
ui.calorieGoal.addEventListener("change", () => {
  appState.calorieGoal = Number(ui.calorieGoal.value);
  saveState();
  render();
});

render();