
/* =========================================
   STUDYFLOW - APPLICATION LOGIC
   HTML + CSS + VANILLA JAVASCRIPT
========================================= */

"use strict";

/* =========================================
   1. APPLICATION DATA
========================================= */

const STORAGE_KEY = "studyflow_data";

const defaultData = {
    courses: [],
    assignments: [],
    sessions: []
};

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (!saved) {
            return structuredClone(defaultData);
        }

        const parsed = JSON.parse(saved);

        return {
            courses: Array.isArray(parsed.courses) ? parsed.courses : [],
            assignments: Array.isArray(parsed.assignments) ? parsed.assignments : [],
            sessions: Array.isArray(parsed.sessions) ? parsed.sessions : []
        };
    } catch (error) {
        console.error("Could not load saved data:", error);
        return structuredClone(defaultData);
    }
}

let appData = loadData();

let currentFilter = "all";
let currentPage = "dashboard";

/* =========================================
   2. DOM ELEMENTS
========================================= */

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");

const modalOverlay = document.getElementById("modalOverlay");
const modalBody = document.getElementById("modalBody");
const modalClose = document.getElementById("modalClose");

const navigationLinks = document.querySelectorAll(".nav-link");
const pages = document.querySelectorAll(".page");

/* =========================================
   3. HELPER FUNCTIONS
========================================= */

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    } catch (error) {
        console.error("Could not save data:", error);
        alert("Your browser could not save the data. Check available storage.");
    }
}

function generateId() {
    return crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function formatDate(dateString) {
    if (!dateString) return "No date";

    const date = new Date(dateString + "T00:00:00");

    if (Number.isNaN(date.getTime())) return "Invalid date";

    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

function getTodayString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getCourseName(courseId) {
    const course = appData.courses.find(item => item.id === courseId);
    return course ? course.name : "General study";
}

function getCourseProgress(courseId) {
    const tasks = appData.assignments.filter(
        task => task.courseId === courseId
    );

    if (tasks.length === 0) return 0;

    const completed = tasks.filter(task => task.completed).length;

    return Math.round((completed / tasks.length) * 100);
}

function getStudyHours() {
    return appData.sessions.reduce(
        (total, session) => total + Number(session.duration || 0),
        0
    );
}

/* =========================================
   4. DATE AND GREETING
========================================= */

function updateDate() {
    const dateElement = document.getElementById("todayDate");

    if (dateElement) {
        dateElement.textContent = new Date().toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric"
        });
    }
}

function updateGreeting() {
    const heading = document.querySelector(".welcome-section h1");

    if (!heading) return;

    const hour = new Date().getHours();

    let greeting = "Good to see you";

    if (hour < 12) {
        greeting = "Good morning";
    } else if (hour < 18) {
        greeting = "Good afternoon";
    } else {
        greeting = "Good evening";
    }

    heading.innerHTML = `${greeting}, Student! <span>✦</span>`;
}

/* =========================================
   5. PAGE NAVIGATION
========================================= */

function navigateTo(pageName) {
    const targetPage = document.getElementById(pageName);

    if (!targetPage || !targetPage.classList.contains("page")) {
        return;
    }

    currentPage = pageName;

    pages.forEach(page => {
        page.classList.toggle("active", page.id === pageName);
    });

    navigationLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.page === pageName
        );
    });

    const breadcrumb = document.querySelector(".breadcrumb strong");

    if (breadcrumb) {
        const activeLink = document.querySelector(
            `.nav-link[data-page="${pageName}"]`
        );

        breadcrumb.textContent = activeLink
            ? activeLink.querySelector("span").textContent
            : "Dashboard";
    }

    sidebar.classList.remove("open");

    window.location.hash = pageName;

    renderAll();
}

navigationLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        navigateTo(link.dataset.page);
    });
});

// Support browser back and forward navigation.
window.addEventListener("hashchange", () => {
    const pageName = window.location.hash.replace("#", "");

    if (pageName) {
        navigateTo(pageName);
    }
});

