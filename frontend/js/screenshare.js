let screenShareStream = null;
let isSharingScreen = false;

async function startScreenShare(socket, roomId) {
  try {
    const user = getUser();
    if (!user) return false;

    screenShareStream = await navigator.mediaDevices.getDisplayMedia({
      video: { cursor: 'always' },
      audio: true,
    });

    isSharingScreen = true;
    const videoTrack = screenShareStream.getVideoTracks()[0];

    for (const uid in peers) {
      const sender = peers[uid].getSenders().find((s) => s.track && s.track.kind === 'video');
      if (sender) await sender.replaceTrack(videoTrack);
    }

    const localVideo = document.getElementById(`video-${user.id}`);
    if (localVideo) localVideo.srcObject = screenShareStream;

    socket.emit('screen-share-start', { roomId });

    videoTrack.onended = () => stopScreenShare(socket, roomId);
    return true;
  } catch (err) {
    console.error('Screen share error:', err);
    return false;
  }
}

async function stopScreenShare(socket, roomId) {
  const user = getUser();
  if (!user) return;

  if (screenShareStream) {
    screenShareStream.getTracks().forEach((t) => t.stop());
    screenShareStream = null;
  }

  isSharingScreen = false;

  if (localStream) {
    const videoTrack = localStream.getVideoTracks()[0];
    for (const uid in peers) {
      const sender = peers[uid].getSenders().find((s) => s.track && s.track.kind === 'video');
      if (sender) await sender.replaceTrack(videoTrack);
    }

    const localVideo = document.getElementById(`video-${user.id}`);
    if (localVideo) localVideo.srcObject = localStream;
  }

  socket.emit('screen-share-stop', { roomId });
}
