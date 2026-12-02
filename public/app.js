const COLUMNS = ['backlog', 'in-progress', 'review', 'done'];
const STATUS_LABELS = {
  backlog: 'Backlog',
  'in-progress': 'In Progress',
  review: 'In Review',
  done: 'Done'
};

let tasks = [];
let apiConnected = false;

const el = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getFilteredTasks() {
  const q = el('search-input').value.trim().toLowerCase();
  const prio = el('priority-filter').value;
  return tasks.filter((t) => {
    const matchesQuery =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.assignee.toLowerCase().includes(q);
    const matchesPrio = prio === 'all' || t.priority === prio;
    return matchesQuery && matchesPrio;
  });
}

function renderKPIs() {
  const total = tasks.length;
  const inProg = tasks.filter((t) => t.status === 'in-progress').length;
  const points = tasks.reduce((sum, t) => sum + Number(t.points || 0), 0);
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const rate = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  el('kpi-total').textContent = total;
  el('kpi-progress').textContent = inProg;
  el('kpi-points').textContent = points;
  el('kpi-rate').textContent = `${rate}%`;
}

function renderBoard() {
  const filtered = getFilteredTasks();
  for (const col of COLUMNS) {
    const colTasks = filtered.filter((t) => t.status === col);
    el(`count-${col}`).textContent = colTasks.length;
    const container = el(`col-${col}`);
    if (colTasks.length === 0) {
      container.innerHTML = '<p style="font-size:0.8rem;color:#6b7280;text-align:center;margin:24px 0;">No tasks</p>';
      continue;
    }
    const idx = COLUMNS.indexOf(col);
    container.innerHTML = colTasks
      .map((t) => {
        const prevBtn = idx > 0 ? `<button class="icon-btn" data-move="${t.id}" data-dir="-1" title="Move left">←</button>` : '';
        const nextBtn = idx < COLUMNS.length - 1 ? `<button class="icon-btn" data-move="${t.id}" data-dir="1" title="Move right">→</button>` : '';
        return `
          <article class="task-card">
            <div class="task-top">
              <span class="prio-badge prio-${escapeHtml(t.priority)}">${escapeHtml(t.priority)}</span>
              <span class="task-points">${escapeHtml(t.points)} pts</span>
            </div>
            <h3 class="task-title">${escapeHtml(t.title)}</h3>
            <div class="task-footer">
              <span>${escapeHtml(t.assignee)}</span>
              <div class="task-actions">
                ${prevBtn}
                ${nextBtn}
                <button class="icon-btn icon-btn-del" data-del="${t.id}" title="Delete">×</button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }
  renderKPIs();
  renderAnalytics();
}

function renderChartBars(containerId, items) {
  const max = Math.max(1, ...items.map((i) => i.count));
  el(containerId).innerHTML = items
    .map(
      (i) => `
      <div class="chart-row">
        <span>${escapeHtml(i.label)}</span>
        <div class="chart-track">
          <div class="chart-fill" style="width:${Math.round((i.count / max) * 100)}%"></div>
        </div>
        <strong>${i.count}</strong>
      </div>`
    )
    .join('');
}

function renderAnalytics() {
  renderChartBars(
    'status-chart',
    COLUMNS.map((c) => ({
      label: STATUS_LABELS[c],
      count: tasks.filter((t) => t.status === c).length
    }))
  );
  renderChartBars(
    'priority-chart',
    ['critical', 'high', 'medium', 'low'].map((p) => ({
      label: p.charAt(0).toUpperCase() + p.slice(1),
      count: tasks.filter((t) => t.priority === p).length
    }))
  );
}

async function loadHealth() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    el('backend-status-text').textContent = `API Online (Phase ${data.phase || '?'})`;
    const details = Object.entries(data)
      .map(([k, v]) => `<div class="meta-row"><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(typeof v === 'object' ? JSON.stringify(v) : v)}</dd></div>`)
      .join('');
    el('health-details').innerHTML = details;
  } catch {
    el('backend-status-text').textContent = 'API Offline';
  }
}

async function loadTasks() {
  try {
    const res = await fetch('/api/tasks');
    if (!res.ok) throw new Error('Tasks API not ready yet');
    tasks = await res.json();
    apiConnected = true;
  } catch {
    apiConnected = false;
    tasks = [
      { id: '1', title: 'Configure Jenkins declarative pipeline', priority: 'high', points: 5, assignee: 'Kartik', status: 'done' },
      { id: '2', title: 'Design SprintBoard Kanban CSS grid', priority: 'medium', points: 3, assignee: 'Kartik', status: 'in-progress' },
      { id: '3', title: 'Wire Express REST API & JSON DB', priority: 'critical', points: 8, assignee: 'Kartik', status: 'backlog' }
    ];
  }
  renderBoard();
}

async function moveTask(id, dir) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  const nextStatus = COLUMNS[COLUMNS.indexOf(task.status) + dir];
  if (!nextStatus) return;

  if (apiConnected) {
    const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus })
    });
    if (res.ok) {
      const updated = await res.json();
      tasks = tasks.map((t) => (t.id === id ? updated : t));
    }
  } else {
    task.status = nextStatus;
  }
  renderBoard();
}

async function deleteTask(id) {
  if (apiConnected) {
    await fetch(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }
  tasks = tasks.filter((t) => t.id !== id);
  renderBoard();
}

// Navigation
document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.view-section').forEach((v) => v.classList.remove('active'));
    btn.classList.add('active');
    const view = btn.dataset.view;
    el(`view-${view}`).classList.add('active');
    el('view-title').textContent = btn.textContent.trim();
  });
});

// Filters
el('search-input').addEventListener('input', renderBoard);
el('priority-filter').addEventListener('change', renderBoard);

// Board delegated actions
document.querySelector('.kanban-grid').addEventListener('click', (e) => {
  const moveBtn = e.target.closest('[data-move]');
  if (moveBtn) {
    moveTask(moveBtn.dataset.move, Number(moveBtn.dataset.dir));
    return;
  }
  const delBtn = e.target.closest('[data-del]');
  if (delBtn) {
    deleteTask(delBtn.dataset.del);
  }
});

// Modal handling
function closeModal() {
  el('task-modal').hidden = true;
  el('task-form').reset();
}

el('new-task-btn').addEventListener('click', () => {
  el('task-modal').hidden = false;
  el('task-title-input').focus();
});
el('close-modal-btn').addEventListener('click', closeModal);
el('cancel-modal-btn').addEventListener('click', closeModal);

el('task-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    title: el('task-title-input').value.trim(),
    priority: el('task-priority-input').value,
    points: Number(el('task-points-input').value),
    assignee: el('task-assignee-input').value.trim(),
    status: el('task-status-input').value
  };
  if (apiConnected) {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const created = await res.json();
      tasks.unshift(created);
    }
  } else {
    tasks.unshift({ id: String(Date.now()), ...payload });
  }
  closeModal();
  renderBoard();
});

loadHealth();
loadTasks();
