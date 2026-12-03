// ==========================================
// TASKLY - FRONTEND LOGIC
// ==========================================

const API_URL = "/tasks";

let allTasks = [];
let currentFilter = "all";

document.addEventListener("DOMContentLoaded", () => {
    const currentDate = document.getElementById("current-date");
    const taskList = document.getElementById("task-list");
    const addModal = document.getElementById("add-modal");
    const addTaskForm = document.getElementById("task-form");
    const editModal = document.getElementById("edit-modal");
    const editForm = document.getElementById("edit-form");

    // Display current date
    if (currentDate) {
        currentDate.textContent = new Date().toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }

    // ---------- MODAL HELPERS ----------

    function openModal(modal) {
        if (!modal) return;

        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        document.body.classList.add("modal-open");
    }

    function closeModal(modal) {
        if (!modal) return;

        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");

        if (!document.querySelector(".modal.is-open")) {
            document.body.classList.remove("modal-open");
        }
    }

    function openAddModal() {
        if (!addModal) return;

        openModal(addModal);
        document.getElementById("task-title")?.focus();
    }

    function closeAddModal(resetForm = true) {
        closeModal(addModal);

        if (resetForm && addTaskForm) {
            addTaskForm.reset();
        }
    }

    function openEditModal(taskId) {
        const task = allTasks.find(
            item => String(item.id) === String(taskId)
        );

        if (!task || !editModal || !editForm) return;

        document.getElementById("edit-title").value = task.title ?? "";
        document.getElementById("edit-description").value =
            task.description ?? "";

        editForm.dataset.taskId = task.id;

        openModal(editModal);
        document.getElementById("edit-title")?.focus();
    }

    function closeEditModal() {
        closeModal(editModal);
    }

    // Keep compatibility with existing HTML buttons
    window.openEditModal = openEditModal;
    window.closeEditModal = closeEditModal;

    // ---------- STATISTICS ----------

    function updateStatistics() {
        const total = allTasks.length;

        const completed = allTasks.filter(
            task => Boolean(task.completed)
        ).length;

        const pending = total - completed;

        document.getElementById("total-count").textContent = total;
        document.getElementById("pending-count").textContent = pending;
        document.getElementById("completed-count").textContent = completed;
    }

    // ---------- HTML ESCAPING ----------

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    // ---------- DISPLAY TASKS ----------

    function displayTasks() {
        if (!taskList) return;

        let filteredTasks = allTasks;

        if (currentFilter === "pending") {
            filteredTasks = allTasks.filter(task => !task.completed);
        }

        if (currentFilter === "completed") {
            filteredTasks = allTasks.filter(task => task.completed);
        }

        if (filteredTasks.length === 0) {
            const messages = {
                all: "Add your first task to get started.",
                pending: "You're all caught up! No pending tasks.",
                completed: "Your completed tasks will appear here."
            };

            taskList.innerHTML = `
                <div class="empty-state">
                    <h3>No tasks found!</h3>
                    <p>${messages[currentFilter]}</p>
                </div>
            `;

            return;
        }

        taskList.innerHTML = filteredTasks.map(task => `
            <article class="task-card ${task.completed ? "completed" : ""}">

                <div class="task-info">
                    <h3>${escapeHTML(task.title)}</h3>
                    <p>${escapeHTML(task.description)}</p>
                </div>

                <div class="task-actions">

                    <button
                        type="button"
                        data-action="edit"
                        data-id="${escapeHTML(task.id)}">
                        Edit
                    </button>

                    <button
                        type="button"
                        data-action="toggle"
                        data-id="${escapeHTML(task.id)}">
                        ${task.completed ? "Undo" : "Complete"}
                    </button>

                    <button
                        type="button"
                        data-action="delete"
                        data-id="${escapeHTML(task.id)}">
                        Delete
                    </button>

                </div>
            </article>
        `).join("");
    }

    // ---------- NAVIGATION ----------

    function updateActiveNavigation() {
        document.querySelectorAll(".nav-item").forEach(item => {
            const active = item.dataset.filter === currentFilter;

            item.classList.toggle("active", active);

            item.setAttribute(
                "aria-current",
                active ? "page" : "false"
            );

            if (active) {
                const title = document.getElementById("task-section-title");

                if (title) {
                    title.textContent = item.textContent.trim();
                }
            }
        });
    }

    // ---------- LOAD TASKS ----------

    async function loadTasks() {
        try {
            const response = await fetch(API_URL, {
                method: "GET",
                headers: {
                    "Accept": "application/json"
                }
            });

            if (!response.ok) {
                throw new Error(`Unable to fetch tasks: ${response.status}`);
            }

            const data = await response.json();

            allTasks = Array.isArray(data)
                ? data
                : (data.tasks || []);

            updateStatistics();
            displayTasks();

        } catch (error) {
            console.error("Error loading tasks:", error);

            if (taskList) {
                taskList.innerHTML = `
                    <div class="empty-state">
                        <h3>Something went wrong.</h3>
                        <p>Unable to load your tasks. Please check the server.</p>
                    </div>
                `;
            }
        }
    }

    // ---------- ADD TASK MODAL ----------

    document
        .getElementById("open-add-modal")
        ?.addEventListener("click", openAddModal);

    document
        .getElementById("close-add-modal")
        ?.addEventListener("click", () => closeAddModal());

    document
        .getElementById("cancel-add-modal")
        ?.addEventListener("click", () => closeAddModal());

    addModal?.addEventListener("click", event => {
        if (event.target === addModal) {
            closeAddModal();
        }
    });

    // ---------- ADD TASK ----------

    addTaskForm?.addEventListener("submit", async event => {
        event.preventDefault();

        const title = document
            .getElementById("task-title")
            .value.trim();

        const description = document
            .getElementById("task-description")
            .value.trim();

        if (!title || !description) {
            addTaskForm.reportValidity();
            return;
        }

        const submitButton = document.getElementById("add-task-btn");

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Saving...";
        }

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title,
                    description,
                    completed: false
                })
            });

            if (!response.ok) {
                throw new Error("Unable to add task.");
            }

            closeAddModal();

            currentFilter = "pending";

            updateActiveNavigation();

            await loadTasks();

        } catch (error) {
            console.error("Error adding task:", error);
            alert("Unable to add task. Please try again.");

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Add to my list";
            }
        }
    });

    // ---------- TASK ACTIONS ----------

    taskList?.addEventListener("click", async event => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const taskId = button.dataset.id;
        const action = button.dataset.action;

        if (action === "edit") {
            openEditModal(taskId);
            return;
        }

        const task = allTasks.find(
            item => String(item.id) === String(taskId)
        );

        if (!task) return;

        // Complete / Undo
        if (action === "toggle") {
            try {
                const response = await fetch(
                    `${API_URL}/${encodeURIComponent(taskId)}`,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            title: task.title,
                            description: task.description,
                            completed: !task.completed
                        })
                    }
                );

                if (!response.ok) {
                    throw new Error("Unable to update task.");
                }

                await loadTasks();

            } catch (error) {
                console.error("Error updating task:", error);
                alert("Unable to update task status.");
            }
        }

        // Delete
        if (action === "delete") {
            if (!confirm("Are you sure you want to delete this task?")) {
                return;
            }

            try {
                const response = await fetch(
                    `${API_URL}/${encodeURIComponent(taskId)}`,
                    {
                        method: "DELETE"
                    }
                );

                if (!response.ok) {
                    throw new Error("Unable to delete task.");
                }

                await loadTasks();

            } catch (error) {
                console.error("Error deleting task:", error);
                alert("Unable to delete task.");
            }
        }
    });

    // ---------- EDIT TASK ----------

    editModal?.addEventListener("click", event => {
        if (event.target === editModal) {
            closeEditModal();
        }
    });

    editForm?.addEventListener("submit", async event => {
        event.preventDefault();

        const taskId = editForm.dataset.taskId;

        const title = document
            .getElementById("edit-title")
            .value.trim();

        const description = document
            .getElementById("edit-description")
            .value.trim();

        const existingTask = allTasks.find(
            item => String(item.id) === String(taskId)
        );

        if (!existingTask || !title || !description) {
            editForm.reportValidity();
            return;
        }

        const saveButton = editForm.querySelector(
            'button[type="submit"]'
        );

        if (saveButton) {
            saveButton.disabled = true;
            saveButton.textContent = "Saving...";
        }

        try {
            const response = await fetch(
                `${API_URL}/${encodeURIComponent(taskId)}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        title,
                        description,
                        completed: existingTask.completed
                    })
                }
            );

            if (!response.ok) {
                throw new Error("Unable to update task.");
            }

            closeEditModal();

            await loadTasks();

        } catch (error) {
            console.error("Error editing task:", error);
            alert("Unable to save changes.");

        } finally {
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = "Save Changes";
            }
        }
    });

    // ---------- KEYBOARD SUPPORT ----------

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeAddModal();
            closeEditModal();
        }
    });

    // ---------- FILTER TASKS ----------

    document.querySelectorAll(".nav-item").forEach(item => {
        item.addEventListener("click", event => {
            event.preventDefault();

            const selectedFilter = item.dataset.filter;

            if (!["all", "pending", "completed"].includes(selectedFilter)) {
                return;
            }

            currentFilter = selectedFilter;

            closeAddModal();
            closeEditModal();

            updateActiveNavigation();
            displayTasks();
        });
    });

    // ---------- INITIALIZE ----------

    updateActiveNavigation();
    loadTasks();

});