/* =========================================
   6. MOBILE SIDEBAR
========================================= */

menuToggle.addEventListener("click", () => {
    sidebar.classList.toggle("open");
});

/* =========================================
   7. MODAL MANAGEMENT
========================================= */

function openModal(content) {
    modalBody.innerHTML = content;
    modalOverlay.classList.add("show");

    const firstInput = modalBody.querySelector(
        "input:not([type='hidden']), select, textarea"
    );

    if (firstInput) {
        firstInput.focus();
    }
}

function closeModal() {
    modalOverlay.classList.remove("show");
    modalBody.innerHTML = "";
}

modalClose.addEventListener("click", closeModal);

modalOverlay.addEventListener("click", event => {
    if (event.target === modalOverlay) {
        closeModal();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeModal();
    }
});

/* =========================================
   8. COURSE MANAGEMENT
========================================= */

function showCourseForm(courseId = null) {
    const existingCourse = courseId
        ? appData.courses.find(course => course.id === courseId)
        : null;

    if (courseId && !existingCourse) return;

    const isEditing = Boolean(existingCourse);

    openModal(`
        <h2>${isEditing ? "Edit Course" : "Add New Course"}</h2>
        <p class="modal-subtitle">
            ${isEditing
                ? "Update your course information."
                : "Add a subject to your learning workspace."}
        </p>

        <form id="courseForm">
            <div class="form-group">
                <label for="courseName">Course Name *</label>
                <input
                    id="courseName"
                    name="name"
                    type="text"
                    maxlength="80"
                    placeholder="e.g. Software Engineering"
                    value="${escapeHTML(existingCourse?.name || "")}"
                    required
                >
            </div>

            <div class="form-group">
                <label for="courseInstructor">Instructor</label>
                <input
                    id="courseInstructor"
                    name="instructor"
                    type="text"
                    maxlength="80"
                    placeholder="Instructor's name"
                    value="${escapeHTML(existingCourse?.instructor || "")}"
                >
            </div>

            <div class="form-group">
                <label for="courseDescription">Description</label>
                <textarea
                    id="courseDescription"
                    name="description"
                    maxlength="300"
                    placeholder="What will you learn in this course?"
                >${escapeHTML(existingCourse?.description || "")}</textarea>
            </div>

            <button class="primary-button modal-submit" type="submit">
                ${isEditing ? "Save Changes" : "Create Course"}
            </button>
        </form>
    `);

    document.getElementById("courseForm").addEventListener("submit", event => {
        event.preventDefault();

        const formData = new FormData(event.currentTarget);

        const name = formData.get("name").trim();

        if (!name) {
            alert("Please enter a course name.");
            return;
        }

        const courseData = {
            name,
            instructor: formData.get("instructor").trim(),
            description: formData.get("description").trim()
        };

        if (existingCourse) {
            Object.assign(existingCourse, courseData);
        } else {
            appData.courses.push({
                id: generateId(),
                ...courseData,
                createdAt: new Date().toISOString()
            });
        }

        saveData();
        closeModal();
        renderAll();
    });
}

document.getElementById("addCourseBtn").addEventListener("click", () => {
    showCourseForm();
});

/* =========================================
   9. ASSIGNMENT MANAGEMENT
========================================= */

