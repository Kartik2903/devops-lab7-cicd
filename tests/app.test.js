const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const db = require('../db');

test('Phase 1: public/index.html exists and has SprintBoard title', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /<title>SprintBoard/);
});

test('Phase 2: public/styles.css defines design tokens and kanban grid', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'styles.css'), 'utf8');
  assert.match(css, /--primary:\s*#1d4ed8/);
  assert.match(css, /\.kanban-grid/);
});

test('Phase 3: public/app.js implements board rendering and task actions', () => {
  const js = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
  assert.match(js, /function renderBoard/);
  assert.match(js, /function moveTask/);
});

test('Phase 4: db CRUD operations create, update, and delete tasks', () => {
  const created = db.createTask({
    title: 'CI/CD Automated Test Task',
    priority: 'high',
    points: 3,
    assignee: 'Tester',
    status: 'backlog'
  });
  assert.ok(created.id);
  const updated = db.updateTaskStatus(created.id, 'done');
  assert.equal(updated.status, 'done');
  const deleted = db.deleteTask(created.id);
  assert.equal(deleted, true);
});
