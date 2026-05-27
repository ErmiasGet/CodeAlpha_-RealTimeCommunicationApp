const peers = {};
let localStream = null;
let localVideoEnabled = true;
let localAudioEnabled = true;

const iceServers = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

async function startLocalStream(videoEnabled = true, audioEnabled = true) {
  try {
    localStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    localVideoEnabled = videoEnabled;
    localAudioEnabled = audioEnabled;
    return localStream;
  } catch (err) {
    console.error('Error accessing media devices:', err);
    throw err;
  }
}

function stopLocalStream() {
  if (localStream) {
    localStream.getTracks().forEach((track) => track.stop());
    localStream = null;
  }
}

function toggleLocalVideo() {
  if (localStream) {
    localVideoEnabled = !localVideoEnabled;
    localStream.getVideoTracks().forEach((track) => { track.enabled = localVideoEnabled; });
  }
  return localVideoEnabled;
}

function toggleLocalAudio() {
  if (localStream) {
    localAudioEnabled = !localAudioEnabled;
    localStream.getAudioTracks().forEach((track) => { track.enabled = localAudioEnabled; });
  }
  return localAudioEnabled;
}

function updateParticipantCount() {
  const el = document.getElementById('participantCount');
  if (el) {
    const tiles = document.querySelectorAll('.video-tile');
    el.textContent = tiles.length || 1;
  }
}

function createPeerConnection(targetUserId, socket) {
  if (peers[targetUserId]) {
    peers[targetUserId].close();
    delete peers[targetUserId];
  }

  const pc = new RTCPeerConnection(iceServers);

  if (localStream) {
    localStream.getTracks().forEach((track) => {
      pc.addTrack(track, localStream);
    });
  }

  pc.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit('ice-candidate', { targetUserId, candidate: event.candidate });
    }
  };

  pc.ontrack = (event) => {
    const remoteVideo = document.getElementById(`video-${targetUserId}`);
    if (remoteVideo && remoteVideo.srcObject !== event.streams[0]) {
      remoteVideo.srcObject = event.streams[0];
    }
  };

  pc.oniceconnectionstatechange = () => {
    if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
      removeVideoContainer(targetUserId);
      if (peers[targetUserId]) {
        peers[targetUserId].close();
        delete peers[targetUserId];
      }
      updateParticipantCount();
    }
  };

  peers[targetUserId] = pc;
  return pc;
}

async function createOffer(targetUserId, socket) {
  const pc = createPeerConnection(targetUserId, socket);
  try {
    const sdp = await pc.createOffer();
    await pc.setLocalDescription(sdp);
    socket.emit('offer', { targetUserId, sdp });
  } catch (err) {
    console.error('Error creating offer:', err);
  }
}

async function handleOffer(sdp, senderId, socket) {
  const pc = createPeerConnection(senderId, socket);
  try {
    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit('answer', { targetUserId: senderId, sdp: answer });
  } catch (err) {
    console.error('Error handling offer:', err);
  }
}

async function handleAnswer(sdp, senderId) {
  const pc = peers[senderId];
  if (pc) {
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    } catch (err) {
      console.error('Error handling answer:', err);
    }
  }
}

async function handleIceCandidate(candidate, senderId) {
  const pc = peers[senderId];
  if (pc) {
    try {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (err) {
      console.error('Error adding ICE candidate:', err);
    }
  }
}

function removeVideoContainer(userId) {
  const tile = document.getElementById(`vtile-${userId}`);
  if (tile) tile.remove();
  updateParticipantCount();
}

function addVideoContainer(userId, username, isLocal = false) {
  const grid = document.getElementById('videoGrid');
  if (!grid) return;
  if (document.getElementById(`vtile-${userId}`)) return;

  const placeholder = grid.querySelector('.video-placeholder');
  if (placeholder) placeholder.remove();

  const tile = document.createElement('div');
  tile.className = `video-tile${isLocal ? ' local-pip' : ''}`;
  tile.id = `vtile-${userId}`;

  const video = document.createElement('video');
  video.id = `video-${userId}`;
  video.autoplay = true;
  video.playsInline = true;
  if (isLocal) video.muted = true;

  const overlay = document.createElement('div');
  overlay.className = 'tile-overlay';

  const label = document.createElement('span');
  label.className = 'tile-label';
  label.textContent = isLocal ? 'You' : username;

  const badge = document.createElement('span');
  badge.className = 'tile-badge';
  badge.id = `tbadge-${userId}`;

  overlay.appendChild(label);
  overlay.appendChild(badge);
  tile.appendChild(video);
  tile.appendChild(overlay);
  grid.appendChild(tile);
  updateParticipantCount();
}
