-- HuntOS Autonomous Job Hunter Schema

CREATE TABLE IF NOT EXISTS candidate (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  full_name TEXT NOT NULL,
  email TEXT,
  location TEXT NOT NULL DEFAULT 'Chile',
  languages TEXT NOT NULL DEFAULT '["Español","Inglés técnico"]',
  years_experience INTEGER NOT NULL DEFAULT 5,
  summary TEXT,
  skills TEXT NOT NULL DEFAULT '[]',
  leadership INTEGER NOT NULL DEFAULT 1,
  preferred_remote TEXT NOT NULL DEFAULT 'remote',
  min_salary_usd INTEGER DEFAULT 60000,
  target_technologies TEXT NOT NULL DEFAULT '[]',
  target_companies TEXT NOT NULL DEFAULT '[]',
  cv_base TEXT,
  keywords TEXT NOT NULL DEFAULT '[]',
  strategy_notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS companies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  website TEXT,
  careers_url TEXT,
  industry TEXT,
  size TEXT,
  funding TEXT,
  ceo TEXT,
  culture TEXT,
  tech_stack TEXT DEFAULT '[]',
  benefits TEXT,
  glassdoor_rating REAL,
  news_summary TEXT,
  product TEXT,
  stability_score INTEGER DEFAULT 50,
  research_json TEXT DEFAULT '{}',
  researched_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  external_id TEXT NOT NULL,
  source TEXT NOT NULL,
  title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  company_id INTEGER,
  url TEXT NOT NULL,
  description TEXT,
  location TEXT,
  remote_type TEXT, -- remote | hybrid | onsite | unknown
  salary_min INTEGER,
  salary_max INTEGER,
  salary_currency TEXT DEFAULT 'USD',
  salary_raw TEXT,
  technologies TEXT DEFAULT '[]',
  seniority TEXT,
  published_at TEXT,
  fingerprint TEXT NOT NULL UNIQUE,
  score INTEGER,
  score_breakdown TEXT DEFAULT '{}',
  decision TEXT, -- auto_apply | pending_approval | discard
  status TEXT NOT NULL DEFAULT 'new', -- new | analyzed | applied | discarded | expired
  salary_changed INTEGER DEFAULT 0,
  previous_salary_raw TEXT,
  is_duplicate INTEGER DEFAULT 0,
  duplicate_of INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  FOREIGN KEY (duplicate_of) REFERENCES jobs(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_external ON jobs(source, external_id);
CREATE INDEX IF NOT EXISTS idx_jobs_score ON jobs(score DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_decision ON jobs(decision);
CREATE INDEX IF NOT EXISTS idx_jobs_published ON jobs(published_at);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id INTEGER NOT NULL UNIQUE,
  company_name TEXT NOT NULL,
  applied_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  -- draft | pending_approval | applied | screening | interview | offer | rejected | accepted | withdrawn
  stage TEXT DEFAULT 'preparation',
  contact_name TEXT,
  contact_email TEXT,
  recruiter_linkedin TEXT,
  probability REAL DEFAULT 0.5,
  observations TEXT DEFAULT '',
  last_interaction TEXT,
  cv_variant TEXT,
  cover_letter TEXT,
  rejection_reason TEXT,
  offer_salary INTEGER,
  offer_details TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (job_id) REFERENCES jobs(id)
);

CREATE INDEX IF NOT EXISTS idx_apps_status ON applications(status);

CREATE TABLE IF NOT EXISTS search_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at TEXT,
  sources_queried TEXT DEFAULT '[]',
  jobs_found INTEGER DEFAULT 0,
  jobs_new INTEGER DEFAULT 0,
  jobs_updated INTEGER DEFAULT 0,
  auto_applied INTEGER DEFAULT 0,
  pending INTEGER DEFAULT 0,
  discarded INTEGER DEFAULT 0,
  errors TEXT DEFAULT '[]',
  status TEXT DEFAULT 'running' -- running | completed | failed
);

CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL, -- new_job | salary_change | new_company | emerging_tech | high_score
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  job_id INTEGER,
  company_id INTEGER,
  read INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (job_id) REFERENCES jobs(id),
  FOREIGN KEY (company_id) REFERENCES companies(id)
);

CREATE TABLE IF NOT EXISTS learning_insights (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER,
  cause TEXT NOT NULL,
  action_taken TEXT NOT NULL,
  keyword_changes TEXT DEFAULT '[]',
  ranking_changes TEXT DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (application_id) REFERENCES applications(id)
);

CREATE TABLE IF NOT EXISTS agent_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level TEXT NOT NULL DEFAULT 'info',
  action TEXT NOT NULL,
  details TEXT DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
