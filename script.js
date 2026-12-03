
const SUBJECTS = [
  { name: "Latin", icon: "🏛️" },
  { name: "Grec", icon: "🏺" },
  { name: "SVT", icon: "🌿" },
  { name: "Physique-Chimie", icon: "⚗️" },
  { name: "Technologie", icon: "💻" },
  { name: "Français", icon: "✍️" },
  { name: "Mathématiques", icon: "📐" },
  { name: "Histoire", icon: "🏰" },
  { name: "Géographie", icon: "🌍" },
  { name: "EMC", icon: "🤝" },
  { name: "Musique", icon: "🎵" },
  { name: "Anglais", icon: "🇬🇧" }
];

const STORAGE_KEY = "revigo_v2_courses";
const SETTINGS_KEY = "revigo_v2_settings";
const PROGRESS_KEY = "revigo_v2_progress";

let courses = loadJSON(STORAGE_KEY, []);
let settings = loadJSON(SETTINGS_KEY, { accent: "#9274d8", soft: "#eee8ff" });
let progress = loadJSON(PROGRESS_KEY, { streak: 0, lastVisit: "" });

function loadJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function saveCourses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function saveProgress() {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getSubject(name) {
  return SUBJECTS.find(subject => subject.name === name) || {
    name: name || "Autre",
    icon: "📘"
  };
}

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function yesterdayOf(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  date.setDate(date.getDate() - 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function registerStudy() {
  const today = getToday();

  if (progress.lastVisit !== today) {
    if (progress.lastVisit === yesterdayOf(today)) {
      progress.streak += 1;
    } else {
      progress.streak = 1;
    }

    progress.lastVisit = today;
    saveProgress();
    updateStats();
  }
}

function updateStats() {
  const streak = progress.streak || 0;
  const count = courses.length;
  const streakText = streak + (streak > 1 ? " jours" : " jour");

  document.getElementById("courseCount").textContent = count;
  document.getElementById("streakCount").textContent = streakText;
  document.getElementById("sideStreak").textContent = streakText;
  document.getElementById("settingsStreak").textContent = streakText;

  document.getElementById("sideStreakText").textContent =
    streak === 0 ? "Commence aujourd'hui !" :
    streak === 1 ? "Une première journée réussie !" :
    "Continue sur ta lancée !";
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

const PAGE_INFO = {
  home: ["Bonjour ! 👋", "Prêt à apprendre quelque chose aujourd'hui ?"],
  courses: ["Mes cours 📚", "Retrouve toutes tes leçons au même endroit."],
  subjects: ["Mes matières 🗂️", "Choisis une matière pour explorer tes cours."],
  add: ["Créer une fiche ✍️", "Ajoute une nouvelle leçon à ta bibliothèque."],
  settings: ["Paramètres ⚙️", "Personnalise ton espace de révision."],
  reader: ["Lecture du cours 📖", "Prends le temps de comprendre les notions."]
};

function showPage(page) {
  document.querySelectorAll(".page").forEach(section => {
    section.classList.add("hidden");
  });

  const target = document.getElementById(page + "Page");
  if (target) target.classList.remove("hidden");

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  const info = PAGE_INFO[page] || PAGE_INFO.home;
  document.getElementById("pageTitle").textContent = info[0];
  document.getElementById("pageSubtitle").textContent = info[1];

  if (page === "courses") renderCourses();
  if (page === "subjects") renderSubjects();
  if (page === "home") renderRecentCourses();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function fillSubjectSelectors() {
  const options = SUBJECTS.map(subject =>
    `<option value="${escapeHTML(subject.name)}">${escapeHTML(subject.name)}</option>`
  ).join("");

  document.getElementById("newSubject").innerHTML = options;
  document.getElementById("subjectFilter").innerHTML =
    '<option value="">Toutes les matières</option>' + options;
}

function renderRecentCourses() {
  const container = document.getElementById("recentCourses");
  const recent = [...courses].slice(-3).reverse();

  if (!recent.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div style="font-size:30px">📖</div>
        <h3>Ta bibliothèque est encore vide</h3>
        <p>Ajoute ton premier cours pour commencer tes révisions.</p>
        <button class="primary-btn" onclick="showPage('add')">Créer mon premier cours</button>
      </div>`;
    return;
  }

  container.innerHTML = recent.map(courseCardHTML).join("");
}

function courseCardHTML(course) {
  const subject = getSubject(course.subject);

  return `
    <article class="course-card" onclick="openCourse('${escapeHTML(course.id)}')">
      <span class="course-icon">${subject.icon}</span>
      <h3>${escapeHTML(course.title)}</h3>
      <p>${escapeHTML(course.summary)}</p>
      <div class="course-meta">${escapeHTML(course.subject)}</div>
    </article>`;
}

function renderCourses() {
  const search = document.getElementById("courseSearch").value.trim().toLowerCase();
  const subject = document.getElementById("subjectFilter").value;

  const filtered = [...courses].reverse().filter(course => {
    const matchesSearch =
      course.title.toLowerCase().includes(search) ||
      course.summary.toLowerCase().includes(search);

    return matchesSearch && (!subject || course.subject === subject);
  });

  document.getElementById("allCourses").innerHTML = filtered.length
    ? filtered.map(courseCardHTML).join("")
    : `<div class="empty-state">
        <div style="font-size:30px">🔎</div>
        <h3>Aucun cours trouvé</h3>
        <p>Essaie une autre recherche ou ajoute une nouvelle fiche.</p>
      </div>`;
}

function renderSubjects() {
  const container = document.getElementById("subjectGrid");

  container.innerHTML = SUBJECTS.map(subject => {
    const count = courses.filter(course => course.subject === subject.name).length;

    return `
      <button class="subject-card" onclick="filterBySubject('${escapeHTML(subject.name)}')">
        <span class="subject-icon">${subject.icon}</span>
        <span>
          <b>${escapeHTML(subject.name)}</b>
          <small>${count} cours</small>
        </span>
      </button>`;
  }).join("");
}

function filterBySubject(subject) {
  document.getElementById("subjectFilter").value = subject;
  showPage("courses");
}

function openCourse(id) {
  const course = courses.find(item => item.id === id);
  if (!course) return;

  registerStudy();

  const subject = getSubject(course.subject);
  const sections = [
    ["Résumé du cours", course.summary],
    ["Définitions importantes", course.definitions],
    ["Formules et règles à retenir", course.rules],
    ["Méthode", course.method],
    ["Exemple", course.example]
  ];

  const content = sections
    .filter(section => section[1] && section[1].trim())
    .map(section => `
      <section class="reader-section">
        <h3>${section[0]}</h3>
        <p>${escapeHTML(section[1])}</p>
      </section>`
    ).join("");

  document.getElementById("courseReader").innerHTML = `
    <div class="reader-subject">${subject.icon} ${escapeHTML(course.subject)}</div>
    <h2>${escapeHTML(course.title)}</h2>
    <p class="muted">Fiche de révision Révi'Go</p>
    ${content}
    <div style="display:flex;justify-content:flex-end;margin-top:22px">
      <button class="delete-btn" onclick="deleteCourse('${escapeHTML(course.id)}')">
        Supprimer ce cours
      </button>
    </div>`;

  document.querySelectorAll(".page").forEach(page => page.classList.add("hidden"));
  document.getElementById("readerPage").classList.remove("hidden");
  document.getElementById("pageTitle").textContent = "Lecture du cours 📖";
  document.getElementById("pageSubtitle").textContent = "Bonne révision !";
  document.querySelectorAll(".nav-btn").forEach(button => button.classList.remove("active"));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteCourse(id) {
  if (!confirm("Veux-tu vraiment supprimer ce cours ?")) return;

  courses = courses.filter(course => course.id !== id);
  saveCourses();
  updateStats();
  showToast("Cours supprimé.");
  showPage("courses");
}

function createCourse(data) {
  const title = String(data.title || "").trim();
  const subject = String(data.subject || "").trim();
  const summary = String(data.summary || "").trim();

  if (!title || !subject || !summary) {
    throw new Error("Le titre, la matière et le résumé sont obligatoires.");
  }

  const course = {
    id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()),
    title,
    subject,
    summary,
    definitions: String(data.definitions || ""),
    rules: String(data.rules || ""),
    method: String(data.method || ""),
    example: String(data.example || ""),
    createdAt: new Date().toISOString()
  };

  courses.push(course);
  saveCourses();
  updateStats();
  return course;
}

document.getElementById("courseForm").addEventListener("submit", event => {
  event.preventDefault();

  try {
    createCourse({
      title: document.getElementById("newTitle").value,
      subject: document.getElementById("newSubject").value,
      summary: document.getElementById("newSummary").value,
      definitions: document.getElementById("newDefinitions").value,
      rules: document.getElementById("newRules").value,
      method: document.getElementById("newMethod").value,
      example: document.getElementById("newExample").value
    });

    event.target.reset();
    showToast("Ton cours a bien été enregistré !");
    showPage("courses");
  } catch (error) {
    showToast(error.message);
  }
});

function normalizeImportedCourse(item) {
  return {
    title: item.title,
    subject: item.subject,
    summary: item.summary,
    definitions: item.definitions || item.definition || "",
    rules: item.rules || item.formulas || "",
    method: item.method || "",
    example: item.example || ""
  };
}

function importCourse() {
  const raw = document.getElementById("importData").value.trim();
  if (!raw) {
    showToast("Colle d'abord un cours à importer.");
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [parsed];

    if (!list.length) throw new Error("Aucun cours trouvé.");

    list.forEach(item => createCourse(normalizeImportedCourse(item)));

    document.getElementById("importData").value = "";
    showToast(list.length + (list.length > 1 ? " cours importés !" : " cours importé !"));
    showPage("courses");
  } catch (error) {
    showToast("Import impossible : vérifie le JSON et les champs obligatoires.");
  }
}

function exportCourses() {
  const blob = new Blob([JSON.stringify(courses, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "revigo-mes-cours.json";
  link.click();
  URL.revokeObjectURL(url);
  showToast("Export de tes cours lancé.");
}

function hexToSoft(hex) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);

  const mix = value => Math.round(value * .16 + 255 * .84);
  return `#${[mix(r), mix(g), mix(b)].map(v => v.toString(16).padStart(2, "0")).join("")}`;
}

function applyTheme() {
  document.documentElement.style.setProperty("--accent", settings.accent);
  document.documentElement.style.setProperty("--accent-soft", settings.soft);
  document.getElementById("customColor").value = settings.accent;
}

function setTheme(accent, soft) {
  settings = { accent, soft };
  saveSettings();
  applyTheme();
  showToast("Thème mis à jour !");
}

function customTheme(color) {
  setTheme(color, hexToSoft(color));
}

function initializeApp() {
  fillSubjectSelectors();
  applyTheme();
  updateStats();
  renderRecentCourses();
  renderSubjects();

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("./sw.js").catch(error => {
      console.warn("Service worker non disponible :", error);
    });
  }
}

initializeApp();
