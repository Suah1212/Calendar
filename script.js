
document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    // ==========================================
    // 1. ELEMENTS
    // ==========================================

    const $ = (id) => document.getElementById(id);

    const elements = {
        calendar: $("calendar"),
        monthTitle: $("monthTitle"),

        prevBtn: $("prevBtn"),
        nextBtn: $("nextBtn"),
        todayBtn: $("todayBtn"),
        addBtn: $("addBtn"),

        modal: $("modal"),
        modalTitle: $("modalTitle"),
        closeModal: $("closeModal"),

        eventForm: $("eventForm"),
        eventId: $("eventId"),
        eventName: $("eventName"),
        eventDate: $("eventDate"),
        eventType: $("eventType"),
        eventMemo: $("eventMemo"),
        deleteBtn: $("deleteBtn"),

        monthCount: $("monthCount"),
        publicCount: $("publicCount"),

        selectedTitle: $("selectedTitle"),
        selectedEvents: $("selectedEvents"),
        upcoming: $("upcoming"),

        copyAll: $("copyAll")
    };

    // HTML 연결 확인
    const missingElements = Object.entries(elements)
        .filter(([, element]) => !element)
        .map(([name]) => name);

    if (missingElements.length > 0) {
        console.error(
            "ASTRA: Missing HTML elements:",
            missingElements
        );
        return;
    }

    // ==========================================
    // 2. DATA
    // ==========================================

    const STORAGE_KEY = "astra-calendar-events";

    function getLocalDateKey(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function parseDate(dateString) {
        const [year, month, day] = dateString
            .split("-")
            .map(Number);

        return new Date(year, month - 1, day);
    }

    function formatDate(dateString, options = {}) {
        return parseDate(dateString).toLocaleDateString(
            "en-US",
            options
        );
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(
            /[&<>"']/g,
            character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[character]
        );
    }

    function loadEvents() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);

            if (!saved) return [];

            const parsed = JSON.parse(saved);

            if (!Array.isArray(parsed)) return [];

            return parsed
                .filter(event =>
                    event &&
                    typeof event.date === "string" &&
                    /^\d{4}-\d{2}-\d{2}$/.test(event.date)
                )
                .map(event => ({
                    id: event.id || crypto.randomUUID(),
                    title: event.title || event.name || "Untitled Event",
                    date: event.date,
                    type: ["personal", "public", "important"].includes(event.type)
                        ? event.type
                        : "personal",
                    memo: event.memo || event.description || "",
                    time: event.time || "",
                    place: event.place || ""
                }));
        } catch (error) {
            console.error("ASTRA: Failed to load events.", error);
            return [];
        }
    }

    let events = loadEvents();

    function saveEvents() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(events)
            );
        } catch (error) {
            console.error("ASTRA: Failed to save events.", error);
            alert("Unable to save events. Please check browser storage.");
        }
    }

    // ==========================================
    // 3. CALENDAR STATE
    // ==========================================

    const todayKey = getLocalDateKey();

    let currentDate = new Date();
    let selectedDate = todayKey;

    currentDate.setDate(1);

    // ==========================================
    // 4. EVENT HELPERS
    // ==========================================

    function getEventsByDate(dateKey) {
        return events
            .filter(event => event.date === dateKey)
            .sort((a, b) => a.title.localeCompare(b.title));
    }

    function getMonthEvents() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        return events.filter(event => {
            const date = parseDate(event.date);

            return (
                date.getFullYear() === year &&
                date.getMonth() === month
            );
        });
    }

    function getUpcomingEvents() {
        return events
            .filter(event => event.date >= todayKey)
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(0, 5);
    }

    function getCategoryName(type) {
        const names = {
            personal: "Personal",
            public: "Public",
            important: "Important"
        };

        return names[type] || "Personal";
    }

    function createEventRow(event, showDate = false) {
        const row = document.createElement("div");
        row.className = "event-row";

        const dateText = showDate
            ? `<div class="event-date">${escapeHTML(
                formatDate(event.date, {
                    month: "short",
                    day: "numeric",
                    year: "numeric"
                })
            )}</div>`
            : "";

        row.innerHTML = `
            <div>
                <strong>${escapeHTML(event.title)}</strong>
                ${dateText}
            </div>
            <button type="button" data-edit-event="${escapeHTML(event.id)}">
                Edit
            </button>
        `;

        return row;
    }

    // ==========================================
    // 5. CALENDAR RENDER
    // ==========================================

    function renderCalendar() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        elements.monthTitle.textContent =
            currentDate.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric"
            });

        elements.calendar.innerHTML = "";

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const previousMonthDays =
            new Date(year, month, 0).getDate();

        for (let index = 0; index < 42; index++) {
            let dayNumber;
            let cellDate;
            let isCurrentMonth = true;

            if (index < firstDay) {
                dayNumber =
                    previousMonthDays - firstDay + index + 1;

                cellDate = new Date(year, month - 1, dayNumber);
                isCurrentMonth = false;
            } else if (index >= firstDay + daysInMonth) {
                dayNumber = index - firstDay - daysInMonth + 1;

                cellDate = new Date(year, month + 1, dayNumber);
                isCurrentMonth = false;
            } else {
                dayNumber = index - firstDay + 1;

                cellDate = new Date(year, month, dayNumber);
            }

            const dateKey = getLocalDateKey(cellDate);
            const dayEvents = getEventsByDate(dateKey);

            const day = document.createElement("div");

            day.className = "day";

            if (!isCurrentMonth) day.classList.add("muted");
            if (dateKey === todayKey) day.classList.add("today");
            if (dateKey === selectedDate) day.classList.add("selected");

            day.dataset.date = dateKey;
            day.setAttribute("role", "button");
            day.setAttribute("tabindex", "0");
            day.setAttribute("aria-label", dateKey);

            const number = document.createElement("div");
            number.className = "day-number";
            number.textContent = dayNumber;

            day.appendChild(number);

            dayEvents.slice(0, 3).forEach(event => {
                const chip = document.createElement("button");

                chip.type = "button";
                chip.className = `event-chip ${event.type}`;
                chip.textContent = event.title;
                chip.title = event.title;
                chip.dataset.editEvent = event.id;

                day.appendChild(chip);
            });

            if (dayEvents.length > 3) {
                const more = document.createElement("div");

                more.className = "event-date";
                more.textContent = `+${dayEvents.length - 3} more`;

                day.appendChild(more);
            }

            elements.calendar.appendChild(day);
        }

        renderSummary();
        renderSelectedEvents();
        renderUpcoming();
    }

    // ==========================================
    // 6. SIDEBAR
    // ==========================================

    function renderSummary() {
        const monthEvents = getMonthEvents();

        elements.monthCount.textContent = monthEvents.length;

        elements.publicCount.textContent =
            events.filter(event =>
                event.type === "public" &&
                event.date >= todayKey
            ).length;
    }

    function renderSelectedEvents() {
        elements.selectedTitle.textContent =
            formatDate(selectedDate, {
                month: "long",
                day: "numeric",
                year: "numeric"
            });

        const selectedEvents = getEventsByDate(selectedDate);

        elements.selectedEvents.innerHTML = "";

        if (selectedEvents.length === 0) {
            elements.selectedEvents.innerHTML = `
                <p class="section-description">
                    No events scheduled for this date.
                </p>
            `;
            return;
        }

        selectedEvents.forEach(event => {
            elements.selectedEvents.appendChild(
                createEventRow(event)
            );
        });
    }

    function renderUpcoming() {
        elements.upcoming.innerHTML = "";

        const upcomingEvents = getUpcomingEvents();

        if (upcomingEvents.length === 0) {
            elements.upcoming.innerHTML = `
                <p class="section-description">
                    No upcoming events.
                </p>
            `;
            return;
        }

        upcomingEvents.forEach(event => {
            elements.upcoming.appendChild(
                createEventRow(event, true)
            );
        });
    }

    // ==========================================
    // 7. MODAL
    // ==========================================

    function openModal(event = null) {
        elements.eventForm.reset();

        if (event) {
            elements.modalTitle.textContent = "Edit Event";

            elements.eventId.value = event.id;
            elements.eventName.value = event.title;
            elements.eventDate.value = event.date;
            elements.eventType.value = event.type;
            elements.eventMemo.value = event.memo || "";

            elements.deleteBtn.style.display = "block";
        } else {
            elements.modalTitle.textContent = "New Event";

            elements.eventId.value = "";
            elements.eventDate.value = selectedDate;

            elements.eventType.value = "personal";

            elements.deleteBtn.style.display = "none";
        }

        elements.modal.classList.add("show");
        elements.eventName.focus();
    }

    function closeModal() {
        elements.modal.classList.remove("show");
    }

    function editEvent(eventId) {
        const event = events.find(item => item.id === eventId);

        if (!event) return;

        openModal(event);
    }

    // ==========================================
    // 8. SAVE / DELETE EVENTS
    // ==========================================

    elements.eventForm.addEventListener("submit", event => {
        event.preventDefault();

        const title = elements.eventName.value.trim();
        const date = elements.eventDate.value;
        const type = elements.eventType.value;
        const memo = elements.eventMemo.value.trim();

        if (!title || !date) return;

        const id = elements.eventId.value;

        if (id) {
            const existing = events.find(item => item.id === id);

            if (existing) {
                existing.title = title;
                existing.date = date;
                existing.type = type;
                existing.memo = memo;
            }
        } else {
            events.push({
                id: crypto.randomUUID
                    ? crypto.randomUUID()
                    : `${Date.now()}-${Math.random()}`,
                title,
                date,
                type,
                memo
            });
        }

        saveEvents();

        selectedDate = date;
        currentDate = parseDate(date);
        currentDate.setDate(1);

        closeModal();
        renderCalendar();
    });

    elements.deleteBtn.addEventListener("click", () => {
        const id = elements.eventId.value;

        if (!id) return;

        const confirmed = confirm(
            "Are you sure you want to delete this event?"
        );

        if (!confirmed) return;

        events = events.filter(event => event.id !== id);

        saveEvents();
        closeModal();
        renderCalendar();
    });

    // ==========================================
    // 9. CALENDAR NAVIGATION
    // ==========================================

    elements.prevBtn.addEventListener("click", () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    elements.nextBtn.addEventListener("click", () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    elements.todayBtn.addEventListener("click", () => {
        currentDate = new Date();
        currentDate.setDate(1);

        selectedDate = todayKey;

        renderCalendar();
    });

    elements.addBtn.addEventListener("click", () => {
        openModal();
    });

    elements.closeModal.addEventListener("click", closeModal);

    elements.modal.addEventListener("click", event => {
        if (event.target === elements.modal) {
            closeModal();
        }
    });

    document.addEventListener("keydown", event => {
        if (
            event.key === "Escape" &&
            elements.modal.classList.contains("show")
        ) {
            closeModal();
        }
    });

    // ==========================================
    // 10. CALENDAR DAY / EVENT CLICK
    // ==========================================

    elements.calendar.addEventListener("click", event => {
        const editButton = event.target.closest("[data-edit-event]");

        if (editButton) {
            event.stopPropagation();
            editEvent(editButton.dataset.editEvent);
            return;
        }

        const day = event.target.closest(".day");

        if (!day) return;

        selectedDate = day.dataset.date;

        const clickedDate = parseDate(selectedDate);

        currentDate = new Date(
            clickedDate.getFullYear(),
            clickedDate.getMonth(),
            1
        );

        renderCalendar();
    });

    elements.calendar.addEventListener("keydown", event => {
        if (
            event.target.classList.contains("day") &&
            (event.key === "Enter" || event.key === " ")
        ) {
            event.preventDefault();

            selectedDate = event.target.dataset.date;

            const date = parseDate(selectedDate);

            currentDate = new Date(
                date.getFullYear(),
                date.getMonth(),
                1
            );

            renderCalendar();
        }
    });

    // Sidebar edit buttons
    document.addEventListener("click", event => {
        const editButton = event.target.closest("[data-edit-event]");

        if (!editButton) return;

        if (elements.calendar.contains(editButton)) return;

        editEvent(editButton.dataset.editEvent);
    });

    // ==========================================
    // 11. PUBLIC EVENTS IMAGE GENERATOR
    // ==========================================

    async function createPublicEventsPoster() {
        const publicEvents = events
            .filter(event =>
                event.type === "public" &&
                event.date >= todayKey
            )
            .sort((a, b) => a.date.localeCompare(b.date));

        if (publicEvents.length === 0) {
            alert("There are no upcoming public events.");
            return null;
        }

        // Use the month of the nearest upcoming public event
        const firstDate = parseDate(publicEvents[0].date);

        const year = firstDate.getFullYear();
        const month = firstDate.getMonth();

        const monthEvents = publicEvents.filter(event => {
            const date = parseDate(event.date);

            return (
                date.getFullYear() === year &&
                date.getMonth() === month
            );
        });

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        if (!ctx) {
            throw new Error("Canvas is not supported.");
        }

        const width = 1400;
        const padding = 70;
        const headerHeight = 230;
        const footerHeight = 90;
        const gridTop = headerHeight;
        const gridHeight = 900;

        const columns = 7;
        const rows = 6;

        const cellWidth = (width - padding * 2) / columns;
        const cellHeight = gridHeight / rows;

        canvas.width = width;
        canvas.height = headerHeight + gridHeight + footerHeight;

        // Background
        ctx.fillStyle = "#101827";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Header
        ctx.fillStyle = "#A5A6FF";
        ctx.font = "bold 25px Arial";
        ctx.fillText("ASTRA CALENDAR", padding, 65);

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 62px Arial";

        const monthName = new Date(year, month).toLocaleDateString(
            "en-US",
            {
                month: "long",
                year: "numeric"
            }
        );

        ctx.fillText(monthName, padding, 145);

        ctx.fillStyle = "#929DB4";
        ctx.font = "20px Arial";

        ctx.fillText(
            "PUBLIC EVENTS SCHEDULE",
            padding,
            190
        );

        // Weekday headings
        const weekdays = [
            "SUN", "MON", "TUE", "WED",
            "THU", "FRI", "SAT"
        ];

        ctx.font = "bold 19px Arial";
        ctx.textAlign = "center";

        weekdays.forEach((day, index) => {
            const x =
                padding + index * cellWidth + cellWidth / 2;

            ctx.fillStyle = "#929DB4";
            ctx.fillText(day, x, gridTop - 18);
        });

        ctx.textAlign = "left";

        // Map events by date
        const eventMap = {};

        monthEvents.forEach(event => {
            if (!eventMap[event.date]) {
                eventMap[event.date] = [];
            }

            eventMap[event.date].push(event);
        });

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        // Calendar cells
        for (let index = 0; index < 42; index++) {
            const row = Math.floor(index / 7);
            const column = index % 7;

            const dayNumber = index - firstDay + 1;

            const x = padding + column * cellWidth;
            const y = gridTop + row * cellHeight;

            const isCurrentMonth =
                dayNumber >= 1 &&
                dayNumber <= daysInMonth;

            ctx.fillStyle = isCurrentMonth
                ? "#1A2538"
                : "#141E2E";

            ctx.fillRect(
                x + 3,
                y + 3,
                cellWidth - 6,
                cellHeight - 6
            );

            ctx.strokeStyle = "#344158";
            ctx.lineWidth = 1;

            ctx.strokeRect(
                x + 3,
                y + 3,
                cellWidth - 6,
                cellHeight - 6
            );

            if (!isCurrentMonth) continue;

            // Date number
            ctx.fillStyle = "#E8ECF7";
            ctx.font = "bold 22px Arial";

            ctx.fillText(
                String(dayNumber),
                x + 16,
                y + 34
            );

            const dateKey =
                `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNumber).padStart(2, "0")}`;

            const dayEvents = eventMap[dateKey] || [];

            // Event labels
            dayEvents.slice(0, 3).forEach((event, eventIndex) => {
                const eventY = y + 52 + eventIndex * 43;

                ctx.fillStyle = "#7779D8";
                ctx.beginPath();

                if (typeof ctx.roundRect === "function") {
                    ctx.roundRect(
                        x + 10,
                        eventY,
                        cellWidth - 20,
                        35,
                        7
                    );
                } else {
                    ctx.rect(
                        x + 10,
                        eventY,
                        cellWidth - 20,
                        35
                    );
                }

                ctx.fill();

                ctx.save();

                ctx.beginPath();
                ctx.rect(
                    x + 10,
                    eventY,
                    cellWidth - 20,
                    35
                );
                ctx.clip();

                ctx.fillStyle = "#FFFFFF";
                ctx.font = "bold 15px Arial";

                let title = event.title || "Untitled Event";
                const maxWidth = cellWidth - 38;

                while (
                    ctx.measureText(title).width > maxWidth &&
                    title.length > 4
                ) {
                    title = title.slice(0, -4) + "...";
                }

                ctx.fillText(
                    title,
                    x + 17,
                    eventY + 23
                );

                ctx.restore();
            });

            if (dayEvents.length > 3) {
                ctx.fillStyle = "#B9B9FF";
                ctx.font = "14px Arial";

                ctx.fillText(
                    `+${dayEvents.length - 3} more`,
                    x + 15,
                    y + 195
                );
            }
        }

        // Footer
        ctx.fillStyle = "#929DB4";
        ctx.font = "17px Arial";

        ctx.fillText(
            `${monthEvents.length} PUBLIC EVENTS`,
            padding,
            canvas.height - 35
        );

        ctx.textAlign = "right";

        ctx.fillText(
            "ASTRA CALENDAR",
            width - padding,
            canvas.height - 35
        );

        ctx.textAlign = "left";

        // Export PNG
        return new Promise((resolve, reject) => {
            canvas.toBlob(blob => {
                if (!blob) {
                    reject(new Error("Failed to create PNG image."));
                    return;
                }

                resolve(blob);
            }, "image/png");
        });
    }

    // ==========================================
    // 12. COPY / DOWNLOAD IMAGE
    // ==========================================

    async function copyPublicEventsImage() {
        elements.copyAll.disabled = true;
        elements.copyAll.textContent = "Creating...";

        try {
            const blob = await createPublicEventsPoster();

            if (!blob) return;

            const clipboardSupported =
                navigator.clipboard &&
                typeof ClipboardItem !== "undefined" &&
                window.isSecureContext;

            if (clipboardSupported) {
                try {
                    const item = new ClipboardItem({
                        "image/png": blob
                    });

                    await navigator.clipboard.write([item]);

                    alert("Public Events calendar copied!");
                    return;
                } catch (clipboardError) {
                    console.warn(
                        "ASTRA: Clipboard copy failed. Downloading instead.",
                        clipboardError
                    );
                }
            }

            // Fallback: Download PNG
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            const date = new Date();
            const filename =
                `Astra-Public-Events-${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}.png`;

            link.href = url;
            link.download = filename;

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);

            alert(
                "The calendar image has been downloaded. You can attach it to Discord."
            );

        } catch (error) {
            console.error("ASTRA: Image generation failed.", error);

            alert(
                "Unable to create the calendar image. Please check the browser console."
            );
        } finally {
            elements.copyAll.disabled = false;
            elements.copyAll.textContent = "Copy Image ↗";
        }
    }

    elements.copyAll.addEventListener(
        "click",
        copyPublicEventsImage
    );

    // ==========================================
    // 13. INITIALIZE
    // ==========================================

    renderCalendar();

    console.log("ASTRA JS CONNECTED");
});
