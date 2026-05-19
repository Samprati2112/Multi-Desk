(() => {
  const addTaskBtn = document.getElementById("addTaskBtn");
  const clearCompletedBtn = document.getElementById("clearCompletedBtn");
  const clearAllBtn = document.getElementById("clearAllBtn");
  const taskList = document.getElementById("taskList");
  const newTaskInput = document.getElementById("newTaskInput");
  const statsText = document.getElementById("statsText");
  const progressBar = document.getElementById("progressBar");
  const progressLabel = document.getElementById("progressLabel");
  const filterAllBtn = document.getElementById("filterAll");
  const filterActiveBtn = document.getElementById("filterActive");
  const filterCompletedBtn = document.getElementById("filterCompleted");

  const STORAGE_FILE = "todo.txt";
  let tasks = [];
  let currentFilter = "all";

  function createTask(text) {
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      text,
      done: false,
      createdAt: Date.now(),
    };
  }

  function filteredTasks() {
    if (currentFilter === "active") return tasks.filter((task) => !task.done);
    if (currentFilter === "completed") return tasks.filter((task) => task.done);
    return tasks;
  }

  function setFilterButtonStyles() {
    const activeClass = "rounded-full px-4 py-1.5 text-sm border border-slate-600 bg-slate-700 text-slate-100";
    const idleClass = "rounded-full px-4 py-1.5 text-sm border border-slate-600 bg-slate-900 text-slate-300";

    filterAllBtn.className = currentFilter === "all" ? activeClass : idleClass;
    filterActiveBtn.className = currentFilter === "active" ? activeClass : idleClass;
    filterCompletedBtn.className = currentFilter === "completed" ? activeClass : idleClass;
  }

  function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter((task) => task.done).length;
    const active = total - completed;
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

    statsText.textContent = `${total} total • ${active} active • ${completed} completed`;
    progressBar.style.width = `${progress}%`;
    progressLabel.textContent = `Progress: ${progress}%`;
  }

  function escapeHtml(value) {
    return value
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  async function saveTasks() {
    await window.fileAPI.write(STORAGE_FILE, JSON.stringify(tasks, null, 2));
  }

  async function loadTasks() {
    const content = await window.fileAPI.read(STORAGE_FILE);
    if (content) {
      try {
        const parsed = JSON.parse(content);
        tasks = Array.isArray(parsed) ? parsed : [];
      } catch (error) {
        console.error("Error parsing tasks:", error);
        tasks = [];
      }
    }

    tasks = tasks.map((task) => ({
      id: task.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      text: typeof task.text === "string" ? task.text : "",
      done: Boolean(task.done),
      createdAt: typeof task.createdAt === "number" ? task.createdAt : Date.now(),
    }));

    renderTasks();
  }

  function renderTasks() {
    const visibleTasks = filteredTasks();

    if (tasks.length === 0) {
      taskList.innerHTML = '<li class="text-center text-slate-500 italic py-8">No tasks yet. Add your first one.</li>';
      updateStats();
      setFilterButtonStyles();
      return;
    }

    if (visibleTasks.length === 0) {
      taskList.innerHTML = '<li class="text-center text-slate-500 italic py-8">No tasks for this filter.</li>';
      updateStats();
      setFilterButtonStyles();
      return;
    }

    taskList.innerHTML = "";
    visibleTasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = "group flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-3 shadow-sm hover:border-slate-500";

      li.innerHTML = `
        <input type="checkbox" class="h-4 w-4 accent-blue-500" data-id="${task.id}" ${task.done ? "checked" : ""}>
        <span
            class="flex-1 rounded px-1 py-0.5 ${task.done ? "line-through text-slate-500" : "text-slate-100"} focus:outline-none focus:ring-1 focus:ring-blue-500"
            contenteditable="true"
            spellcheck="false"
            data-id="${task.id}">${escapeHtml(task.text)}</span>
        <button class="delete-btn rounded-md p-2 text-slate-400 hover:text-rose-300 hover:bg-rose-500/10" data-id="${task.id}" title="Delete task">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      `;

      taskList.appendChild(li);
    });

    updateStats();
    setFilterButtonStyles();
  }

  function addTask() {
    const text = newTaskInput.value.trim();
    if (!text) return;
    tasks.unshift(createTask(text));
    newTaskInput.value = "";
    void saveTasks();
    renderTasks();
  }

  addTaskBtn.addEventListener("click", addTask);
  newTaskInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addTask();
  });

  taskList.addEventListener("click", (e) => {
    const checkbox = e.target.closest('input[type="checkbox"]');
    if (checkbox) {
      const id = checkbox.dataset.id;
      const task = tasks.find((item) => item.id === id);
      if (!task) return;

      task.done = checkbox.checked;
      void saveTasks();
      renderTasks();
      return;
    }

    const deleteBtn = e.target.closest(".delete-btn");
    if (deleteBtn) {
      const id = deleteBtn.dataset.id;
      tasks = tasks.filter((task) => task.id !== id);
      void saveTasks();
      renderTasks();
    }
  });

  taskList.addEventListener("blur", (e) => {
    const editable = e.target.closest("[contenteditable='true']");
    if (!editable) return;

    const id = editable.dataset.id;
    const task = tasks.find((item) => item.id === id);
    if (!task) return;

    const updatedText = editable.textContent.trim();
    if (!updatedText) {
      tasks = tasks.filter((item) => item.id !== id);
    } else {
      task.text = updatedText;
    }

    void saveTasks();
    renderTasks();
  }, true);

  taskList.addEventListener("keydown", (e) => {
    const editable = e.target.closest("[contenteditable='true']");
    if (!editable) return;

    if (e.key === "Enter") {
      e.preventDefault();
      editable.blur();
    }
  });

  filterAllBtn.addEventListener("click", () => {
    currentFilter = "all";
    renderTasks();
  });

  filterActiveBtn.addEventListener("click", () => {
    currentFilter = "active";
    renderTasks();
  });

  filterCompletedBtn.addEventListener("click", () => {
    currentFilter = "completed";
    renderTasks();
  });

  clearCompletedBtn.addEventListener("click", () => {
    tasks = tasks.filter((task) => !task.done);
    void saveTasks();
    renderTasks();
  });

  clearAllBtn.addEventListener("click", () => {
    tasks = [];
    void saveTasks();
    renderTasks();
  });

  loadTasks();
})();