function showTaskForm(taskId = null) {
    const existingTask = taskId
        ? appData.assignments.find(task => task.id === taskId)
        : null;

    if (taskId && !existingTask) return;

    const isEditing = Boolean(existingTask);

    const courseOptions = appData.courses.map(course => `
        <option
            value="${escapeHTML(course.id)}"
            ${existingTask?.courseId === course.id ? "selected" : ""}
        >
            ${escapeHTML(course.name)}
        </option>
    `).join("");

    openModal(`
        <h2>${isEditing ? "Edit Assignment" : "New Assignment"}</h2>
        <p class="modal-subtitle">
            Keep your academic tasks organized.
        </p>

        <form id="taskForm">

            <div class="form-group">
                <label for="taskTitle">Assignment Title *</label>
                <input
                    type="text"
                    id="taskTitle"
                    name="title"
                    maxlength="100"
                    placeholder="e.g. Complete chapter one"
                    value="${escapeHTML(existingTask?.title || "")}"
                    required
                >
            </div>

            <div class="form-group">
                <label for="taskCourse">Related Course</label>
                <select id="taskCourse" name="courseId">
                    <option value="">General study</option>
                    ${courseOptions}
                </select>
            </div>

            <div class="form-group">
                <label for="taskDueDate">Due Date *</label>
                <input
                    type="date"
                    id="taskDueDate"
                    name="dueDate"
                    min="${getTodayString()}"
                    value="${escapeHTML(existingTask?.dueDate || "")}"
                    required
                >
            </div>

            <div class="form-group">
                <label for="taskPriority">Priority</label>
                <select id="taskPriority" name="priority">
                    <option value="Low" ${existingTask?.priority === "Low" ? "selected" : ""}>Low</option>
                    <option value="Medium" ${!existingTask || existingTask.priority === "Medium" ? "selected" : ""}>Medium</option>
                    <option value="High" ${existingTask?.priority === "High" ? "selected" : ""}>High</option>
                </select>
            </div>

            <button class="primary-button modal-submit" type="submit">
                ${isEditing ? "Save Changes" : "Add Assignment"}
            </button>
        </form>
    `);

    document.getElementById("taskForm").addEventListener("submit", event => {
        event.preventDefault();

        const formData = new FormData(event.currentTarget);

        const title = formData.get("title").trim();
        const dueDate = formData.get("dueDate");

        if (!title || !dueDate) {
            alert("Please complete all required fields.");
            return;
        }

        if (dueDate < getTodayString()) {
            alert("Please choose today or a future due date.");
            return;
        }

        const taskData = {
            title,
            courseId: formData.get("courseId"),
            dueDate,
            priority: formData.get("priority")
        };

        if (existingTask) {
            Object.assign(existingTask, taskData);
        } else {
            appData.assignments.push({
                id: generateId(),
                ...taskData,
                completed: false,
                createdAt: new Date().toISOString()
            });
        }

        saveData();
        closeModal();
        renderAll();
    });
}

document.getElementById("addTaskBtn").addEventListener("click", () => {
    showTaskForm();
});

document.getElementById("quickAddBtn").addEventListener("click", () => {
    showTaskForm();
});

/* =========================================
   10. STUDY SESSION MANAGEMENT
========================================= */

function showSessionForm() {
    const courseOptions = appData.courses.map(course => `
        <option value="${escapeHTML(course.id)}">
            ${escapeHTML(course.name)}
        </option>
    `).join("");

    openModal(`
        <h2>Schedule Study Session</h2>
        <p class="modal-subtitle">
            Plan your next focused learning session.
        </p>

        <form id="sessionForm">

            <div class="form-group">
                <label for="sessionTitle">Session Title *</label>
                <input
                    type="text"
                    id="sessionTitle"
                    name="title"
                    maxlength="100"
                    placeholder="e.g. Practice JavaScript"
                    required
                >
            </div>

            <div class="form-group">
                <label for="sessionCourse">Course</label>
                <select id="sessionCourse" name="courseId">
                    <option value="">General study</option>
                    ${courseOptions}
                </select>
            </div>

            <div class="form-group">
                <label for="sessionDate">Study Date *</label>
                <input
                    type="date"
                    id="sessionDate"
                    name="date"
                    min="${getTodayString()}"
                    value="${getTodayString()}"
                    required
                >
            </div>

            <div class="form-group">
                <label for="sessionTime">Start Time *</label>
                <input
                    type="time"
                    id="sessionTime"
                    name="time"
                    value="09:00"
                    required
                >
            </div>

            <div class="form-group">
                <label for="sessionDuration">Duration (hours) *</label>
                <input
                    type="number"
                    id="sessionDuration"
                    name="duration"
                    min="0.25"
                    max="12"
                    step="0.25"
                    value="1"
                    required
                >
            </div>

            <button class="primary-button modal-submit" type="submit">
                Schedule Session
            </button>
        </form>
    `);

    document.getElementById("sessionForm").addEventListener("submit", event => {
        event.preventDefault();

        const formData = new FormData(event.currentTarget);

        const title = formData.get("title").trim();
        const date = formData.get("date");
        const time = formData.get("time");
        const duration = Number(formData.get("duration"));

        if (!title || !date || !time || !Number.isFinite(duration)) {
            alert("Please complete all required fields.");
            return;
        }

        if (date < getTodayString()) {
            alert("Please choose today or a future date.");
            return;
        }

        if (duration < 0.25 || duration > 12) {
            alert("Duration must be between 0.25 and 12 hours.");
            return;
        }

        appData.sessions.push({
            id: generateId(),
            title,
            courseId: formData.get("courseId"),
            date,
            time,
            duration,
            createdAt: new Date().toISOString()
        });

        saveData();
        closeModal();
        renderAll();
    });
}

