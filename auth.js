// Ключи для localStorage
const USER_KEY = 'tramway_user';

// Проверка авторизации
function checkAuth() {
    const user = localStorage.getItem(USER_KEY);
    if (!user) {
        // Если не на странице логина, перенаправить туда
        if (!window.location.pathname.includes('login.html')) {
            console.log('Пользователь не авторизован, перенаправление на login.html');
            window.location.href = 'login.html';
        }
        return null;
    }
    return JSON.parse(user);
}

// Выход
function logout() {
    localStorage.removeItem(USER_KEY);
    window.location.href = 'login.html';
}

// Инициализация всех страниц
document.addEventListener('DOMContentLoaded', () => {
    // Инициализация страницы логина
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        console.log('Страница логина загружена');
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value.trim();
            
            if (username) {
                localStorage.setItem(USER_KEY, JSON.stringify({ username, loginTime: new Date().toISOString() }));
                console.log('Пользователь авторизован:', username);
                window.location.href = 'index.html';
            }
        });
        return; // Выходим, чтобы не проверять авторизацию на странице логина
    }

    // Проверка авторизации на защищённых страницах
    const userInfo = document.getElementById('userInfo');
    if (userInfo) {
        const user = checkAuth();
        if (user) {
            console.log('Пользователь авторизован:', user.username);
            userInfo.textContent = `Привет, ${user.username}!`;
            
            const logoutBtn = document.getElementById('logoutBtn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', () => {
                    if (confirm('Вы уверены, что хотите выйти?')) {
                        logout();
                    }
                });
            }
        }
    }
});

// Экспорт функций для использования в других файлах
window.checkAuth = checkAuth;
window.logout = logout;
