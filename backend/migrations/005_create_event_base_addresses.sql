-- The base address chosen for one calendar event from its row. Events without a row here use the
-- base address saved on the user's profile.
CREATE TABLE event_base_addresses (
  google_user_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  base_address TEXT NOT NULL CHECK (length(trim(base_address)) > 0),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (google_user_id, event_id)
);