document.getElementById("addSessionBtn").addEventListener("click", showSessionForm);

/* =========================================
   11. COURSE RENDERING
========================================= */

function renderCourses() {
    const courseGrid = document.getElementById("courseGrid");
    const dashboardCourses = document.getElementById("dashboardCourses");

    if (appData.courses.length === 0) {
        courseGrid.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-book-open"></i>
                <p>No courses yet. Add your first course!</p>
            </div>
        `;

        dashboardCourses.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-book-open"></i>
                <p>No courses added yet.</p>
            </div>
        `;

        return;
    }

    courseGrid.innerHTML = appData.courses.map(course => {
        const progress = getCourseProgress(course.id);

        return `
            <article class="course-item">
                <div class="course-icon">
                    <i class="fa-solid fa-book-open"></i>
                </div>

                <h3>${escapeHTML(course.name)}</h3>

                <p>
                    ${escapeHTML(course.instructor || "No instructor added")}
                </p>

                <p>${escapeHTML(course.description || "No description provided.")}</p>

                <div class="course-progress">
                    <div class="course-progress-header">
                        <span>Task completion</span>
                        <strong>${progress}%</strong>
                    </div>

                    <div class="progress-track">
                        <div class="progress-fill" style="width:${progress}%"></div>
                    </div>
                </div>

                <div class="item-actions">
                    <button class="small-action" data-action="edit-course" data-id="${escapeHTML(course.id)}">
                        <i class="fa-solid fa-pen"></i> Edit
                    </button>

                    <button class="small-action danger" data-action="delete-course" data-id="${escapeHTML(course.id)}">
                        <i class="fa-solid fa-trash"></i> Delete
                    </button>
                </div>
            </article>
        `;
    }).join("");

    dashboardCourses.innerHTML = appData.courses.slice(0, 4).map(course => `
        <div class="course-row">
            <div class="course-icon">
                <i class="fa-solid fa-book"></i>
            </div>

            <div class="course-row-details">
                <h4>${escapeHTML(course.name)}</h4>
                <p>${getCourseProgress(course.id)}% tasks completed</p>
            </div>

            <span class="course-percent">${getCourseProgress(course.id)}%</span>
        </div>
    `).join("");
}

/* =========================================
   12. ASSIGNMENT RENDERING
========================================= */

function getTaskStatus(task) {
    if (task.completed) return "Completed";

    if (task.dueDate < getTodayString()) return "Overdue";

    return "Pending";
}

