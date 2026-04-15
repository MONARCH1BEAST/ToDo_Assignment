# Todo App — Node.js Backend

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the server
npm start

# 3. For development with auto-reload
npm run dev
```

Server runs at: **http://localhost:3001**

---

## API Reference

| Method | Endpoint                      | Description              |
|--------|-------------------------------|--------------------------|
| GET    | /api/tasks                    | Get all tasks            |
| GET    | /api/tasks?filter=completed   | Filter by status         |
| GET    | /api/tasks/:id                | Get single task          |
| POST   | /api/tasks                    | Create task (multipart)  |
| PUT    | /api/tasks/:id                | Update task (multipart)  |
| PATCH  | /api/tasks/:id/toggle         | Toggle completed         |
| DELETE | /api/tasks/:id                | Delete task              |
| DELETE | /api/tasks/completed/all      | Clear all completed      |
| GET    | /api/health                   | Health check             |

---

## POST / PUT Body (multipart/form-data)

| Field    | Type   | Required | Description                      |
|----------|--------|----------|----------------------------------|
| title    | string | Yes      | Task title                       |
| notes    | string | No       | Task description/notes           |
| priority | string | No       | low / medium / high              |
| completed| boolean| No       | true or false (PUT only)         |
| image    | file   | No       | JPEG, PNG, GIF, WebP (max 5MB)   |

---

## Example with curl

```bash
# Create a task
curl -X POST http://localhost:3001/api/tasks \
  -F "title=Buy groceries" \
  -F "notes=Milk, eggs, bread" \
  -F "priority=high"

# Toggle completion
curl -X PATCH http://localhost:3001/api/tasks/1/toggle

# Delete a task
curl -X DELETE http://localhost:3001/api/tasks/1
```

---

## Notes

- Data is stored **in-memory** — restarting clears all tasks.
- For persistence, swap the `tasks` array with SQLite, MongoDB, or PostgreSQL.
- Uploaded images are saved to the `/uploads` folder.
- CORS is open — restrict in production.
