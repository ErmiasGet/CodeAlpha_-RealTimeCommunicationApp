const API_PORT = 5000;
const origin = window.location.origin;
let API_BASE;
if (origin.startsWith('file://')) {
  API_BASE = `http://localhost:${API_PORT}`;
} else if (window.location.port && window.location.port !== String(API_PORT)) {
  API_BASE = origin.replace(/:\d+$/, '') + ':' + API_PORT;
} else {
  API_BASE = origin;
}
const API_URL = `${API_BASE}/api`;

function getToken() { return localStorage.getItem('token'); }
function setToken(token) { localStorage.setItem('token', token); }
function removeToken() { localStorage.removeItem('token'); localStorage.removeItem('user'); }
function getUser() { const u = localStorage.getItem('user'); return u ? JSON.parse(u) : null; }
function setUser(user) { localStorage.setItem('user', JSON.stringify(user)); }
function isAuthenticated() { return !!getToken(); }

function showNotification(message, type) {
  const el = document.getElementById('notification');
  if (!el) return;
  el.textContent = message;
  el.className = 'notification hidden';
  void el.offsetWidth;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3000);
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('themeToggle');
  if (toggle) {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') document.body.classList.add('dark-mode');
    toggle.addEventListener('click', () => {
      document.body.classList.toggle('dark-mode');
      localStorage.setItem('theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
    });
  }

  if (window.location.pathname.includes('dashboard')) {
    if (!isAuthenticated()) { window.location.href = 'login.html'; return; }
    const user = getUser();
    const nameEl = document.getElementById('userName');
    const avatarEl = document.getElementById('userAvatar');
    if (nameEl && user) nameEl.textContent = user.username;
    if (avatarEl && user) avatarEl.textContent = user.username.charAt(0).toUpperCase();
    const greeting = document.getElementById('greeting');
    if (greeting && user) greeting.textContent = `Welcome, ${user.username}`;
  }
});