function renderAssignments() {
    const assignmentList = document.getElementById("assignmentList");

    let tasks = [...appData.assignments];

    if (currentFilter === "pending") {
        tasks = tasks.filter(task => !task.completed);
    } else if (currentFilter === "completed") {
        tasks = tasks.filter(task => task.completed);
    }

    tasks.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    if (tasks.length === 0) {
        assignmentList.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-clipboard-check"></i>
                <p>No assignments found.</p>
            </div>
        `;
        return;
    }

    assignmentList.innerHTML = tasks.map(task => `
        <div class="assignment-item ${task.completed ? "completed" : ""}">
            <input
                type="checkbox"
                class="task-check"
                data-action="toggle-task"
                data-id="${escapeHTML(task.id)}"
                ${task.completed ? "checked" : ""}
                aria-label="Mark ${escapeHTML(task.title)} complete"
            >

            <div class="assignment-details">
                <h4>${escapeHTML(task.title)}</h4>

                <p>
                    ${escapeHTML(getCourseName(task.courseId))}
                    · Due ${formatDate(task.dueDate)}
                </p>

                <span class="status-pill ${getTaskStatus(task).toLowerCase()}">
                    ${getTaskStatus(task)}
                </span>

                <span class="priority-pill ${task.priority.toLowerCase()}">
                    ${escapeHTML(task.priority)} priority
                </span>
            </div>

            <div class="item-actions">
                <button class="small-action" data-action="edit-task" data-id="${escapeHTML(task.id)}" aria-label="Edit assignment">
                    <i class="fa-solid fa-pen"></i>
                </button>

                <button class="small-action danger" data-action="delete-task" data-id="${escapeHTML(task.id)}" aria-label="Delete assignment">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        </div>
    `).join("");
}

/* =========================================
   13. DASHBOARD TASKS
========================================= */

function renderDashboardTasks() {
    const dashboardTasks = document.getElementById("dashboardTasks");

    const upcomingTasks = appData.assignments
        .filter(task => !task.completed)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 5);

    if (upcomingTasks.length === 0) {
        dashboardTasks.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-clipboard-check"></i>
                <p>No upcoming tasks.</p>
            </div>
        `;
        return;
    }

    dashboardTasks.innerHTML = upcomingTasks.map(task => `
        <div class="task-item">
            <div class="task-details">
                <h4>${escapeHTML(task.title)}</h4>
                <p>${formatDate(task.dueDate)} · ${escapeHTML(getCourseName(task.courseId))}</p>
            </div>

            <input
                type="checkbox"
                class="task-check"
                data-action="toggle-task"
                data-id="${escapeHTML(task.id)}"
                aria-label="Complete task"
            >
        </div>
    `).join("");
}

/* =========================================
   14. STUDY SESSION RENDERING
========================================= */

function renderSessions() {
    const sessionList = document.getElementById("sessionList");

    const sessions = [...appData.sessions].sort((a, b) => {
        const dateA = `${a.date}T${a.time}`;
        const dateB = `${b.date}T${b.time}`;

        return dateA.localeCompare(dateB);
    });

    if (sessions.length === 0) {
        sessionList.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-calendar"></i>
                <p>No study sessions scheduled yet.</p>
            </div>
        `;
        return;
    }

    sessionList.innerHTML = sessions.map(session => `
        <div class="session-item">
            <div class="session-details">
                <h4>${escapeHTML(session.title)}</h4>

                <p>
                    ${formatDate(session.date)}
                    · ${escapeHTML(session.time)}
                    · ${escapeHTML(session.duration)} hours
                </p>

                <p>${escapeHTML(getCourseName(session.courseId))}</p>
            </div>

            <button
                class="small-action danger"
                data-action="delete-session"
                data-id="${escapeHTML(session.id)}"
                aria-label="Delete study session"
            >
                <i class="fa-solid fa-trash"></i>
            </button>
        </div>
    `).join("");
}

/* =========================================
   15. DASHBOARD STATISTICS
========================================= */

function renderStatistics() {
    const totalCourses = appData.courses.length;

    const pendingTasks = appData.assignments.filter(
        task => !task.completed
    ).length;

    const completedTasks = appData.assignments.filter(
        task => task.completed
    ).length;

    const studyHours = getStudyHours();

    document.getElementById("courseCount").textContent = totalCourses;

    document.getElementById("pendingCount").textContent = pendingTasks;

    document.getElementById("completedCount").textContent = completedTasks;

    document.getElementById("studyHours").textContent =
        `${Number(studyHours.toFixed(2))}h`;
}

/* =========================================
   16. PROGRESS ANALYTICS
========================================= */

function renderProgress() {
    const totalTasks = appData.assignments.length;

    const completedTasks = appData.assignments.filter(
        task => task.completed
    ).length;

    const completionRate = totalTasks === 0
        ? 0
        : Math.round((completedTasks / totalTasks) * 100);

    document.getElementById("completionRate").textContent =
        `${completionRate}%`;

    document.getElementById("totalSessions").textContent =
        appData.sessions.length;

    document.getElementById("overallProgress").style.width =
        `${completionRate}%`;

    const message = document.getElementById("progressMessage");

    if (totalTasks === 0) {
        message.textContent =
            "Start adding assignments to track your progress.";
    } else if (completionRate === 100) {
        message.textContent =
            "Amazing! You have completed all your assignments.";
    } else {
        message.textContent =
            `You've completed ${completedTasks} of ${totalTasks} assignments. Keep going!`;
    }
}

