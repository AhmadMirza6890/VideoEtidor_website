import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const DB_PATH = path.join(process.cwd(), 'data', 'clipline.db')

let db: Database.Database | null = null

export function getDb(): Database.Database {
  if (!db) {
    const dir = path.dirname(DB_PATH)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    db = new Database(DB_PATH)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    initializeSchema(db)
  }
  return db
}

function initializeSchema(db: Database.Database) {
  db.exec(`
    -- Users table extends Supabase auth
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      password_hash TEXT DEFAULT '',
      role TEXT DEFAULT 'user' CHECK(role IN ('user', 'admin')),
      storage_used BIGINT DEFAULT 0,
      storage_limit BIGINT DEFAULT 1073741824, -- 1GB free tier
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Subscription plans
    CREATE TABLE IF NOT EXISTS plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      price_monthly INTEGER NOT NULL, -- cents
      price_yearly INTEGER NOT NULL,
      stripe_price_id_monthly TEXT,
      stripe_price_id_yearly TEXT,
      storage_limit BIGINT NOT NULL,
      max_projects INTEGER NOT NULL,
      max_team_members INTEGER DEFAULT 1,
      features TEXT DEFAULT '[]', -- JSON array
      is_active INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- User subscriptions
    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      plan_id TEXT NOT NULL REFERENCES plans(id),
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'canceled', 'past_due', 'trialing', 'expired')),
      stripe_subscription_id TEXT,
      current_period_start TEXT,
      current_period_end TEXT,
      trial_ends_at TEXT,
      canceled_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Projects
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL DEFAULT 'Untitled Project',
      description TEXT DEFAULT '',
      thumbnail_url TEXT DEFAULT '',
      width INTEGER DEFAULT 1920,
      height INTEGER DEFAULT 1080,
      fps INTEGER DEFAULT 30,
      duration REAL DEFAULT 0,
      data TEXT DEFAULT '{}', -- JSON timeline data
      template_id TEXT,
      folder_id TEXT,
      is_archived INTEGER DEFAULT 0,
      is_favorite INTEGER DEFAULT 0,
      is_trashed INTEGER DEFAULT 0,
      version INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Project folders
    CREATE TABLE IF NOT EXISTS folders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      parent_id TEXT REFERENCES folders(id) ON DELETE CASCADE,
      color TEXT DEFAULT '#6366f1',
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Media assets
    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('video', 'audio', 'image', 'gif', 'svg', 'font', 'other')),
      url TEXT NOT NULL,
      thumbnail_url TEXT,
      size BIGINT DEFAULT 0,
      width INTEGER,
      height INTEGER,
      duration REAL,
      mime_type TEXT,
      folder_id TEXT,
      is_stock INTEGER DEFAULT 0,
      source TEXT DEFAULT 'upload',
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Templates
    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      thumbnail_url TEXT,
      category TEXT,
      data TEXT NOT NULL DEFAULT '{}',
      duration REAL DEFAULT 0,
      width INTEGER DEFAULT 1920,
      height INTEGER DEFAULT 1080,
      is_premium INTEGER DEFAULT 0,
      usage_count INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Template categories
    CREATE TABLE IF NOT EXISTS template_categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      icon TEXT DEFAULT 'folder',
      sort_order INTEGER DEFAULT 0
    );

    -- Exports
    CREATE TABLE IF NOT EXISTS exports (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'processing', 'completed', 'failed')),
      format TEXT DEFAULT 'mp4',
      resolution TEXT DEFAULT '1080p',
      fps INTEGER DEFAULT 30,
      file_url TEXT,
      file_size BIGINT,
      duration REAL,
      error_message TEXT,
      started_at TEXT,
      completed_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Comments/Collaboration
    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      parent_id TEXT REFERENCES comments(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      timestamp REAL, -- video timestamp
      resolved INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Notifications
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT,
      data TEXT DEFAULT '{}',
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- API keys for integrations
    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      key_hash TEXT NOT NULL,
      permissions TEXT DEFAULT '["read"]',
      last_used_at TEXT,
      expires_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Audit logs
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      resource_type TEXT,
      resource_id TEXT,
      details TEXT DEFAULT '{}',
      ip_address TEXT,
      user_agent TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);
    CREATE INDEX IF NOT EXISTS idx_projects_folder ON projects(folder_id);
    CREATE INDEX IF NOT EXISTS idx_assets_user ON assets(user_id);
    CREATE INDEX IF NOT EXISTS idx_assets_project ON assets(project_id);
    CREATE INDEX IF NOT EXISTS idx_exports_user ON exports(user_id);
    CREATE INDEX IF NOT EXISTS idx_exports_project ON exports(project_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
    CREATE INDEX IF NOT EXISTS idx_comments_project ON comments(project_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);
  `)

  // Seed default plans if empty
  const planCount = db.prepare('SELECT COUNT(*) as count FROM plans').get() as { count: number }
  if (planCount.count === 0) {
    const insertPlan = db.prepare(`
      INSERT INTO plans (id, name, description, price_monthly, price_yearly, storage_limit, max_projects, max_team_members, features, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    insertPlan.run(
      'free', 'Free', 'Perfect for getting started with video editing',
      0, 0, 1073741824, 10, 1,
      JSON.stringify(['720p export', 'Basic editing tools', '5 templates', '1GB storage']),
      0
    )
    insertPlan.run(
      'pro', 'Pro', 'For content creators who need more power',
      1499, 14990, 10737418240, 100, 3,
      JSON.stringify(['4K export', 'Advanced editing tools', 'All templates', '10GB storage', 'Premium effects', 'Priority support']),
      1
    )
    insertPlan.run(
      'enterprise', 'Enterprise', 'For teams and businesses',
      4999, 49990, 107374182400, -1, 10,
      JSON.stringify(['8K export', 'All Pro features', '100GB storage', 'Unlimited projects', 'Team collaboration', 'Custom branding', 'API access', 'Dedicated support']),
      2
    )
  }

  // Seed template categories if empty
  const catCount = db.prepare('SELECT COUNT(*) as count FROM template_categories').get() as { count: number }
  if (catCount.count === 0) {
    const insertCat = db.prepare(`
      INSERT INTO template_categories (id, name, slug, icon, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `)
    const categories = [
      ['intro', 'Intros', 'intros', 'play', 0],
      ['outro', 'Outros', 'outros', 'square', 1],
      ['social', 'Social Media', 'social-media', 'instagram', 2],
      ['yt', 'YouTube', 'youtube', 'youtube', 3],
      ['slideshow', 'Slideshows', 'slideshows', 'images', 4],
      ['promo', 'Promotional', 'promotional', 'megaphone', 5],
      ['edu', 'Educational', 'educational', 'book-open', 6],
      ['gaming', 'Gaming', 'gaming', 'gamepad-2', 7],
    ]
    for (const cat of categories) {
      insertCat.run(...cat)
    }
  }

  // Seed sample templates
  const tmplCount = db.prepare('SELECT COUNT(*) as count FROM templates').get() as { count: number }
  if (tmplCount.count === 0) {
    const insertTpl = db.prepare(`
      INSERT INTO templates (id, name, description, category, data, duration, width, height, is_premium)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    insertTpl.run('modern-intro', 'Modern Intro', 'Clean animated intro with dynamic text', 'intro',
      JSON.stringify({ clips: [], transitions: [], textOverlays: [{ text: 'Your Title Here', style: { fontSize: 48, color: '#ffffff' } }] }),
      5, 1920, 1080, 1)
    insertTpl.run('yt-outro', 'YouTube Outro', 'Classic YouTube end screen with subscribe button', 'outro',
      JSON.stringify({ clips: [], textOverlays: [{ text: 'Subscribe', style: { fontSize: 36, color: '#ff0000' } }] }),
      10, 1920, 1080, 0)
    insertTpl.run('ig-story', 'Instagram Story', 'Vertical template for Instagram stories', 'social',
      JSON.stringify({ clips: [], textOverlays: [{ text: 'Swipe Up!', style: { fontSize: 32, color: '#ffffff' } }] }),
      15, 1080, 1920, 0)
  }
}

export function closeDb() {
  if (db) {
    db.close()
    db = null
  }
}