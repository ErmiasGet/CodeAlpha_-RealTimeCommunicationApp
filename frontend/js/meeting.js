let socket;
let currentRoomId;
let timerInterval;
let lobbyStream = null;
let panelMode = null;

document.addEventListener('DOMContentLoaded', async () => {
  const user = getUser();
  if (!user) { window.location.href = 'login.html'; return; }
  const userId = user.id;

  const params = new URLSearchParams(window.location.search);
  const roomId = params.get('room');
  if (!roomId) { showNotification('No meeting code specified'); return; }

  currentRoomId = roomId;
  document.getElementById('lobbyRoomDisplay').innerHTML = `Meeting &middot; <strong>${roomId}</strong>`;

  // Show lobby
  document.getElementById('lobbyScreen').classList.remove('hidden');

  // Start lobby preview
  try {
    lobbyStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 360 } },
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    document.getElementById('lobbyVideo').srcObject = lobbyStream;
  } catch (err) {
    console.warn('Camera/mic not available:', err.message);
  }

  // Lobby controls
  const lobbyMic = document.getElementById('lobbyMic');
  const lobbyCam = document.getElementById('lobbyCam');

  lobbyMic.addEventListener('click', () => {
    const isOn = lobbyMic.classList.toggle('off');
    if (lobbyStream) lobbyStream.getAudioTracks().forEach(t => t.enabled = !isOn);
  });

  lobbyCam.addEventListener('click', () => {
    const isOn = lobbyCam.classList.toggle('off');
    if (lobbyStream) lobbyStream.getVideoTracks().forEach(t => t.enabled = !isOn);
  });

  // Join meeting
  document.getElementById('joinNowBtn').addEventListener('click', async () => {
    document.getElementById('lobbyScreen').classList.add('hidden');
    document.getElementById('meetingRoom').classList.remove('hidden');
    initMeeting(userId, roomId);
  });
});

async function initMeeting(userId, roomId) {
  document.getElementById('roomCodeDisplay').textContent = roomId;

  document.getElementById('copyRoomCode').addEventListener('click', () => {
    navigator.clipboard.writeText(roomId);
    showNotification('Meeting code copied');
  });

  const token = getToken();
  socket = io(API_BASE, { auth: { token } });

  socket.on('connect_error', (err) => {
    showNotification('Connection error: ' + err.message);
  });

  socket.on('connect', () => {
    socket.emit('join-room', { roomId });
  });

  socket.on('user-joined', (data) => {
    showNotification(`${data.username} joined`);
    addVideoContainer(data.userId, data.username);
    addParticipantToList(data.userId, data.username);
    createOffer(data.userId, socket);
  });

  socket.on('user-left', (data) => {
    showNotification(`${data.username} left`);
    removeVideoContainer(data.userId);
    removeParticipantFromList(data.userId);
    if (peers[data.userId]) { peers[data.userId].close(); delete peers[data.userId]; }
  });

  socket.on('room-users', (participants) => {
    const list = document.getElementById('participantsView');
    if (list) list.innerHTML = '';
    participants.forEach((p) => {
      if (p.userId !== userId) {
        addVideoContainer(p.userId, p.username);
        addParticipantToList(p.userId, p.username);
      }
    });
  });

  socket.on('offer', (data) => {
    addVideoContainer(data.userId, data.username);
    addParticipantToList(data.userId, data.username);
    handleOffer(data.sdp, data.userId, socket);
  });

  socket.on('answer', (data) => handleAnswer(data.sdp, data.userId));
  socket.on('ice-candidate', (data) => handleIceCandidate(data.candidate, data.userId));

  socket.on('screen-share-start', (data) => showNotification(`${data.username} started sharing screen`));
  socket.on('screen-share-stop', () => showNotification('Screen sharing stopped'));

  // Use lobby stream or start fresh
  if (lobbyStream) {
    localStream = lobbyStream;
    localVideoEnabled = true;
    localAudioEnabled = true;
    lobbyStream = null;
  } else {
    try {
      await startLocalStream(true, true);
    } catch (err) {
      console.warn('Could not access camera/mic');
    }
  }

  addVideoContainer(userId, 'You', true);
  const localVideo = document.getElementById(`video-${userId}`);
  if (localVideo && localStream) localVideo.srcObject = localStream;

  // Add self to participant list
  const user = getUser();
  if (user) addParticipantToList(userId, user.username);

  setupMeetingControls();
  setupPanelSystem();
  setupChat(socket, roomId);
  setupFileSharing(socket, roomId);
  startTimer();
}

