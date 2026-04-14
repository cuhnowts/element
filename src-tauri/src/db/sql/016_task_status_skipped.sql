-- Extend tasks.status CHECK to allow 'skipped' and 'cancelled'.
-- Prior CHECK silently rejected update_task_status(id, 'skipped'), which is
-- why Catch Up's Skip action did not persist (frontend's optimistic removal
-- hid the SQLite constraint error). See: CatchUpDialog.handleSkip.

PRAGMA foreign_keys=OFF;

CREATE TABLE tasks_new (
    id TEXT PRIMARY KEY,
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    theme_id TEXT REFERENCES themes(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    context TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK(status IN ('pending', 'in-progress', 'complete', 'blocked', 'skipped', 'cancelled')),
    priority TEXT NOT NULL DEFAULT 'medium'
        CHECK(priority IN ('urgent', 'high', 'medium', 'low')),
    external_path TEXT,
    due_date TEXT,
    scheduled_date TEXT,
    scheduled_time TEXT,
    duration_minutes INTEGER,
    recurrence_rule TEXT,
    estimated_minutes INTEGER,
    phase_id TEXT REFERENCES phases(id) ON DELETE SET NULL,
    source TEXT NOT NULL DEFAULT 'user'
        CHECK(source IN ('user', 'sync')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

INSERT INTO tasks_new SELECT
    id, project_id, theme_id, title, description, context, status, priority,
    external_path, due_date, scheduled_date, scheduled_time,
    duration_minutes, recurrence_rule, estimated_minutes,
    phase_id, source, created_at, updated_at
FROM tasks;

DROP TABLE tasks;
ALTER TABLE tasks_new RENAME TO tasks;

CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
CREATE INDEX IF NOT EXISTS idx_tasks_theme_id ON tasks(theme_id);
CREATE INDEX IF NOT EXISTS idx_tasks_phase_id ON tasks(phase_id);

PRAGMA foreign_keys=ON;
