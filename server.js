const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);
const VALID_STATUSES = new Set(['backlog', 'in-progress', 'review', 'done']);
const VALID_PRIORITIES = new Set(['critical', 'high', 'medium', 'low']);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
  const tasks = db.readTasks();
  res.json({
    status: 'ok',
    phase: 4,
    database: 'json-file-store',
    totalTasks: tasks.length,
    message: 'Phase 4: Full-stack SprintBoard with REST API & persistent DB active',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/tasks', (_req, res) => {
  res.json(db.readTasks());
});

app.post('/api/tasks', (req, res) => {
  const { title, priority = 'medium', points = 3, assignee = 'Unassigned', status = 'backlog' } = req.body || {};
  if (!title || typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'Task title is required' });
  }
  if (!VALID_STATUSES.has(status) || !VALID_PRIORITIES.has(priority)) {
    return res.status(400).json({ error: 'Invalid status or priority' });
  }
  const created = db.createTask({ title, priority, points, assignee, status });
  res.status(201).json(created);
});

app.patch('/api/tasks/:id', (req, res) => {
  const { status } = req.body || {};
  if (!VALID_STATUSES.has(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const updated = db.updateTaskStatus(req.params.id, status);
  if (!updated) return res.status(404).json({ error: 'Task not found' });
  res.json(updated);
});

app.delete('/api/tasks/:id', (req, res) => {
  const removed = db.deleteTask(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Task not found' });
  res.status(204).end();
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SprintBoard (Phase 4) listening on port ${PORT}`);
  });
}

module.exports = app;
