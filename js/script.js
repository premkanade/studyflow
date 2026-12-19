// StudyFlow - Student Study Planner

// Get important HTML elements so JavaScript can work with them.
const taskList = document.getElementById("taskList");
const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");
const taskTitle = document.getElementById("taskTitle");
const taskSubject = document.getElementById("taskSubject");
const taskDate = document.getElementById("taskDate");
const taskPriority = document.getElementById("taskPriority");

const totalCount = document.getElementById("totalCount");
const completedCount = document.getElementById("completedCount");
const pendingCount = document.getElementById("pendingCount");
const progressPercent = document.getElementById("progressPercent");
const progressFill = document.getElementById("progressFill");
const visibleCount = document.getElementById("visibleCount");

let tasks = JSON.parse(localStorage.getItem("studyFlowTasks")) || [];
let currentFilter = "all";
let editingTaskId = null;

// Show today's date in the page heading.
const today = new Date();
document.getElementById("todayLabel").textContent =
  today.toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  }).toUpperCase();

// Open the form for adding a new task.
function openAddModal() {
  editingTaskId = null;
  taskForm.reset();
  document.getElementById("modalTitle").textContent = "Add a new task";
  document.getElementById("saveTaskButton").textContent = "Save task";
  taskDate.value = getTodayDate();
  taskModal.classList.add("show");
  taskModal.setAttribute("aria-hidden", "false");
  taskTitle.focus();
}

// Close the task form.
function closeModal() {
  taskModal.classList.remove("show");
  taskModal.setAttribute("aria-hidden", "true");
  taskForm.reset();
  editingTaskId = null;
}

// Return today's date in YYYY-MM-DD format for the date input.
function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Save the tasks array in the browser.
function saveTasks() {
  localStorage.setItem("studyFlowTasks", JSON.stringify(tasks));
}

// Format a date for a friendly display.
function formatDate(dateString) {
  if (!dateString) return "No due date";
  return new Date(dateString + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric"
  });
}

// Add a new task or update the task currently being edited.
taskForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const title = taskTitle.value.trim();
  const subject = taskSubject.value.trim();

  if (!title || !subject || !taskDate.value) {
    alert("Please fill in all the fields.");
    return;
  }

  if (editingTaskId !== null) {
    tasks = tasks.map(function (task) {
      if (task.id === editingTaskId) {
        return {
          ...task,
          title: title,
          subject: subject,
          date: taskDate.value,
          priority: taskPriority.value
        };
      }
      return task;
    });
  } else {
    const newTask = {
      id: Date.now(),
      title: title,
      subject: subject,
      date: taskDate.value,
      priority: taskPriority.value,
      completed: false
    };
    tasks.unshift(newTask);
  }

  saveTasks();
  renderTasks();
  closeModal();
});

// Create and display task elements.
function renderTasks() {
  taskList.innerHTML = "";

  let filteredTasks = tasks;
  if (currentFilter === "pending") {
    filteredTasks = tasks.filter(task => !task.completed);
  } else if (currentFilter === "completed") {
    filteredTasks = tasks.filter(task => task.completed);
  }

  visibleCount.textContent =
    `${filteredTasks.length} ${filteredTasks.length === 1 ? "task" : "tasks"}`;

  if (filteredTasks.length === 0) {
    const message = currentFilter === "completed"
      ? "No completed tasks yet"
      : currentFilter === "pending"
        ? "You're all caught up!"
        : "Your planner is ready";
    const detail = currentFilter === "all"
      ? "Add your first study task and start planning your day."
      : "Tasks matching this filter will appear here.";
    taskList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">✦</div>
        <strong>${message}</strong>
        <p>${detail}</p>
      </div>`;
  } else {
    filteredTasks.forEach(function (task) {
      const item = document.createElement("article");
      item.className = `task-item ${task.completed ? "is-completed" : ""}`;

      // Build the task row. User-entered text is added using textContent below.
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "task-check";
      checkbox.checked = task.completed;
      checkbox.setAttribute("aria-label", `Mark ${task.title} as completed`);
      checkbox.addEventListener("change", () => toggleTask(task.id));

      const info = document.createElement("div");
      info.className = "task-info";

      const title = document.createElement("p");
      title.className = "task-title";
      title.textContent = task.title;

      const meta = document.createElement("div");
      meta.className = "task-meta";

      const subject = document.createElement("span");
      subject.textContent = task.subject;

      const dueDate = document.createElement("span");
      dueDate.textContent = `Due ${formatDate(task.date)}`;

      meta.append(subject, dueDate);
      info.append(title, meta);

      const priority = document.createElement("span");
      priority.className = `priority ${task.priority}`;
      priority.textContent = task.priority;

      const actions = document.createElement("div");
      actions.className = "task-actions";

      const editButton = document.createElement("button");
      editButton.className = "icon-button";
      editButton.type = "button";
      editButton.textContent = "✎";
      editButton.title = "Edit task";
      editButton.setAttribute("aria-label", "Edit task");
      editButton.addEventListener("click", () => editTask(task.id));

      const deleteButton = document.createElement("button");
      deleteButton.className = "icon-button";
      deleteButton.type = "button";
      deleteButton.textContent = "⌫";
      deleteButton.title = "Delete task";
      deleteButton.setAttribute("aria-label", "Delete task");
      deleteButton.addEventListener("click", () => deleteTask(task.id));

      actions.append(editButton, deleteButton);
      item.append(checkbox, info, priority, actions);
      taskList.appendChild(item);
    });
  }

  updateStatistics();
}

// Update dashboard numbers and progress bar.
function updateStatistics() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const pending = total - completed;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  totalCount.textContent = total;
  completedCount.textContent = completed;
  pendingCount.textContent = pending;
  progressPercent.textContent = `${percentage}%`;
  progressFill.style.width = `${percentage}%`;
}

// Mark a task as completed or pending.
function toggleTask(id) {
  tasks = tasks.map(task =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
  saveTasks();
  renderTasks();
}

// Put an existing task's information back into the form.
function editTask(id) {
  const task = tasks.find(task => task.id === id);
  if (!task) return;

  editingTaskId = id;
  taskTitle.value = task.title;
  taskSubject.value = task.subject;
  taskDate.value = task.date;
  taskPriority.value = task.priority;

  document.getElementById("modalTitle").textContent = "Edit task";
  document.getElementById("saveTaskButton").textContent = "Update task";
  taskModal.classList.add("show");
  taskModal.setAttribute("aria-hidden", "false");
  taskTitle.focus();
}

// Delete a task after asking for confirmation.
function deleteTask(id) {
  const shouldDelete = confirm("Are you sure you want to delete this task?");
  if (!shouldDelete) return;

  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
  renderTasks();
}

// Change which tasks are shown.
document.querySelectorAll(".filter-button").forEach(function (button) {
  button.addEventListener("click", function () {
    document.querySelectorAll(".filter-button").forEach(btn =>
      btn.classList.remove("active")
    );
    button.classList.add("active");
    currentFilter = button.dataset.filter;
    renderTasks();
  });
});

// Connect the buttons to the modal.
document.getElementById("openAddButton").addEventListener("click", openAddModal);
document.getElementById("sectionAddButton").addEventListener("click", openAddModal);
document.getElementById("closeModalButton").addEventListener("click", closeModal);
document.getElementById("cancelButton").addEventListener("click", closeModal);

// Close the modal when the dark background is clicked.
taskModal.addEventListener("click", function (event) {
  if (event.target === taskModal) closeModal();
});

// Display saved tasks when the page first opens.
renderTasks();
