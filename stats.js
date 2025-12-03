// Получить все поездки
function getTrips() {
    const trips = localStorage.getItem('tramway_trips');
    return trips ? JSON.parse(trips) : [];
}

// Инициализация статистики
document.addEventListener('DOMContentLoaded', () => {
    // Проверка авторизации
    const user = window.checkAuth();
    if (user) {
        document.getElementById('userInfo').textContent = `Привет, ${user.username}!`;
        
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                if (confirm('Вы уверены, что хотите выйти?')) {
                    window.logout();
                }
            });
        }
    }

    const trips = getTrips();
    
    if (trips.length === 0) {
        showEmptyState();
        return;
    }

    updateGeneralStats(trips);
    updateRouteTimeChart(trips);
    updateStopPairsStats(trips);
    updateRouteDistributionChart(trips);
    updateTramDistributionChart(trips);
    updateDailyTripsChart(trips);
    updateTopRoutes(trips);
    updateStopCharts(trips);
});

// Показать пустое состояние
function showEmptyState() {
    const main = document.querySelector('main');
    main.innerHTML = `
        <div class="empty-state">
            <div class="empty-state-icon">📊</div>
            <div class="empty-state-text">Нет данных для отображения статистики.<br>Добавьте поездки на главной странице!</div>
        </div>
    `;
}

// Обновить общую статистику
function updateGeneralStats(trips) {
    // Всего поездок
    document.getElementById('totalTrips').textContent = trips.length;

    // Среднее время
    const avgTime = trips.reduce((sum, trip) => sum + trip.tripTime, 0) / trips.length;
    document.getElementById('avgTime').textContent = avgTime.toFixed(1);

    // Популярный маршрут
    const routeCounts = {};
    trips.forEach(trip => {
        const key = trip.routeNumber;
        routeCounts[key] = (routeCounts[key] || 0) + 1;
    });
    const popularRoute = Object.keys(routeCounts).reduce((a, b) => 
        routeCounts[a] > routeCounts[b] ? a : b
    );
    document.getElementById('popularRoute').textContent = `№${popularRoute}`;

    // Популярная остановка (начальная или конечная)
    const stopCounts = {};
    trips.forEach(trip => {
        stopCounts[trip.startStop] = (stopCounts[trip.startStop] || 0) + 1;
        stopCounts[trip.endStop] = (stopCounts[trip.endStop] || 0) + 1;
    });
    const popularStop = Object.keys(stopCounts).reduce((a, b) => 
        stopCounts[a] > stopCounts[b] ? a : b
    );
    document.getElementById('popularStop').textContent = popularStop;
}

// График среднего времени по маршрутам
function updateRouteTimeChart(trips) {
    const routeTimes = {};
    
    trips.forEach(trip => {
        const route = trip.routeNumber;
        if (!routeTimes[route]) {
            routeTimes[route] = [];
        }
        routeTimes[route].push(trip.tripTime);
    });

    const routes = Object.keys(routeTimes).sort((a, b) => a - b);
    const avgTimes = routes.map(route => {
        const times = routeTimes[route];
        return times.reduce((a, b) => a + b, 0) / times.length;
    });

    const ctx = document.getElementById('routeTimeChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: routes.map(r => `Маршрут ${r}`),
            datasets: [{
                label: 'Среднее время (мин)',
                data: avgTimes,
                backgroundColor: 'rgba(99, 102, 241, 0.8)',
                borderColor: 'rgba(99, 102, 241, 1)',
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `Среднее время: ${context.parsed.y.toFixed(1)} мин`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Время (минуты)'
                    }
                }
            }
        }
    });
}

// Статистика по парам остановок
function updateStopPairsStats(trips) {
    const pairStats = {};
    
    trips.forEach(trip => {
        const key = `${trip.startStop} → ${trip.endStop}`;
        if (!pairStats[key]) {
            pairStats[key] = [];
        }
        pairStats[key].push(trip.tripTime);
    });

    const pairs = Object.keys(pairStats).map(key => ({
        route: key,
        times: pairStats[key],
        avgTime: pairStats[key].reduce((a, b) => a + b, 0) / pairStats[key].length,
        count: pairStats[key].length
    })).sort((a, b) => b.count - a.count);

    const container = document.getElementById('stopPairsStats');
    if (pairs.length === 0) {
        container.innerHTML = '<div class="empty-state-text">Нет данных</div>';
        return;
    }

    container.innerHTML = pairs.map(pair => `
        <div class="stop-pair-item">
            <div class="stop-pair-route">
                <strong>${pair.route}</strong>
            </div>
            <div class="stop-pair-stats">
                <div class="avg-time">${pair.avgTime.toFixed(1)} мин</div>
                <div class="count">${pair.count} поезд${pair.count === 1 ? 'ка' : pair.count < 5 ? 'ки' : 'ок'}</div>
            </div>
        </div>
    `).join('');
}

