const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'tasks.json');

const DEFAULT_TASKS = [
  { id: 't-101', title: 'Configure Jenkins declarative pipeline', priority: 'high', points: 5, assignee: 'Kartik', status: 'done' },
  { id: 't-102', title: 'Set up GitHub Actions build & Docker smoke test', priority: 'critical', points: 8, assignee: 'Kartik', status: 'done' },
  { id: 't-103', title: 'Implement Kanban board UI & analytics charts', priority: 'medium', points: 5, assignee: 'Aarav', status: 'review' },
  { id: 't-104', title: 'Add REST API & persistent JSON store', priority: 'high', points: 5, assignee: 'Kartik', status: 'in-progress' },
  { id: 't-105', title: 'Capture pipeline screenshots for Lab 7 DOCX', priority: 'medium', points: 3, assignee: 'Diya', status: 'backlog' }
];

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_TASKS, null, 2), 'utf8');
  }
}

function readTasks() {
  ensureDb();
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeTasks(tasks) {
  ensureDb();
  fs.writeFileSync(DB_FILE, JSON.stringify(tasks, null, 2), 'utf8');
}

function createTask({ title, priority = 'medium', points = 3, assignee = 'Unassigned', status = 'backlog' }) {
  const tasks = readTasks();
  const task = {
    id: `t-${crypto.randomUUID().slice(0, 6)}`,
    title: String(title).trim(),
    priority,
    points: Number(points) || 1,
    assignee: String(assignee).trim(),
    status
  };
  tasks.unshift(task);
  writeTasks(tasks);
  return task;
}

function updateTaskStatus(id, status) {
  const tasks = readTasks();
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  tasks[idx].status = status;
  writeTasks(tasks);
  return tasks[idx];
}

function deleteTask(id) {
  const tasks = readTasks();
  const next = tasks.filter((t) => t.id !== id);
  if (next.length === tasks.length) return false;
  writeTasks(next);
  return true;
}

module.exports = { readTasks, createTask, updateTaskStatus, deleteTask };
