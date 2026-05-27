let wbSocket = null;
let isDrawing = false;
let lastX = 0;
let lastY = 0;
let currentTool = 'pen';
let currentColor = '#000000';
let currentSize = 3;
let drawHistory = [];
let historyIndex = -1;
let wbConnected = false;
let canvas = null;
let ctx = null;

function getCanvas() {
  if (!canvas) canvas = document.getElementById('whiteboardCanvas');
  return canvas;
}

function getCtx() {
  if (!ctx) ctx = getCanvas().getContext('2d');
  return ctx;
}

function saveState() {
  const c = getCanvas();
  const dataUrl = c.toDataURL();
  historyIndex++;
  drawHistory = drawHistory.slice(0, historyIndex);
  drawHistory.push(dataUrl);
}

function redrawHistory() {
  const c = getCanvas();
  const cx = getCtx();
  if (historyIndex >= 0 && drawHistory[historyIndex]) {
    const img = new Image();
    img.onload = () => {
      cx.clearRect(0, 0, c.width, c.height);
      cx.drawImage(img, 0, 0);
    };
    img.src = drawHistory[historyIndex];
  }
}

function resizeCanvas() {
  const c = getCanvas();
  const cx = getCtx();
  c.width = c.clientWidth;
  c.height = c.clientHeight;
  redrawHistory();
}

function setTool(tool) {
  currentTool = tool;
  document.querySelectorAll('.tool-btn').forEach((b) => b.classList.remove('active'));
  document.getElementById(`${tool}Tool`).classList.add('active');
  getCanvas().style.cursor = tool === 'eraser' ? 'cell' : tool === 'text' ? 'text' : 'crosshair';
}

function getPos(e) {
  const c = getCanvas();
  const rect = c.getBoundingClientRect();
  const x = (e.offsetX !== undefined ? e.offsetX : e.clientX - rect.left) * (c.width / rect.width);
  const y = (e.offsetY !== undefined ? e.offsetY : e.clientY - rect.top) * (c.height / rect.height);
  return { x, y };
}

function startDraw(e) {
  isDrawing = true;
  const pos = getPos(e);
  lastX = pos.x;
  lastY = pos.y;

  if (currentTool === 'text') {
    const text = prompt('Enter text:');
    if (text) {
      const cx = getCtx();
      cx.font = `${currentSize * 5}px sans-serif`;
      cx.fillStyle = currentColor;
      cx.fillText(text, pos.x, pos.y);

      saveState();
      if (wbConnected && wbSocket) {
        wbSocket.emit('whiteboard-draw', {
          roomId: document.getElementById('wbRoomId').value,
          type: 'text',
          x: pos.x / getCanvas().width,
          y: pos.y / getCanvas().height,
          color: currentColor,
          size: currentSize,
          text,
        });
      }
    }
    isDrawing = false;
  }
}

function draw(e) {
  if (!isDrawing || currentTool === 'text') return;
  const pos = getPos(e);
  const cx = getCtx();

  cx.beginPath();
  cx.moveTo(lastX, lastY);
  cx.lineTo(pos.x, pos.y);

  if (currentTool === 'eraser') {
    cx.strokeStyle = '#ffffff';
    cx.lineWidth = currentSize * 5;
  } else {
    cx.strokeStyle = currentColor;
    cx.lineWidth = currentSize;
  }

  cx.lineCap = 'round';
  cx.lineJoin = 'round';
  cx.stroke();

  if (wbConnected && wbSocket) {
    const c = getCanvas();
    wbSocket.emit('whiteboard-draw', {
      roomId: document.getElementById('wbRoomId').value,
      type: currentTool === 'eraser' ? 'eraser' : 'draw',
      lastX: lastX / c.width,
      lastY: lastY / c.height,
      x: pos.x / c.width,
      y: pos.y / c.height,
      color: currentTool === 'eraser' ? '#ffffff' : currentColor,
      size: currentTool === 'eraser' ? currentSize * 5 : currentSize,
    });
  }

  lastX = pos.x;
  lastY = pos.y;
}

function stopDraw() {
  if (isDrawing) {
    isDrawing = false;
    saveState();
  }
}

function clearBoard() {
  if (!confirm('Clear the entire whiteboard?')) return;
  const cx = getCtx();
  cx.clearRect(0, 0, getCanvas().width, getCanvas().height);
  saveState();
  if (wbConnected && wbSocket) {
    wbSocket.emit('whiteboard-clear', {
      roomId: document.getElementById('wbRoomId').value,
    });
  }
}

