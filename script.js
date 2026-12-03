
// ===== DOM Elements =====
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const errorMsg = document.getElementById('error-msg');
const todoList = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const itemsLeft = document.getElementById('items-left');
const filterBtns = document.querySelectorAll('.filter-btn');
const clearCompletedBtn = document.getElementById('clear-completed');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const currentDateEl = document.getElementById('current-date');
const toastEl = document.getElementById('toast');

// ===== Application State =====
const STORAGE_KEY = 'week2_todo_tasks';
let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let currentFilter = 'all';
let toastTimeout;

// ===== Initialize App =====
function init() {
  displayCurrentDate();
  renderTasks();
}

function displayCurrentDate() {
  const options = { weekday: 'long', month: 'short', day: 'numeric' };
  currentDateEl.textContent = new Date().toLocaleDateString('en-US', options);
}

// ===== Save to localStorage =====
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// ===== Feedback Toast =====
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2200);
}

// ===== CREATE: Add New Task =====
todoForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = todoInput.value.trim();

  if (!text) {
    errorMsg.textContent = 'Please enter a task before adding.';
    todoInput.classList.add('input-error');
    todoInput.focus();
    return;
  }

  errorMsg.textContent = '';
  todoInput.classList.remove('input-error');

  const newTask = {
    id: Date.now().toString(),
    text,
    completed: false
  };

  tasks.unshift(newTask);
  saveTasks();
  renderTasks();
  todoInput.value = '';
  showToast('Task added!');
});

// Clear validation error on typing
todoInput.addEventListener('input', () => {
  if (todoInput.value.trim()) {
    errorMsg.textContent = '';
    todoInput.classList.remove('input-error');
  }
});

// ===== READ & RENDER: Update DOM =====
function renderTasks() {
  todoList.innerHTML = '';

  const filteredTasks = tasks.filter((task) => {
    if (currentFilter === 'active') return !task.completed;
    if (currentFilter === 'completed') return task.completed;
    return true;
  });

  if (filteredTasks.length === 0) {
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');
  }

  filteredTasks.forEach((task) => {
    const li = document.createElement('li');
    li.className = `todo-item ${task.completed ? 'completed' : ''}`;
    li.dataset.id = task.id;

    li.innerHTML = `
      <div class="todo-left">
        <input
          type="checkbox"
          class="todo-checkbox"
          ${task.completed ? 'checked' : ''}
          aria-label="Mark task as ${task.completed ? 'incomplete' : 'complete'}"
        />
        <span class="todo-text">${escapeHTML(task.text)}</span>
      </div>
      <div class="todo-actions">
        <button type="button" class="action-btn edit-btn" title="Edit task">Edit</button>
        <button type="button" class="action-btn delete-btn" title="Delete task">Delete</button>
      </div>
    `;

    todoList.appendChild(li);
  });

  updateStats();
}

// Prevent XSS when rendering user input
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ===== Update Counter & Progress Bar =====
function updateStats() {
  const total = tasks.length;
  const completedCount = tasks.filter((t) => t.completed).length;
  const activeCount = total - completedCount;

  itemsLeft.textContent = `${activeCount} ${activeCount === 1 ? 'item' : 'items'} left`;

  const percentage = total === 0 ? 0 : Math.round((completedCount / total) * 100);
  progressBar.style.width = `${percentage}%`;
  progressText.textContent = `${percentage}% Done`;
}

// ===== UPDATE & DELETE: Event Delegation on List =====
todoList.addEventListener('click', (e) => {
  const itemEl = e.target.closest('.todo-item');
  if (!itemEl) return;
  const id = itemEl.dataset.id;

  // Toggle Completed Status
  if (e.target.classList.contains('todo-checkbox') || e.target.classList.contains('todo-text')) {
    toggleTask(id);
  }

  // Delete Task
  if (e.target.classList.contains('delete-btn')) {
    deleteTask(id, itemEl);
  }

  // Edit Task
  if (e.target.classList.contains('edit-btn')) {
    enableInlineEdit(id, itemEl);
  }
});

// Double-click to edit
todoList.addEventListener('dblclick', (e) => {
  if (e.target.classList.contains('todo-text')) {
    const itemEl = e.target.closest('.todo-item');
    if (itemEl) enableInlineEdit(itemEl.dataset.id, itemEl);
  }
});

function toggleTask(id) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
  saveTasks();
  renderTasks();
}

function deleteTask(id, itemEl) {
  itemEl.classList.add('removing');
  setTimeout(() => {
    tasks = tasks.filter((task) => task.id !== id);
    saveTasks();
    renderTasks();
    showToast('Task deleted');
  }, 220);
}

function enableInlineEdit(id, itemEl) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  const leftContainer = itemEl.querySelector('.todo-left');
  const textSpan = itemEl.querySelector('.todo-text');

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'edit-input';
  input.value = task.text;

  leftContainer.replaceChild(input, textSpan);
  input.focus();

  const saveEdit = () => {
    const updatedText = input.value.trim();
    if (updatedText) {
      task.text = updatedText;
      saveTasks();
      showToast('Task updated');
    }
    renderTasks();
  };

  input.addEventListener('blur', saveEdit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveEdit();
    if (e.key === 'Escape') renderTasks();
  });
}

// ===== Filter Tabs =====
filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

// ===== Clear Completed Tasks =====
clearCompletedBtn.addEventListener('click', () => {
  const hasCompleted = tasks.some((t) => t.completed);
  if (!hasCompleted) {
    showToast('No completed tasks to clear');
    return;
  }
  tasks = tasks.filter((t) => !t.completed);
  saveTasks();
  renderTasks();
  showToast('Completed tasks cleared');
});

// Run App
init();