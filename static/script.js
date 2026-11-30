// ==========================================
// 1. API CONFIGURATION
// ==========================================

const API_URL = "/tasks";

let allTasks = [];
let currentFilter = "all";


// ==========================================
// 2. DISPLAY CURRENT DATE
// ==========================================

document.getElementById("current-date").textContent =
    new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });


// ==========================================
// 3. FETCH TASKS FROM FASTAPI
// ==========================================

async function loadTasks() {

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to fetch tasks");
        }

        const data = await response.json();

        allTasks = data.tasks;

        updateStatistics();

        displayTasks();

    } catch (error) {

        console.error("Error loading tasks:", error);

    }
}


// ==========================================
// 4. UPDATE TASK STATISTICS
// ==========================================

function updateStatistics() {

    const total = allTasks.length;

    const completed = allTasks.filter(
        task => task.completed
    ).length;

    const pending = total - completed;

    document.getElementById("total-count").textContent = total;

    document.getElementById("pending-count").textContent = pending;

    document.getElementById("completed-count").textContent = completed;

}


// ==========================================
// 5. DISPLAY TASKS
// ==========================================

function displayTasks() {

    const taskList = document.getElementById("task-list");

    let filteredTasks = allTasks;

    if (currentFilter === "pending") {

        filteredTasks = allTasks.filter(
            task => !task.completed
        );

    }

    if (currentFilter === "completed") {

        filteredTasks = allTasks.filter(
            task => task.completed
        );

    }

    if (filteredTasks.length === 0) {

        taskList.innerHTML = `
            <div class="empty-state">
                <h3>No tasks found!</h3>
                <p>Add a task to get started.</p>
            </div>
        `;

        return;

    }

    taskList.innerHTML = filteredTasks.map(task => `

        <div class="task-card ${task.completed ? "completed" : ""}">

            <div class="task-info">

                <h3>${escapeHTML(task.title)}</h3>

                <p>${escapeHTML(task.description)}</p>

            </div>

            <div class="task-actions">

                <button onclick="openEditModal(${task.id})">
                    Edit
                </button>

                <button onclick="toggleTask(${task.id})">
                    ${task.completed ? "Undo" : "Complete"}
                </button>

                <button onclick="deleteTask(${task.id})">
                    Delete
                </button>

            </div>

        </div>

    `).join("");

}


// ==========================================
// 6. PROTECT HTML FROM USER INPUT
// ==========================================

function escapeHTML(text) {

    return String(text).replace(/[&<>"']/g, char => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"

    })[char]);

}


// ==========================================
// 7. ADD NEW TASK
// ==========================================

document.getElementById("task-form").addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        const title = document.getElementById("task-title").value;

        const description = document.getElementById("task-description").value;

        try {

            const response = await fetch(API_URL, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    title: title,
                    description: description,
                    completed: false

                })

            });

            if (response.ok) {

                this.reset();

                await loadTasks();

            } else {

                alert("Unable to add task.");

            }

        } catch (error) {

            console.error("Error adding task:", error);

            alert("Something went wrong.");

        }

    }
);


// ==========================================
// 8. MARK TASK AS COMPLETED OR PENDING
// ==========================================

async function toggleTask(taskId) {

    const task = allTasks.find(
        task => task.id === taskId
    );

    if (!task) return;

    try {

        const response = await fetch(`${API_URL}/${taskId}`, {

            method: "PUT",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                title: task.title,
                description: task.description,
                completed: !task.completed

            })

        });

        if (response.ok) {

            await loadTasks();

        } else {

            alert("Unable to update task status.");

        }

    } catch (error) {

        console.error("Error updating task:", error);

    }

}


// ==========================================
// 9. DELETE TASK
// ==========================================

async function deleteTask(taskId) {

    const confirmed = confirm(
        "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    try {

        const response = await fetch(`${API_URL}/${taskId}`, {

            method: "DELETE"

        });

        if (response.ok) {

            await loadTasks();

        } else {

            alert("Unable to delete task.");

        }

    } catch (error) {

        console.error("Error deleting task:", error);

    }

}


// ==========================================
// 10. FILTER TASKS
// ==========================================

document.querySelectorAll(".nav-item").forEach(item => {

    item.addEventListener("click", function(event) {

        event.preventDefault();

        document.querySelector(".nav-item.active")
            ?.classList.remove("active");

        this.classList.add("active");

        currentFilter = this.dataset.filter;

        document.getElementById("task-section-title").textContent =
            this.textContent.trim();

        displayTasks();

    });

});


// ==========================================
// 11. OPEN EDIT TASK MODAL
// ==========================================

function openEditModal(taskId) {

    const task = allTasks.find(
        task => task.id === taskId
    );

    if (!task) return;

    document.getElementById("edit-title").value = task.title;

    document.getElementById("edit-description").value =
        task.description;

    document.getElementById("edit-form").dataset.taskId = taskId;

    document.getElementById("edit-modal").style.display = "flex";

}


// ==========================================
// 12. CLOSE EDIT TASK MODAL
// ==========================================

function closeEditModal() {

    document.getElementById("edit-modal").style.display = "none";

}


// ==========================================
// 13. SAVE EDITED TASK
// ==========================================

document.getElementById("edit-form").addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        const taskId = this.dataset.taskId;

        const title = document.getElementById("edit-title").value;

        const description =
            document.getElementById("edit-description").value;

        const existingTask = allTasks.find(
            task => task.id == taskId
        );

        if (!existingTask) return;

        try {

            const response = await fetch(`${API_URL}/${taskId}`, {

                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    title: title,
                    description: description,
                    completed: existingTask.completed

                })

            });

            if (response.ok) {

                closeEditModal();

                await loadTasks();

            } else {

                alert("Unable to update task.");

            }

        } catch (error) {

            console.error("Error editing task:", error);

            alert("Something went wrong.");

        }

    }
);


// ==========================================
// 14. LOAD TASKS WHEN APP OPENS
// ==========================================

loadTasks();