function undo() {
  if (historyIndex > 0) {
    historyIndex--;
    redrawHistory();
    if (wbConnected && wbSocket) {
      wbSocket.emit('whiteboard-undo', {
        roomId: document.getElementById('wbRoomId').value,
      });
    }
  }
}

function connectWB() {
  const roomId = document.getElementById('wbRoomId').value.trim();
  if (!roomId) {
    showNotification('Enter a Room ID to sync', 'error');
    return;
  }

  const token = getToken();
  if (!token) {
    showNotification('Please log in first', 'error');
    return;
  }

  const statusEl = document.getElementById('wbSyncStatus');
  statusEl.textContent = 'Connecting...';
  statusEl.className = 'sync-status connecting';

  wbSocket = io(API_BASE, { auth: { token } });

  wbSocket.on('connect', () => {
    wbConnected = true;
    statusEl.textContent = 'Synced';
    statusEl.className = 'sync-status online';
    document.getElementById('connectWB').classList.add('hidden');
    document.getElementById('disconnectWB').classList.remove('hidden');
    wbSocket.emit('join-room', { roomId });
  });

  wbSocket.on('whiteboard-draw', (data) => {
    const c = getCanvas();
    const cx = getCtx();

    if (data.type === 'text') {
      cx.font = `${data.size * 5}px sans-serif`;
      cx.fillStyle = data.color;
      cx.fillText(data.text, data.x * c.width, data.y * c.height);
      return;
    }

    cx.beginPath();
    cx.moveTo(data.lastX * c.width, data.lastY * c.height);
    cx.lineTo(data.x * c.width, data.y * c.height);
    cx.strokeStyle = data.color;
    cx.lineWidth = data.size;
    cx.lineCap = 'round';
    cx.lineJoin = 'round';
    cx.stroke();
  });

  wbSocket.on('whiteboard-clear', () => {
    const cx = getCtx();
    cx.clearRect(0, 0, getCanvas().width, getCanvas().height);
    drawHistory = [];
    historyIndex = -1;
    saveState();
  });

  wbSocket.on('whiteboard-undo', () => {
    undo();
  });

  wbSocket.on('disconnect', () => {
    wbConnected = false;
    statusEl.textContent = 'Offline';
    statusEl.className = 'sync-status offline';
    document.getElementById('connectWB').classList.remove('hidden');
    document.getElementById('disconnectWB').classList.add('hidden');
  });

  wbSocket.on('connect_error', () => {
    statusEl.textContent = 'Connection failed';
    statusEl.className = 'sync-status offline';
  });
}

function disconnectWB() {
  if (wbSocket) {
    wbSocket.disconnect();
    wbSocket = null;
  }
  wbConnected = false;
  document.getElementById('wbSyncStatus').textContent = 'Offline';
  document.getElementById('wbSyncStatus').className = 'sync-status offline';
  document.getElementById('connectWB').classList.remove('hidden');
  document.getElementById('disconnectWB').classList.add('hidden');
}

document.addEventListener('DOMContentLoaded', () => {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const params = new URLSearchParams(window.location.search);
  const roomFromUrl = params.get('room');
  if (roomFromUrl) {
    document.getElementById('wbRoomId').value = roomFromUrl;
    connectWB();
  }

  getCanvas().addEventListener('mousedown', startDraw);
  getCanvas().addEventListener('mousemove', draw);
  getCanvas().addEventListener('mouseup', stopDraw);
  getCanvas().addEventListener('mouseleave', stopDraw);

  getCanvas().addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = getCanvas().getBoundingClientRect();
    startDraw({ offsetX: touch.clientX - rect.left, offsetY: touch.clientY - rect.top });
  });
  getCanvas().addEventListener('touchmove', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = getCanvas().getBoundingClientRect();
    draw({ offsetX: touch.clientX - rect.left, offsetY: touch.clientY - rect.top });
  });
  getCanvas().addEventListener('touchend', stopDraw);

  document.getElementById('penTool').addEventListener('click', () => setTool('pen'));
  document.getElementById('eraserTool').addEventListener('click', () => setTool('eraser'));
  document.getElementById('textTool').addEventListener('click', () => setTool('text'));
  document.getElementById('clearBoard').addEventListener('click', clearBoard);
  document.getElementById('undoBtn').addEventListener('click', undo);

  document.getElementById('colorPicker').addEventListener('input', (e) => {
    currentColor = e.target.value;
  });

  document.getElementById('brushSize').addEventListener('input', (e) => {
    currentSize = parseInt(e.target.value);
    document.getElementById('brushSizeValue').textContent = currentSize;
  });

  document.getElementById('connectWB').addEventListener('click', connectWB);
  document.getElementById('disconnectWB').addEventListener('click', disconnectWB);

  saveState();
});
