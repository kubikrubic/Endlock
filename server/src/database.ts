import { DatabaseSync } from 'node:sqlite'
import { resolve } from 'node:path'
import { DATA_DIRECTORY } from './config'

export const db = new DatabaseSync(
  resolve(DATA_DIRECTORY, 'endlock.db')
)

db.exec('PRAGMA foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    location TEXT NOT NULL,
    score INTEGER NOT NULL,
    hero_level INTEGER NOT NULL,
    kills INTEGER NOT NULL,
    duration REAL NOT NULL,
    victory INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`)