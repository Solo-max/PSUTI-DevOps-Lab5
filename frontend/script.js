const API = "/api/v1";

const state = {
    page: 1,
    pageSize: 12,
    total: 0,
    events: [],
    genres: [],
    districts: [],
};

const elements = {
    grid: document.getElementById("eventGrid"),
    search: document.getElementById("searchInput"),
    genre: document.getElementById("genreFilter"),
    district: document.getElementById("districtFilter"),
    date: document.getElementById("dateFilter"),
    price: document.getElementById("priceFilter"),
    results: document.getElementById("resultsCount"),
    pageInfo: document.getElementById("pageInfo"),
    previous: document.getElementById("prevPage"),
    next: document.getElementById("nextPage"),
    modal: document.getElementById("eventModal"),
    modalBody: document.getElementById("modalBody"),
};

async function apiRequest(path) {
    const response = await fetch(API + path);

    if (!response.ok) {
        let message = `Ошибка сервера: ${response.status}`;

        try {
            const error = await response.json();
            message = error.error?.code || error.detail || message;
        } catch {}

        throw new Error(message);
    }

    return response.json();
}

function escapeHTML(value) {
    return String(value ?? "").replace(
        /[&<>"']/g,
        (char) =>
            ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;",
            })[char],
    );
}

function formatDate(value) {
    if (!value) return "Дата не указана";

    return new Date(value).toLocaleString("ru-RU", {
        timeZone: "Europe/Moscow",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatPrice(value) {
    if (value === 0) return "Бесплатно";
    if (value == null) return "Цена не указана";

    return Number(value).toLocaleString("ru-RU") + " ₽";
}

function getGenreName(code) {
    const genre = state.genres.find((item) => item.code === code);
    return genre?.name || code || "Мероприятие";
}

function updateStatus(online) {
    document.getElementById("statusDot").className =
        "status-dot " + (online ? "online" : "offline");

    document.getElementById("statusText").textContent = online
        ? "Сервер доступен"
        : "Сервер недоступен";
}

async function loadMetadata() {
    const [genres, districts] = await Promise.all([
        apiRequest("/meta/genres"),
        apiRequest("/meta/districts"),
    ]);

    state.genres = genres.data || [];
    state.districts = districts.data || [];

    elements.genre.innerHTML =
        '<option value="">Все жанры</option>' +
        state.genres
            .map(
                (item) =>
                    `<option value="${escapeHTML(item.code)}">${escapeHTML(item.name)}</option>`,
            )
            .join("");

    elements.district.innerHTML =
        '<option value="">Все районы</option>' +
        state.districts
            .map(
                (item) =>
                    `<option value="${escapeHTML(item.code)}">${escapeHTML(item.name)}</option>`,
            )
            .join("");
}

async function loadStatistics() {
    try {
        const summary = await apiRequest("/dataset/summary");
        const counts = summary.counts || {};

        document.getElementById("eventCount").textContent =
            counts.events ?? "—";

        document.getElementById("venueCount").textContent =
            counts.venues ?? "—";

        document.getElementById("artistCount").textContent =
            counts.artists ?? "—";
    } catch (error) {
        console.warn("Не удалось получить статистику:", error);
    }
}

function buildQuery() {
    const params = new URLSearchParams();

    params.set("page", state.page);
    params.set("page_size", state.pageSize);
    params.set("sort", "starts_at");
    params.set("status", "published");
    params.set("include", "venue,artist");

    const search = elements.search.value.trim();

    if (search) params.set("q", search);

    if (elements.genre.value) {
        params.set("genre_code", elements.genre.value);
    }

    if (elements.district.value) {
        params.set("district_code", elements.district.value);
    }

    if (elements.date.value) {
        params.set("starts_from", elements.date.value + "T00:00:00+03:00");
    }

    if (elements.price.value !== "") {
        params.set("price_max", elements.price.value);
    }

    return params.toString();
}

async function loadEvents() {
    elements.grid.innerHTML =
        '<div class="loading">Загружаем мероприятия...</div>';

    try {
        const result = await apiRequest("/events?" + buildQuery());

        state.events = result.data || [];
        state.total = result.meta?.total || 0;

        updateStatus(true);
        renderEvents();
    } catch (error) {
        updateStatus(false);

        elements.grid.innerHTML = `
            <div class="error-state">
                <h3>Не удалось загрузить мероприятия</h3>
                <p>${escapeHTML(error.message)}</p>
                <p>Проверьте, запущены ли Backend и база данных.</p>
                <button onclick="loadEvents()">Повторить</button>
            </div>
        `;

        elements.results.textContent = "Ошибка загрузки";
    }
}

function renderEvents() {
    const totalPages = Math.max(1, Math.ceil(state.total / state.pageSize));

    elements.results.textContent = `Найдено мероприятий: ${state.total}`;

    elements.pageInfo.textContent = `Страница ${state.page} из ${totalPages}`;

    elements.previous.disabled = state.page <= 1;
    elements.next.disabled = state.page >= totalPages;

    if (!state.events.length) {
        elements.grid.innerHTML = `
            <div class="empty-state">
                <h3>Мероприятия не найдены</h3>
                <p>Попробуйте изменить параметры поиска.</p>
            </div>
        `;
        return;
    }

    elements.grid.innerHTML = state.events
        .map((event) => {
            const genre = getGenreName(event.genre_code);
            const artist = event.artist?.name || "Исполнитель не указан";
            const venue = event.venue?.name || "Площадка не указана";

            return `
            <article class="event-card" data-id="${escapeHTML(event.id)}">
                <div class="event-poster">
                    <span class="poster-label">${escapeHTML(genre)}</span>
                    <span class="age-label">${escapeHTML(event.age_rating)}+</span>
                </div>

                <div class="event-info">
                    <div class="event-date">
                        ${escapeHTML(formatDate(event.starts_at))}
                    </div>

                    <h3>${escapeHTML(event.title)}</h3>

                    <p class="event-description">
                        ${escapeHTML(artist)}
                    </p>

                    <div class="event-meta">
                        <span class="event-venue">
                            ${escapeHTML(venue)}
                        </span>
                        <span class="event-price">
                            ${escapeHTML(formatPrice(event.price_rub))}
                        </span>
                    </div>
                </div>
            </article>
        `;
        })
        .join("");
}

function openEvent(event) {
    const genre = getGenreName(event.genre_code);

    elements.modalBody.innerHTML = `
        <div class="eyebrow dark-eyebrow">
            ${escapeHTML(genre)}
        </div>

        <h2>${escapeHTML(event.title)}</h2>

        <p>${escapeHTML(event.description || "Описание отсутствует.")}</p>

        <div class="modal-detail">
            <strong>Дата:</strong> ${escapeHTML(formatDate(event.starts_at))}
        </div>

        <div class="modal-detail">
            <strong>Исполнитель:</strong>
            ${escapeHTML(event.artist?.name || "Не указан")}
        </div>

        <div class="modal-detail">
            <strong>Площадка:</strong>
            ${escapeHTML(event.venue?.name || "Не указана")}
        </div>

        <div class="modal-detail">
            <strong>Адрес:</strong>
            ${escapeHTML(event.venue?.street || "Не указан")}
        </div>

        <div class="modal-detail">
            <strong>Стоимость:</strong>
            ${escapeHTML(formatPrice(event.price_rub))}
        </div>

        <div class="modal-detail">
            <strong>Возраст:</strong>
            ${escapeHTML(event.age_rating)}+
        </div>

        <div class="modal-detail">
            <strong>Доступно билетов:</strong>
            ${escapeHTML(event.available_tickets ?? "Не указано")}
        </div>

        <div class="modal-detail">
            <strong>Статус:</strong>
            ${escapeHTML(event.status)}
        </div>
    `;

    elements.modal.classList.add("open");
    elements.modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
    elements.modal.classList.remove("open");
    elements.modal.setAttribute("aria-hidden", "true");
}

let searchTimeout;

elements.search.addEventListener("input", () => {
    clearTimeout(searchTimeout);

    searchTimeout = setTimeout(() => {
        state.page = 1;
        loadEvents();
    }, 350);
});

[elements.genre, elements.district, elements.date, elements.price].forEach(
    (element) => {
        element.addEventListener("change", () => {
            state.page = 1;
            loadEvents();
        });
    },
);

document.getElementById("resetFilters").addEventListener("click", () => {
    elements.search.value = "";
    elements.genre.value = "";
    elements.district.value = "";
    elements.date.value = "";
    elements.price.value = "";

    state.page = 1;
    loadEvents();
});

elements.previous.addEventListener("click", () => {
    if (state.page > 1) {
        state.page--;
        loadEvents();
    }
});

elements.next.addEventListener("click", () => {
    if (state.page * state.pageSize < state.total) {
        state.page++;
        loadEvents();
    }
});

elements.grid.addEventListener("click", (event) => {
    const card = event.target.closest(".event-card");

    if (!card) return;

    const selected = state.events.find((item) => item.id === card.dataset.id);

    if (selected) openEvent(selected);
});

document.getElementById("modalClose").addEventListener("click", closeModal);

document.getElementById("modalBackdrop").addEventListener("click", closeModal);

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
});

async function initialize() {
    try {
        await loadMetadata();
        await Promise.all([loadStatistics(), loadEvents()]);
    } catch (error) {
        updateStatus(false);

        elements.grid.innerHTML = `
            <div class="error-state">
                <h3>Не удалось подключиться к API</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;
    }
}

initialize();
