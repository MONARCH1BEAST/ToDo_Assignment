const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Multer config for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext && mime) return cb(null, true);
    cb(new Error('Only image files are allowed'));
  },
});

// In-memory data store (replace with a real DB in production)
let tasks = [];
let nextId = 1;

// ─── Routes ─────────────────────────────────────────────

// GET all tasks
app.get('/api/tasks', (req, res) => {
  const { filter } = req.query;
  let result = [...tasks];
  if (filter === 'completed') result = result.filter(t => t.completed);
  if (filter === 'pending') result = result.filter(t => !t.completed);
  res.json(result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

// GET single task
app.get('/api/tasks/:id', (req, res) => {
  const task = tasks.find(t => t.id === parseInt(req.params.id));
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

// POST create task
app.post('/api/tasks', upload.single('image'), (req, res) => {
  const { title, notes, priority } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Title is required' });
  }
  const task = {
    id: nextId++,
    title: title.trim(),
    notes: notes || '',
    priority: priority || 'medium',
    completed: false,
    image: req.file ? `/uploads/${req.file.filename}` : null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  tasks.push(task);
  res.status(201).json(task);
});

// PUT update task
app.put('/api/tasks/:id', upload.single('image'), (req, res) => {
  const idx = tasks.findIndex(t => t.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Task not found' });

  const { title, notes, priority, completed } = req.body;
  const existing = tasks[idx];

  // Delete old image if a new one is uploaded
  if (req.file && existing.image) {
    const oldPath = path.join(__dirname, existing.image);
    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }

  tasks[idx] = {
    ...existing,
    title: title !== undefined ? title.trim() : existing.title,
    notes: notes !== undefined ? notes : existing.notes,
    priority: priority !== undefined ? priority : existing.priority,
    completed: completed !== undefined ? completed === 'true' || completed === true : existing.completed,
    image: req.file ? `/uploads/${req.file.filename}` : existing.image,
    updatedAt: new Date().toISOString(),
  };

  res.json(tasks[idx]);
});

// PATCH toggle completion
app.patch('/api/tasks/:id/toggle', (req, res) => {
  const task = tasks.find(t => t.id === parseInt(req.params.id));
  if (!task) return res.status(404).json({ error: 'Task not found' });
  task.completed = !task.completed;
  task.updatedAt = new Date().toISOString();
  res.json(task);
});

// DELETE task
app.delete('/api/tasks/:id', (req, res) => {
  const idx = tasks.findIndex(t => t.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Task not found' });

  const task = tasks[idx];
  if (task.image) {
    const imgPath = path.join(__dirname, task.image);
    if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
  }

  tasks.splice(idx, 1);
  res.json({ message: 'Task deleted', id: task.id });
});

// DELETE all completed tasks
app.delete('/api/tasks/completed/all', (req, res) => {
  const completed = tasks.filter(t => t.completed);
  completed.forEach(task => {
    if (task.image) {
      const imgPath = path.join(__dirname, task.image);
      if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
    }
  });
  const deleted = completed.length;
  tasks = tasks.filter(t => !t.completed);
  res.json({ message: `Deleted ${deleted} completed tasks` });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', tasks: tasks.length, uptime: process.uptime() });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n✅ Todo API running at http://localhost:${PORT}`);
  console.log(`   GET    /api/tasks`);
  console.log(`   POST   /api/tasks`);
  console.log(`   PUT    /api/tasks/:id`);
  console.log(`   PATCH  /api/tasks/:id/toggle`);
  console.log(`   DELETE /api/tasks/:id\n`);
});