function setupMeetingControls() {
  const micBtn = document.getElementById('toggleMic');
  micBtn.addEventListener('click', () => {
    const enabled = toggleLocalAudio();
    micBtn.classList.toggle('off', !enabled);
    if (socket && currentRoomId) socket.emit('audio-toggle', { roomId: currentRoomId, audioEnabled: enabled });
  });

  const camBtn = document.getElementById('toggleCam');
  camBtn.addEventListener('click', () => {
    const enabled = toggleLocalVideo();
    camBtn.classList.toggle('off', !enabled);
    if (socket && currentRoomId) socket.emit('video-toggle', { roomId: currentRoomId, videoEnabled: enabled });
  });

  const shareBtn = document.getElementById('shareScreen');
  shareBtn.addEventListener('click', async () => {
    if (!isSharingScreen) {
      const started = await startScreenShare(socket, currentRoomId);
      if (started) { shareBtn.classList.add('on'); shareBtn.querySelector('.ctrl-label').textContent = 'Stop'; }
    } else {
      await stopScreenShare(socket, currentRoomId);
      shareBtn.classList.remove('on'); shareBtn.querySelector('.ctrl-label').textContent = 'Share Screen';
    }
  });

  document.getElementById('endCall').addEventListener('click', () => {
    if (socket) { socket.emit('leave-room', { roomId: currentRoomId }); socket.disconnect(); }
    stopLocalStream();
    clearInterval(timerInterval);
    window.location.href = 'dashboard.html';
  });
}

function setupPanelSystem() {
  const panel = document.getElementById('sidePanel');
  const content = document.getElementById('panelContent');
  const title = document.getElementById('panelTitle');

  function showPanel(mode) {
    if (panelMode === mode) { panel.classList.remove('open'); panelMode = null; return; }
    panel.classList.add('open');
    panelMode = mode;
    ['chatView', 'participantsView', 'filesView'].forEach(id => {
      document.getElementById(id).classList.add('hidden');
    });
    if (mode === 'chat') {
      document.getElementById('chatView').classList.remove('hidden');
      title.textContent = 'Chat';
    } else if (mode === 'participants') {
      document.getElementById('participantsView').classList.remove('hidden');
      title.textContent = 'Participants';
    } else if (mode === 'files') {
      document.getElementById('filesView').classList.remove('hidden');
      title.textContent = 'Files';
    }
  }

  document.getElementById('toggleChatPanel').addEventListener('click', () => showPanel('chat'));
  document.getElementById('toggleParticipantsPanel').addEventListener('click', () => showPanel('participants'));
  document.getElementById('toggleFilesPanel').addEventListener('click', () => showPanel('files'));
  document.getElementById('closePanel').addEventListener('click', () => { panel.classList.remove('open'); panelMode = null; });
  document.getElementById('openWhiteboardBtn').addEventListener('click', () => {
    window.open(`whiteboard.html?room=${currentRoomId}`, '_blank');
  });
}

function addParticipantToList(userId, username) {
  const list = document.getElementById('participantsView');
  if (!list) return;
  if (document.getElementById(`plist-${userId}`)) return;

  const item = document.createElement('div');
  item.className = 'participant-item';
  item.id = `plist-${userId}`;
  item.innerHTML = `
    <div class="p-avatar">${username.charAt(0).toUpperCase()}</div>
    <span class="p-name">${username}</span>
    <span class="p-status" id="pstatus-${userId}"></span>
  `;
  list.appendChild(item);
}

function removeParticipantFromList(userId) {
  const item = document.getElementById(`plist-${userId}`);
  if (item) item.remove();
}

function startTimer() {
  let seconds = 0;
  const timerEl = document.getElementById('meetingTimer');
  timerInterval = setInterval(() => {
    seconds++;
    timerEl.textContent = `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
  }, 1000);
}

window.addEventListener('beforeunload', () => {
  if (socket) { socket.emit('leave-room', { roomId: currentRoomId }); socket.disconnect(); }
  stopLocalStream();
  if (lobbyStream) lobbyStream.getTracks().forEach(t => t.stop());
  clearInterval(timerInterval);
});