/* =========================================
   17. TASK ACTIONS
========================================= */

function toggleTask(taskId) {
    const task = appData.assignments.find(item => item.id === taskId);

    if (!task) return;

    task.completed = !task.completed;

    saveData();
    renderAll();
}

function deleteTask(taskId) {
    const confirmed = confirm("Are you sure you want to delete this assignment?");

    if (!confirmed) return;

    appData.assignments = appData.assignments.filter(
        task => task.id !== taskId
    );

    saveData();
    renderAll();
}

function deleteCourse(courseId) {
    const confirmed = confirm(
        "Delete this course? Its assignments and study sessions will remain, but will become general study items."
    );

    if (!confirmed) return;

    appData.courses = appData.courses.filter(
        course => course.id !== courseId
    );

    appData.assignments.forEach(task => {
        if (task.courseId === courseId) {
            task.courseId = "";
        }
    });

    appData.sessions.forEach(session => {
        if (session.courseId === courseId) {
            session.courseId = "";
        }
    });

    saveData();
    renderAll();
}

function deleteSession(sessionId) {
    const confirmed = confirm("Delete this study session?");

    if (!confirmed) return;

    appData.sessions = appData.sessions.filter(
        session => session.id !== sessionId
    );

    saveData();
    renderAll();
}

/* =========================================
   18. EVENT DELEGATION
========================================= */

// One event listener handles actions on dynamically
// created course, assignment and session elements.

document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    switch (action) {
        case "edit-course":
            showCourseForm(id);
            break;

        case "delete-course":
            deleteCourse(id);
            break;

        case "edit-task":
            showTaskForm(id);
            break;

        case "delete-task":
            deleteTask(id);
            break;

        case "delete-session":
            deleteSession(id);
            break;
    }
});

// Handle completion checkboxes.
document.addEventListener("change", event => {
    if (event.target.dataset.action === "toggle-task") {
        toggleTask(event.target.dataset.id);
    }
});

/* =========================================
   19. ASSIGNMENT FILTERS
========================================= */

document.querySelectorAll(".filter-btn").forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;

        document.querySelectorAll(".filter-btn").forEach(btn => {
            btn.classList.toggle("active", btn === button);
        });

        renderAssignments();
    });
});

/* =========================================
   20. RENDER EVERYTHING
========================================= */

function renderAll() {
    renderCourses();
    renderAssignments();
    renderDashboardTasks();
    renderSessions();
    renderStatistics();
    renderProgress();
}

/* =========================================
   21. APPLICATION STARTUP
========================================= */

function initializeApp() {
    updateDate();
    updateGreeting();

    const initialPage = window.location.hash.replace("#", "");

    if (initialPage && document.getElementById(initialPage)?.classList.contains("page")) {
        navigateTo(initialPage);
    } else {
        navigateTo("dashboard");
    }

    renderAll();

    console.log("StudyFlow initialized successfully!");
}

initializeApp();
