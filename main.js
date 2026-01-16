let appState = {
  currentUser: null,
  tasks: [],
  categories: [],
  currentFilter: "all",
  currentCategory: null,
  editingTaskId: null,
  isLoading: false,
};

async function apiRequest(endpoint, method = "GET", data = null) {
  try {
    const token = localStorage.getItem("authToken");
    const fullUrl = `${API_BASE_URL}${endpoint}`;

    const options = {
      method,
      headers: {
        "Content-Type": "application/json",
      },
    };

    if (token) {
      options.headers["Authorization"] = `Bearer ${token}`;
    }

    if (data) {
      options.body = JSON.stringify(data);
    }

    const response = await fetch(fullUrl, options);

    if (response.status === 401) {
      authManager.logout();
      window.location.href = "./auth/login.html";
      return null;
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`API Error ${response.status}: ${errorText}`);
      return null;
    }

    const result = await response.json();

    return result;
  } catch (error) {
    console.error("[API Exception]", error);
    return null;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  if (!authManager.isLoggedIn()) {
    window.location.href = "./auth/login.html";
    return;
  }
  appState.currentUser = authManager.getCurrentUser();
  document.getElementById(
    "userInfo"
  ).textContent = `Chào ${appState.currentUser.email}`;

  await loadData();
  renderCategories();
  renderTasks();
  populateCategorySelects();

  const taskForm = document.getElementById("taskForm");
  if (taskForm) taskForm.addEventListener("submit", handleAddTask);

  const editForm = document.getElementById("editForm");
  if (editForm) editForm.addEventListener("submit", handleEditTask);
});

async function loadData() {
  appState.isLoading = true;

  const tasksResult = await apiRequest("/todos");

  appState.tasks = tasksResult && tasksResult.data ? tasksResult.data : [];

  const savedCategories = localStorage.getItem("appCategories");
  if (savedCategories) {
    appState.categories = JSON.parse(savedCategories);
  } else {
    appState.categories = getDefaultCategories();
    localStorage.setItem("appCategories", JSON.stringify(appState.categories));
  }

  appState.isLoading = false;
}

function getDefaultCategories() {
  return [
    { id: 1, name: "Công Việc", color: "#667eea" },
    { id: 2, name: "Cá Nhân", color: "#764ba2" },
    { id: 3, name: "Sức Khỏe", color: "#f39c12" },
    { id: 4, name: "Học Tập", color: "#3498db" },
  ];
}

async function addCategory() {
  const input = document.getElementById("newCategoryInput");
  const categoryName = input.value.trim();

  if (!categoryName) {
    alert("Vui lòng nhập tên danh mục");
    return;
  }

  if (
    appState.categories.some(
      (cat) => cat.name.toLowerCase() === categoryName.toLowerCase()
    )
  ) {
    alert("Danh mục này đã tồn tại");
    return;
  }

  const newCategory = {
    id: Date.now(),
    name: categoryName,
    color: getRandomColor(),
  };

  appState.categories.push(newCategory);

  localStorage.setItem("appCategories", JSON.stringify(appState.categories));

  renderCategories();
  populateCategorySelects();
  input.value = "";
  alert("Thêm danh mục thành công!");
}

async function deleteCategory(categoryId) {
  if (
    !confirm(
      "Bạn có chắc muốn xóa danh mục này? Các công việc sẽ không bị xóa."
    )
  ) {
    return;
  }

  appState.categories = appState.categories.filter(
    (cat) => cat.id !== categoryId
  );

  if (appState.currentCategory === categoryId) {
    appState.currentCategory = null;
  }

  localStorage.setItem("appCategories", JSON.stringify(appState.categories));

  renderCategories();
  renderTasks();
  populateCategorySelects();
  alert("Xóa danh mục thành công!");
}

function selectCategory(categoryId) {
  appState.currentCategory =
    appState.currentCategory === categoryId ? null : categoryId;
  renderCategories();
  renderTasks();
}

function renderCategories() {
  const categoryList = document.getElementById("categoryList");
  if (!categoryList) return;

  categoryList.innerHTML = "";
  appState.categories.forEach((category) => {
    const categoryEl = document.createElement("div");
    categoryEl.className = `category-item ${
      appState.currentCategory === category.id ? "active" : ""
    }`;
    categoryEl.innerHTML = `
      <span class="category-item-name" onclick="selectCategory(${category.id})">${category.name}</span>
      <button class="category-item-delete" onclick="deleteCategory(${category.id})">×</button>
    `;
    categoryList.appendChild(categoryEl);
  });
}

