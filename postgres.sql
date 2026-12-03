-- Taskly PostgreSQL schema
-- Run this in the PostgreSQL database you create for Taskly.

CREATE TABLE IF NOT EXISTS tasks (
    id SERIAL PRIMARY KEY,
    title VARCHAR NOT NULL,
    description VARCHAR NOT NULL,
    completed BOOLEAN DEFAULT FALSE
);
