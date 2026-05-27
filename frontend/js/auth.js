const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById('registerError');
    errorEl.classList.add('hidden');

    const username = document.getElementById('username').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirm = document.getElementById('confirmPassword').value;

    if (password !== confirm) {
      errorEl.textContent = 'Passwords do not match';
      errorEl.classList.remove('hidden');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        errorEl.textContent = data.message || 'Registration failed';
        errorEl.classList.remove('hidden');
        return;
      }

      setToken(data.token);
      setUser(data.user);
      window.location.href = 'dashboard.html';
    } catch (err) {
      errorEl.textContent = 'Network error. Please try again.';
      errorEl.classList.remove('hidden');
    }
  });
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById('loginError');
    errorEl.classList.add('hidden');

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        errorEl.textContent = data.message || 'Login failed';
        errorEl.classList.remove('hidden');
        return;
      }

      setToken(data.token);
      setUser(data.user);
      window.location.href = 'dashboard.html';
    } catch (err) {
      errorEl.textContent = 'Network error. Please try again.';
      errorEl.classList.remove('hidden');
    }
  });
}

const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    removeToken();
    window.location.href = '../index.html';
  });
}

async function createMeeting() {
  const name = prompt('Meeting name:');
  if (!name) return;

  try {
    const res = await fetch(`${API_URL}/rooms/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ name }),
    });
    const room = await res.json();
    if (res.ok) {
      window.location.href = `meeting.html?room=${room.roomId}`;
    } else {
      showNotification(room.message || 'Failed to create room');
    }
  } catch {
    showNotification('Failed to create room');
  }
}

const createRoomBtn = document.getElementById('createRoomBtn');
if (createRoomBtn) createRoomBtn.addEventListener('click', createMeeting);

const quickNewMeeting = document.getElementById('quickNewMeeting');
if (quickNewMeeting) quickNewMeeting.addEventListener('click', createMeeting);

const joinRoomBtn = document.getElementById('joinRoomBtn');
if (joinRoomBtn) {
  joinRoomBtn.addEventListener('click', () => {
    const code = document.getElementById('roomCodeInput').value.trim();
    if (code) window.location.href = `meeting.html?room=${code}`;
  });
  document.getElementById('roomCodeInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') joinRoomBtn.click();
  });
}

const quickJoinMeeting = document.getElementById('quickJoinMeeting');
if (quickJoinMeeting) {
  quickJoinMeeting.addEventListener('click', () => {
    document.getElementById('roomCodeInput').focus();
  });
}

const quickWhiteboard = document.getElementById('quickWhiteboard');
if (quickWhiteboard) {
  quickWhiteboard.addEventListener('click', () => {
    window.location.href = 'whiteboard.html';
  });
}

if (window.location.pathname.includes('dashboard') || window.location.pathname.includes('meeting')) {
  if (!isAuthenticated()) {
    const path = window.location.pathname.includes('dashboard') ? 'login.html' : '../pages/login.html';
    window.location.href = path;
  }
}
