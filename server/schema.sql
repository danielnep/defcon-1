CREATE TABLE IF NOT EXISTS installations (
 id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pilots (
 installation_id TEXT NOT NULL REFERENCES installations(id),
 pilot_id TEXT NOT NULL, name TEXT NOT NULL,
 PRIMARY KEY (installation_id,pilot_id)
);
CREATE TABLE IF NOT EXISTS pilot_state (
 installation_id TEXT NOT NULL, pilot_id TEXT NOT NULL,
 category TEXT NOT NULL CHECK(category IN ('progress','inventory','rewards','history','checkpoint')),
 payload TEXT NOT NULL CHECK(json_valid(payload)), revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0),
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(installation_id,pilot_id,category),
 FOREIGN KEY(installation_id,pilot_id) REFERENCES pilots(installation_id,pilot_id)
);
CREATE TABLE IF NOT EXISTS installation_settings (
 installation_id TEXT PRIMARY KEY REFERENCES installations(id),
 payload TEXT NOT NULL CHECK(json_valid(payload)),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0),
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
