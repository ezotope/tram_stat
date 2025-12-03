// Хранение данных в localStorage
const STORAGE_KEY = 'tramway_trips';
const ACTIVE_TRIP_KEY = 'tramway_active_trip';

// Получить все поездки
function getTrips() {
    const trips = localStorage.getItem(STORAGE_KEY);
    return trips ? JSON.parse(trips) : [];
}

// Сохранить поездки
function saveTrips(trips) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
}

// Получить активную поездку
function getActiveTrip() {
    const trip = localStorage.getItem(ACTIVE_TRIP_KEY);
    return trip ? JSON.parse(trip) : null;
}

// Сохранить активную поездку
function saveActiveTrip(trip) {
    if (trip) {
        localStorage.setItem(ACTIVE_TRIP_KEY, JSON.stringify(trip));
    } else {
        localStorage.removeItem(ACTIVE_TRIP_KEY);
    }
}

// Добавить новую поездку
function addTrip(trip) {
    const trips = getTrips();
    trips.push({
        ...trip,
        id: Date.now(),
        timestamp: new Date().toISOString()
    });
    saveTrips(trips);
    return trips;
}

// Удалить поездку
function deleteTrip(id) {
    const trips = getTrips().filter(trip => trip.id !== id);
    saveTrips(trips);
    return trips;
}

// Форматировать дату
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

// Форматировать время (минуты в мм:сс)
function formatTime(minutes) {
    const mins = Math.floor(minutes);
    const secs = Math.floor((minutes - mins) * 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// Инициализация главной страницы
document.addEventListener('DOMContentLoaded', () => {
    const startTripBtn = document.getElementById('startTripBtn');
    
    // Если нет кнопки старта, значит это не главная страница
    if (!startTripBtn) {
        return;
    }

    const notInTripCard = document.getElementById('notInTripCard');
    const inTripCard = document.getElementById('inTripCard');
    const tripForm = document.getElementById('tripForm');
    const cancelTripBtn = document.getElementById('cancelTripBtn');
    const finishTripBtn = document.getElementById('finishTripBtn');
    const timerDisplay = document.getElementById('timerDisplay');
    const recentTripsContainer = document.getElementById('recentTrips');
    
    let timerInterval = null;
    let tripStartTime = null;

    console.log('App.js инициализирован');

    // Загрузка состояния активной поездки
    function loadActiveTripState() {
        const activeTrip = getActiveTrip();
        if (activeTrip) {
            tripStartTime = new Date(activeTrip.startTime);
            showInTripState();
            startTimer();
        } else {
            showNotInTripState();
        }
    }

    // Показать состояние "не в поездке"
    function showNotInTripState() {
        console.log('Показываем состояние: не в поездке');
        notInTripCard.style.display = 'block';
        inTripCard.style.display = 'none';
        stopTimer();
        tripForm.reset();
    }

    // Показать состояние "в поездке"
    function showInTripState() {
        console.log('Показываем состояние: в поездке');
        notInTripCard.style.display = 'none';
        inTripCard.style.display = 'block';
    }

    // Начать поездку
    startTripBtn.addEventListener('click', () => {
        console.log('Кнопка "Начать поездку" нажата');
        tripStartTime = new Date();
        const activeTrip = {
            startTime: tripStartTime.toISOString()
        };
        saveActiveTrip(activeTrip);
        showInTripState();
        startTimer();
        showNotification('Поездка начата! Заполните данные во время поездки.');
    });

    // Отменить поездку
    cancelTripBtn.addEventListener('click', () => {
        if (confirm('Вы уверены, что хотите отменить поездку? Данные не будут сохранены.')) {
            saveActiveTrip(null);
            showNotInTripState();
            showNotification('Поездка отменена');
        }
    });

    // Завершить поездку
    tripForm.addEventListener('submit', (e) => {
        e.preventDefault();

        if (!tripStartTime) {
            showNotification('Ошибка: время начала поездки не найдено', 'error');
            return;
        }

        const formData = new FormData(tripForm);
        const tramNumber = formData.get('tramNumber');
        const routeNumber = formData.get('routeNumber');
        const startStop = formData.get('startStop');
        const endStop = formData.get('endStop');

        // Валидация
        if (!tramNumber || !routeNumber || !startStop || !endStop) {
            showNotification('Пожалуйста, заполните все поля', 'error');
            return;
        }

        if (startStop === endStop) {
            showNotification('Начальная и конечная остановки не могут совпадать', 'error');
            return;
        }

        // Вычислить время поездки
        const endTime = new Date();
        const tripTimeMinutes = (endTime - tripStartTime) / (1000 * 60);

        // Создать объект поездки
        const trip = {
            tramNumber: parseInt(tramNumber),
            routeNumber: parseInt(routeNumber),
            startStop: startStop,
            endStop: endStop,
            tripTime: parseFloat(tripTimeMinutes.toFixed(2)),
            date: tripStartTime.toISOString().split('T')[0],
            startTime: tripStartTime.toISOString(),
            endTime: endTime.toISOString()
        };

        // Сохранить поездку
        addTrip(trip);
        saveActiveTrip(null);
        showNotInTripState();
        displayRecentTrips();
        showNotification('Поездка успешно сохранена!');
    });

    // Таймер
    function startTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
        }

        timerInterval = setInterval(() => {
            if (tripStartTime) {
                const now = new Date();
                const elapsed = (now - tripStartTime) / (1000 * 60); // в минутах
                timerDisplay.textContent = formatTime(elapsed);
            }
        }, 1000);

        // Обновить сразу
        if (tripStartTime) {
            const now = new Date();
            const elapsed = (now - tripStartTime) / (1000 * 60);
            timerDisplay.textContent = formatTime(elapsed);
        }
    }

    function stopTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
        timerDisplay.textContent = '00:00';
    }

    // Отображение последних поездок
    function displayRecentTrips() {
        const trips = getTrips().slice(-10).reverse();
        
        if (trips.length === 0) {
            recentTripsContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🚋</div>
                    <div class="empty-state-text">Пока нет поездок. Начните первую поездку!</div>
                </div>
            `;
            return;
        }

        recentTripsContainer.innerHTML = trips.map(trip => `
            <div class="trip-item">
                <div class="trip-info">
                    <strong>Маршрут ${trip.routeNumber} • Трамвай ${trip.tramNumber}</strong>
                    <span>${trip.startStop} → ${trip.endStop}</span>
                    <span>Время: ${trip.tripTime.toFixed(1)} мин</span>
                </div>
                <div class="trip-date">${formatDate(trip.date)}</div>
                <button class="btn btn-delete" onclick="deleteTripById(${trip.id})">Удалить</button>
            </div>
        `).join('');
    }

    // Удаление поездки
    window.deleteTripById = function(id) {
        if (confirm('Вы уверены, что хотите удалить эту поездку?')) {
            deleteTrip(id);
            displayRecentTrips();
            showNotification('Поездка удалена');
        }
    };

    // Показать уведомление
    function showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        const bgColor = type === 'error' ? 'var(--error)' : 'var(--success)';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${bgColor};
            color: white;
            padding: 15px 25px;
            border-radius: 8px;
            box-shadow: var(--shadow-lg);
            z-index: 1000;
            animation: slideIn 0.3s ease;
            max-width: 300px;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // Инициализация при загрузке страницы
    loadActiveTripState();
    displayRecentTrips();
});

// Добавить стили для анимации уведомлений
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);