function populateCategorySelects() {
  [
    document.getElementById("taskCategory"),
    document.getElementById("editCategory"),
  ].forEach((select) => {
    if (!select) return;
    const currentValue = select.value;
    select.innerHTML = '<option value="">Chọn danh mục</option>';
    appState.categories.forEach((category) => {
      const option = document.createElement("option");
      option.value = category.id;
      option.textContent = category.name;
      select.appendChild(option);
    });
    if (currentValue) select.value = currentValue;
  });
}

function getRandomColor() {
  const colors = [
    "#667eea",
    "#764ba2",
    "#f39c12",
    "#3498db",
    "#e74c3c",
    "#27ae60",
    "#2c3e50",
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

async function handleAddTask(event) {
  event.preventDefault();

  const title = document.getElementById("taskTitle")?.value.trim();
  const description = document.getElementById("taskDescription")?.value.trim();
  const categoryId = document.getElementById("taskCategory")?.value;
  const priority = document.getElementById("taskPriority")?.value;
  const status = document.getElementById("taskStatus")?.value;

  if (!title) {
    alert("Vui lòng nhập tiêu đề công việc");
    return;
  }

  if (!categoryId) {
    alert("Vui lòng chọn danh mục");
    return;
  }

  const newTask = {
    title,
    description,
    categoryId: parseInt(categoryId),
    priority,
    status,
    completed: status === "done",
  };

  const result = await apiRequest("/todos", "POST", newTask);

  if (result && result.data) {
    appState.tasks.push(result.data);
    event.target.reset();
    renderTasks();
  } else {
    alert("Thêm công việc thất bại");
  }
}

async function handleEditTask(event) {
  event.preventDefault();

  const taskId = appState.editingTaskId;
  const title = document.getElementById("editTitle")?.value.trim();
  const description = document.getElementById("editDescription")?.value.trim();
  const categoryId = document.getElementById("editCategory")?.value;
  const priority = document.getElementById("editPriority")?.value;
  const status = document.getElementById("editStatus")?.value;

  const updateData = {
    title,
    description,
    categoryId: parseInt(categoryId),
    priority,
    status,
    completed: status === "done",
  };

  const result = await apiRequest(`/todos/${taskId}`, "PUT", updateData);

  if (result && (result.data || result)) {
    const taskData = result.data || result;
    const taskIndex = appState.tasks.findIndex(
      (t) => t.id === taskId || t._id === taskId
    );
    if (taskIndex > -1) {
      appState.tasks[taskIndex] = taskData;
    }
    renderTasks();
    closeEditModal();
  } else {
    console.error("[handleEditTask] Failed:", result);
    alert("Sửa công việc thất bại");
  }
}

async function deleteTask(taskId) {
  if (!confirm("Bạn có chắc muốn xóa công việc này?")) return;

  const result = await apiRequest(`/todos/${taskId}`, "DELETE");

  if (result && (result.success || result.message || result.data)) {
    appState.tasks = appState.tasks.filter(
      (task) => task.id !== taskId && task._id !== taskId
    );
    renderTasks();
  } else {
    console.error("[deleteTask] Failed:", result);
    alert("Xóa công việc thất bại");
  }
}

async function toggleTaskStatus(taskId) {
  const task = appState.tasks.find((t) => t.id === taskId || t._id === taskId);
  if (!task) {
    console.warn("[toggleTaskStatus] Task not found!");
    return;
  }

  const newStatus = task.completed ? "todo" : "done";
  const updateData = {
    completed: !task.completed,
    status: newStatus,
  };

  const actualId = task._id || task.id;
  const result = await apiRequest(`/todos/${actualId}`, "PUT", updateData);

  if (result && (result.data || result)) {
    const taskData = result.data || result;
    task.completed = taskData.completed;
    task.status = taskData.status;
    renderTasks();
  } else {
    alert("Cập nhật trạng thái thất bại");
  }
}

function openEditModal(taskId) {
  console.log(
    "[openEditModal] Called with taskId:",
    taskId,
    "Type:",
    typeof taskId
  );
  const task = appState.tasks.find((t) => {
    console.log(
      "[openEditModal] Comparing:",
      t.id,
      "vs",
      t._id,
      "with param",
      taskId
    );
    return t.id === taskId || t._id === taskId;
  });

  if (!task) {
    console.warn("[openEditModal] Task not found!");
    return;
  }

  appState.editingTaskId = task._id || task.id;

  document.getElementById("editTitle").value = task.title;
  document.getElementById("editDescription").value = task.description;
  document.getElementById("editCategory").value = task.categoryId;
  document.getElementById("editPriority").value = task.priority;
  document.getElementById("editStatus").value = task.status;
  document.getElementById("editModal").classList.add("active");
}

function closeEditModal() {
  const modal = document.getElementById("editModal");
  if (modal) modal.classList.remove("active");
  appState.editingTaskId = null;
}

function filterByStatus(status) {
  appState.currentFilter = status;
  document
    .querySelectorAll(".filter-btn")
    .forEach((btn) => btn.classList.remove("active"));
  document.querySelector(`[data-filter="${status}"]`)?.classList.add("active");
  renderTasks();
}

function handleSearch() {
  renderTasks();
}

function getFilteredTasks() {
  let filtered = appState.tasks;

  if (appState.currentCategory) {
    filtered = filtered.filter(
      (task) => task.categoryId === appState.currentCategory
    );
  }

  if (appState.currentFilter !== "all") {
    filtered = filtered.filter(
      (task) => task.status === appState.currentFilter
    );
  }

  const searchTerm =
    document.getElementById("searchInput")?.value.toLowerCase() || "";
  if (searchTerm) {
    filtered = filtered.filter(
      (task) =>
        task.title.toLowerCase().includes(searchTerm) ||
        task.description.toLowerCase().includes(searchTerm)
    );
  }

  return filtered;
}

function renderTasks() {
  const tasksContainer = document.getElementById("tasksContainer");
  const noTasks = document.getElementById("noTasks");
  if (!tasksContainer || !noTasks) return;

  const filteredTasks = getFilteredTasks();
  tasksContainer.innerHTML = "";

  if (filteredTasks.length === 0) {
    tasksContainer.style.display = "none";
    noTasks.style.display = "block";
    return;
  }

  noTasks.style.display = "none";
  tasksContainer.style.display = "grid";

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  filteredTasks.sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
  );

  filteredTasks.forEach((task) => {
    const category = appState.categories.find(
      (cat) => cat.id === task.categoryId
    );
    const taskEl = document.createElement("div");
    taskEl.className = `task-card ${
      task.completed ? "status-done" : ""
    } priority-${task.priority}`;
    const formattedDate = new Date(task.createdAt).toLocaleDateString("vi-VN");

    taskEl.innerHTML = `
      <div class="task-header">
        <div class="task-title">${escapeHtml(task.title)}</div>
        <div class="task-badges">
          <span class="badge badge-priority ${
            task.priority === "high" ? "high" : ""
          }">${getPriorityLabel(task.priority)}</span>
          <span class="badge badge-status ${
            task.status === "done" ? "done" : ""
          }">${getStatusLabel(task.status)}</span>
          <span class="badge badge-category">${
            category ? category.name : "N/A"
          }</span>
        </div>
      </div>
      ${
        task.description
          ? `<div class="task-description">${escapeHtml(
              task.description
            )}</div>`
          : ""
      }
      <div class="task-footer">
        <span class="task-date">${formattedDate}</span>
        <div class="task-actions">
          <button class="btn-toggle" onclick="toggleTaskStatus('${
            task._id || task.id
          }')">${task.completed ? "Hoàn tác" : "✓ Hoàn thành"}</button>
          <button class="btn-edit" onclick="openEditModal('${
            task._id || task.id
          }')">✎ Sửa</button>
          <button class="btn-delete" onclick="deleteTask('${
            task._id || task.id
          }')">Xóa</button>
        </div>
      </div>
    `;

    tasksContainer.appendChild(taskEl);
  });
}

function getPriorityLabel(priority) {
  const labels = { high: "🔴 Cao", medium: "🟡 Trung bình", low: "🟢 Thấp" };
  return labels[priority] || priority;
}

function getStatusLabel(status) {
  const labels = { todo: "Sắp làm", doing: "Đang làm", done: "Hoàn thành" };
  return labels[status] || status;
}

function escapeHtml(text) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

function handleLogout() {
  if (confirm("Bạn có chắc muốn đăng xuất?")) {
    authManager.logout();
    window.location.href = "./auth/login.html";
  }
}
