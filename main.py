from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import sqlite3

app = FastAPI(title="To-Do List API")

app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/app")
def serve_frontend():
    return FileResponse("static/index.html")


# Database connection
def get_connection():
    conn = sqlite3.connect("todos.db")
    conn.row_factory = sqlite3.Row
    return conn


# Create database table automatically
def create_table():
    conn = get_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            completed BOOLEAN DEFAULT 0
        )
    """)

    conn.commit()
    conn.close()


create_table()


# Request models
class Task(BaseModel):
    title: str
    description: str
    completed: bool = False


class TaskUpdate(BaseModel):
    title: str
    description: str
    completed: bool


# Convert database row into dictionary
def format_task(task):
    return {
        "id": task["id"],
        "title": task["title"],
        "description": task["description"],
        "completed": bool(task["completed"])
    }


# Home endpoint
@app.get("/")
def home():
    return {"message": "Welcome to To-Do List API"}


# Create a task
@app.post("/tasks")
def create_task(task: Task):

    conn = get_connection()

    cursor = conn.execute(
        """
        INSERT INTO tasks (title, description, completed)
        VALUES (?, ?, ?)
        """,
        (task.title, task.description, task.completed)
    )

    task_id = cursor.lastrowid

    conn.commit()

    new_task = conn.execute(
        "SELECT * FROM tasks WHERE id = ?",
        (task_id,)
    ).fetchone()

    conn.close()

    return {
        "message": "Task created successfully",
        "task": format_task(new_task)
    }


# Get all tasks
@app.get("/tasks")
def get_tasks():

    conn = get_connection()

    tasks = conn.execute(
        "SELECT * FROM tasks ORDER BY id"
    ).fetchall()

    conn.close()

    return {
        "total_tasks": len(tasks),
        "tasks": [format_task(task) for task in tasks]
    }


# Get a specific task
@app.get("/tasks/{task_id}")
def get_task(task_id: int):

    conn = get_connection()

    task = conn.execute(
        "SELECT * FROM tasks WHERE id = ?",
        (task_id,)
    ).fetchone()

    conn.close()

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return format_task(task)


# Update a task
@app.put("/tasks/{task_id}")
def update_task(task_id: int, updated_task: TaskUpdate):

    conn = get_connection()

    cursor = conn.execute(
        """
        UPDATE tasks
        SET title = ?, description = ?, completed = ?
        WHERE id = ?
        """,
        (
            updated_task.title,
            updated_task.description,
            updated_task.completed,
            task_id
        )
    )

    if cursor.rowcount == 0:
        conn.close()
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    conn.commit()

    task = conn.execute(
        "SELECT * FROM tasks WHERE id = ?",
        (task_id,)
    ).fetchone()

    conn.close()

    return {
        "message": "Task updated successfully",
        "task": format_task(task)
    }


# Delete a task
@app.delete("/tasks/{task_id}")
def delete_task(task_id: int):

    conn = get_connection()

    cursor = conn.execute(
        "DELETE FROM tasks WHERE id = ?",
        (task_id,)
    )

    if cursor.rowcount == 0:
        conn.close()
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    conn.commit()
    conn.close()

    return {
        "message": "Task deleted successfully",
        "task_id": task_id
    }