// График распределения по маршрутам
function updateRouteDistributionChart(trips) {
    const routeCounts = {};
    trips.forEach(trip => {
        routeCounts[trip.routeNumber] = (routeCounts[trip.routeNumber] || 0) + 1;
    });

    const routes = Object.keys(routeCounts).sort((a, b) => a - b);
    const counts = routes.map(r => routeCounts[r]);

    const ctx = document.getElementById('routeDistributionChart').getContext('2d');
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: routes.map(r => `Маршрут ${r}`),
            datasets: [{
                data: counts,
                backgroundColor: [
                    'rgba(99, 102, 241, 0.8)',
                    'rgba(139, 92, 246, 0.8)',
                    'rgba(168, 85, 247, 0.8)',
                    'rgba(192, 132, 252, 0.8)',
                    'rgba(217, 70, 239, 0.8)',
                    'rgba(236, 72, 153, 0.8)',
                    'rgba(251, 113, 133, 0.8)',
                    'rgba(252, 165, 165, 0.8)'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'right'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return `${context.label}: ${context.parsed} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

// График распределения по трамваям
function updateTramDistributionChart(trips) {
    const tramCounts = {};
    trips.forEach(trip => {
        tramCounts[trip.tramNumber] = (tramCounts[trip.tramNumber] || 0) + 1;
    });

    const trams = Object.keys(tramCounts).sort((a, b) => a - b).slice(0, 10);
    const counts = trams.map(t => tramCounts[t]);

    const ctx = document.getElementById('tramDistributionChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: trams.map(t => `Трамвай ${t}`),
            datasets: [{
                label: 'Количество поездок',
                data: counts,
                backgroundColor: 'rgba(139, 92, 246, 0.8)',
                borderColor: 'rgba(139, 92, 246, 1)',
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

// График динамики поездок по дням
function updateDailyTripsChart(trips) {
    const dailyCounts = {};
    
    trips.forEach(trip => {
        const date = trip.date;
        dailyCounts[date] = (dailyCounts[date] || 0) + 1;
    });

    const dates = Object.keys(dailyCounts).sort();
    const counts = dates.map(d => dailyCounts[d]);

    const ctx = document.getElementById('dailyTripsChart').getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates.map(d => {
                const date = new Date(d);
                return date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
            }),
            datasets: [{
                label: 'Количество поездок',
                data: counts,
                borderColor: 'rgba(99, 102, 241, 1)',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

// Топ маршрутов
function updateTopRoutes(trips) {
    const routeCounts = {};
    
    trips.forEach(trip => {
        const key = `${trip.startStop} → ${trip.endStop}`;
        if (!routeCounts[key]) {
            routeCounts[key] = {
                count: 0,
                avgTime: 0,
                times: []
            };
        }
        routeCounts[key].count++;
        routeCounts[key].times.push(trip.tripTime);
    });

    const topRoutes = Object.keys(routeCounts)
        .map(key => ({
            route: key,
            count: routeCounts[key].count,
            avgTime: routeCounts[key].times.reduce((a, b) => a + b, 0) / routeCounts[key].times.length
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

    const container = document.getElementById('topRoutes');
    if (topRoutes.length === 0) {
        container.innerHTML = '<div class="empty-state-text">Нет данных</div>';
        return;
    }

    container.innerHTML = topRoutes.map((route, index) => `
        <div class="top-item">
            <div class="top-item-rank">#${index + 1}</div>
            <div class="top-item-info">
                <strong>${route.route}</strong>
                <span>Среднее время: ${route.avgTime.toFixed(1)} мин</span>
            </div>
            <div class="top-item-count">${route.count}</div>
        </div>
    `).join('');
}

// Графики по остановкам
function updateStopCharts(trips) {
    // Начальные остановки
    const startStops = {};
    trips.forEach(trip => {
        startStops[trip.startStop] = (startStops[trip.startStop] || 0) + 1;
    });

    const startLabels = Object.keys(startStops);
    const startData = Object.values(startStops);

    const startCtx = document.getElementById('startStopsChart').getContext('2d');
    new Chart(startCtx, {
        type: 'pie',
        data: {
            labels: startLabels,
            datasets: [{
                data: startData,
                backgroundColor: [
                    'rgba(99, 102, 241, 0.8)',
                    'rgba(139, 92, 246, 0.8)',
                    'rgba(168, 85, 247, 0.8)',
                    'rgba(192, 132, 252, 0.8)',
                    'rgba(217, 70, 239, 0.8)'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });

    // Конечные остановки
    const endStops = {};
    trips.forEach(trip => {
        endStops[trip.endStop] = (endStops[trip.endStop] || 0) + 1;
    });

    const endLabels = Object.keys(endStops);
    const endData = Object.values(endStops);

    const endCtx = document.getElementById('endStopsChart').getContext('2d');
    new Chart(endCtx, {
        type: 'pie',
        data: {
            labels: endLabels,
            datasets: [{
                data: endData,
                backgroundColor: [
                    'rgba(99, 102, 241, 0.8)',
                    'rgba(139, 92, 246, 0.8)',
                    'rgba(168, 85, 247, 0.8)',
                    'rgba(192, 132, 252, 0.8)',
                    'rgba(217, 70, 239, 0.8)'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

