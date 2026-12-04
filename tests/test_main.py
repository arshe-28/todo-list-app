import os

from fastapi.testclient import TestClient
from main import app
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db

SQLALCHEMY_DATABASE_URL = "sqlite://"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)

TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

@pytest.fixture
def db_session():
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()

    yield db

    db.close()
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    yield TestClient(app)

    app.dependency_overrides.clear()

def test_home_endpoint(client):
    response = client.get("/")

    assert response.status_code == 200
    assert response.json() == {
        "message": "Welcome to To-Do List API"
    }

def test_create_task(client):
    response = client.post(
        "/tasks",
        json={
            "title": "Learn API Testing",
            "description": "Practice pytest",
            "completed": False
        }
    )

    assert response.status_code == 200
    assert response.json()["task"]["title"] == "Learn API Testing"

def test_get_all_tasks(client):
    client.post(
        "/tasks",
        json={
            "title": "Learn FastAPI",
            "description": "Practice API testing",
            "completed": False
        }
    )

    response = client.get("/tasks")

    assert response.status_code == 200
    assert response.json()["total_tasks"] == 1
    assert response.json()["tasks"][0]["title"] == "Learn FastAPI"

def test_get_task_by_id(client):
    create_response = client.post(
        "/tasks",
        json={
            "title": "Learn Pytest",
            "description": "Test GET by ID",
            "completed": False
        }
    )

    task_id = create_response.json()["task"]["id"]

    response = client.get(f"/tasks/{task_id}")

    assert response.status_code == 200
    assert response.json()["id"] == task_id
    assert response.json()["title"] == "Learn Pytest"

def test_update_task(client):
    create_response = client.post(
        "/tasks",
        json={
            "title": "Old Title",
            "description": "Old Description",
            "completed": False
        }
    )

    task_id = create_response.json()["task"]["id"]

    response = client.put(
        f"/tasks/{task_id}",
        json={
            "title": "Updated Title",
            "description": "Updated Description",
            "completed": True
        }
    )

    assert response.status_code == 200
    assert response.json()["task"]["title"] == "Updated Title"
    assert response.json()["task"]["completed"] is True

def test_delete_task(client):
    create_response = client.post(
        "/tasks",
        json={
            "title": "Task to Delete",
            "description": "Testing DELETE",
            "completed": False
        }
    )

    task_id = create_response.json()["task"]["id"]

    response = client.delete(f"/tasks/{task_id}")

    assert response.status_code == 200
    assert response.json()["task_id"] == task_id

def test_create_task_missing_fields(client):
    response = client.post(
        "/tasks",
        json={
            "title": "Incomplete Task"
        }
    )

    assert response.status_code == 422

def test_create_task_invalid_data(client):
    response = client.post(
        "/tasks",
        json={
            "title": "Invalid Task",
            "description": "Testing invalid data",
            "completed": "not-a-boolean"
        }
    )

    assert response.status_code == 422

def test_get_nonexistent_task(client):
    response = client.get("/tasks/9999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Task not found"

def test_update_nonexistent_task(client):
    response = client.put(
        "/tasks/9999",
        json={
            "title": "Updated Task",
            "description": "This task does not exist",
            "completed": True
        }
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Task not found"