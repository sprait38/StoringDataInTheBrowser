// Ключ для хранения фильмов в localStorage
const STORAGE_KEY = "films";
const MIN_YEAR = 1900;

// Получаем доступ к элементам страницы
const form = document.querySelector("#film-form");
const validationErrorDiv = document.querySelector("#validation-error");
const sortBySelect = document.querySelector("#sort-by");
const tableBody = document.querySelector("#film-tbody");
const titleInput = document.querySelector("#title");
const genreInput = document.querySelector("#genre");
const releaseYearInput = document.querySelector("#releaseYear");
const isWatchedInput = document.querySelector("#isWatched");
const submitButton = form.querySelector('button[type="submit"]');
const cancelButton = document.querySelector("#cancel-edit");

let currentEditingId = null; // id текущего редактируемого фильма

// Безопасное чтение фильмов из localStorage
function loadFilms() {
    try {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (!Array.isArray(parsed)) {
            return [];
        }

        // Приводим данные к корректному виду и добавляем id старым записям
        let changed = false;
        const films = parsed
            .filter((film) => film && typeof film === "object")
            .map((film) => {
                if (!film.id) {
                    changed = true;
                    return { ...film, id: generateId() };
                }
                return film;
            });

        if (changed) {
            saveFilms(films);
        }

        return films;
    } catch (error) {
        console.error("Не удалось прочитать данные из localStorage:", error);
        return [];
    }
}

// Сохранение фильмов в localStorage
function saveFilms(films) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(films));
    } catch (error) {
        console.error("Не удалось сохранить данные в localStorage:", error);
        showValidationError("Не удалось сохранить данные в браузере.");
    }
}

// Генерация уникального идентификатора
function generateId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// Функционал обработки формы
function handleFormSubmit(event) {
    event.preventDefault();

    // Извлекаем значения из формы
    const title = titleInput.value.trim();
    const genre = genreInput.value.trim();
    const releaseYear = Number(releaseYearInput.value.trim());
    const isWatched = isWatchedInput.checked;
    const currentYear = new Date().getFullYear();

    if (!title || !genre) {
        showValidationError("Заполните все необходимые поля.");
        return;
    }

    if (!Number.isInteger(releaseYear) || releaseYear < MIN_YEAR || releaseYear > currentYear) {
        showValidationError(`Укажите корректный год выхода (от ${MIN_YEAR} до ${currentYear}).`);
        return;
    }

    hideValidationError();

    const film = { title, genre, releaseYear, isWatched };
    const films = loadFilms();

    if (currentEditingId !== null) {
        const index = films.findIndex((item) => item.id === currentEditingId);
        if (index !== -1) {
            films[index] = { ...films[index], ...film };
        } else {
            films.push({ id: generateId(), ...film });
        }
    } else {
        films.push({ id: generateId(), ...film });
    }

    saveFilms(films);
    resetForm();
    renderTable();
}

// Сброс формы и выход из режима редактирования
function resetForm() {
    form.reset();
    currentEditingId = null;
    submitButton.textContent = "Добавить фильм";
    if (cancelButton) {
        cancelButton.hidden = true;
    }
    hideValidationError();
}

// Показываем ошибку валидации
function showValidationError(message) {
    validationErrorDiv.textContent = message;
    validationErrorDiv.style.display = "block";
}

// Скрываем ошибку валидации
function hideValidationError() {
    validationErrorDiv.style.display = "none";
}

// Сортировка фильмов по выбранному полю
function sortFilms(films) {
    const sorted = [...films];
    const sortBy = sortBySelect.value;

    if (sortBy === "title") {
        sorted.sort((a, b) => String(a.title ?? "").localeCompare(String(b.title ?? ""), "ru"));
    } else if (sortBy === "genre") {
        sorted.sort((a, b) => String(a.genre ?? "").localeCompare(String(b.genre ?? ""), "ru"));
    } else if (sortBy === "releaseYear") {
        sorted.sort((a, b) => Number(a.releaseYear) - Number(b.releaseYear));
    }

    return sorted;
}

// Создание ячейки таблицы
function createCell(text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    return cell;
}

// Рендеринг таблицы
function renderTable() {
    const films = sortFilms(loadFilms());

    tableBody.innerHTML = ""; // очищаем таблицу перед рендером

    if (films.length === 0) {
        const row = document.createElement("tr");
        const cell = createCell("Фильмов пока нет.");
        cell.colSpan = 5;
        row.appendChild(cell);
        tableBody.appendChild(row);
        return;
    }

    films.forEach((film) => {
        const row = document.createElement("tr");
        row.dataset.id = film.id;

        row.appendChild(createCell(film.title));
        row.appendChild(createCell(film.genre));
        row.appendChild(createCell(film.releaseYear));
        row.appendChild(createCell(film.isWatched ? "Да" : "Нет"));

        const actionsCell = document.createElement("td");
        actionsCell.className = "action-buttons";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Редактировать";
        editButton.dataset.action = "edit";
        editButton.dataset.id = film.id;

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Удалить";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.id = film.id;

        actionsCell.append(editButton, deleteButton);
        row.appendChild(actionsCell);

        tableBody.appendChild(row);
    });
}

// Редактирование фильма
function editFilm(id) {
    const film = loadFilms().find((item) => item.id === id);
    if (!film) {
        renderTable();
        return;
    }

    titleInput.value = film.title ?? "";
    genreInput.value = film.genre ?? "";
    releaseYearInput.value = film.releaseYear ?? "";
    isWatchedInput.checked = Boolean(film.isWatched);

    currentEditingId = id;
    submitButton.textContent = "Сохранить изменения";
    if (cancelButton) {
        cancelButton.hidden = false;
    }
    hideValidationError();
    titleInput.focus();
}

// Удаление фильма
function deleteFilm(id) {
    const films = loadFilms().filter((item) => item.id !== id);
    saveFilms(films);

    if (currentEditingId === id) {
        resetForm();
    }

    renderTable();
}

// Делегирование кликов по кнопкам действий в таблице
tableBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
        return;
    }

    const { action, id } = button.dataset;
    if (action === "edit") {
        editFilm(id);
    } else if (action === "delete") {
        deleteFilm(id);
    }
});

// Инициализация
window.addEventListener("DOMContentLoaded", () => {
    releaseYearInput.max = String(new Date().getFullYear());
    renderTable();
});

// Подписываем форму на событие submit
form.addEventListener("submit", handleFormSubmit);

// Отмена редактирования
if (cancelButton) {
    cancelButton.addEventListener("click", () => {
        resetForm();
        renderTable();
    });
}

// Подписываем селект сортировки на изменение
sortBySelect.addEventListener("change", renderTable);