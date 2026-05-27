const Room = require('../models/Room');

module.exports = (io, socket, onlineUsers) => {
  socket.on('join-room', async (data) => {
    try {
      const { roomId } = data;

      if (onlineUsers.has(socket.userId)) {
        onlineUsers.get(socket.userId).currentRoom = roomId;
      }

      socket.join(roomId);

      const room = await Room.findOne({ roomId });
      if (room) {
        room.participants = room.participants.filter(
          (p) => p.userId.toString() !== socket.userId
        );
        room.participants.push({
          userId: socket.userId,
          username: socket.username,
        });
        await room.save();
      }

      socket.to(roomId).emit('user-joined', {
        userId: socket.userId,
        username: socket.username,
      });

      const socketsInRoom = await io.in(roomId).fetchSockets();
      const participants = socketsInRoom.map((s) => ({
        userId: s.data.userId,
        username: s.data.username,
      }));

      socket.emit('room-users', participants);
    } catch (error) {
      socket.emit('error', { message: 'Failed to join room' });
    }
  });

  socket.on('offer', (data) => {
    const { targetUserId, sdp } = data;
    socket.to(targetUserId).emit('offer', {
      sdp,
      userId: socket.userId,
      username: socket.username,
    });
  });

  socket.on('answer', (data) => {
    const { targetUserId, sdp } = data;
    socket.to(targetUserId).emit('answer', {
      sdp,
      userId: socket.userId,
    });
  });

  socket.on('ice-candidate', (data) => {
    const { targetUserId, candidate } = data;
    socket.to(targetUserId).emit('ice-candidate', {
      candidate,
      userId: socket.userId,
    });
  });

  socket.on('screen-share-start', (data) => {
    const { roomId } = data;
    socket.to(roomId).emit('screen-share-start', {
      userId: socket.userId,
      username: socket.username,
    });
  });

  socket.on('screen-share-stop', (data) => {
    const { roomId } = data;
    socket.to(roomId).emit('screen-share-stop', {
      userId: socket.userId,
    });
  });

  socket.on('video-toggle', (data) => {
    const { roomId, videoEnabled } = data;
    socket.to(roomId).emit('video-toggle', {
      userId: socket.userId,
      videoEnabled,
    });
  });

  socket.on('audio-toggle', (data) => {
    const { roomId, audioEnabled } = data;
    socket.to(roomId).emit('audio-toggle', {
      userId: socket.userId,
      audioEnabled,
    });
  });

  socket.on('file-shared', (data) => {
    const { roomId } = data;
    socket.to(roomId).emit('file-shared', data);
  });

  socket.on('leave-room', async (data) => {
    try {
      const { roomId } = data;
      socket.leave(roomId);

      const Room = require('../models/Room');
      const room = await Room.findOne({ roomId });
      if (room) {
        room.participants = room.participants.filter(
          (p) => p.userId.toString() !== socket.userId
        );
        if (room.participants.length === 0) room.isActive = false;
        await room.save();
      }

      io.to(roomId).emit('user-left', {
        userId: socket.userId,
        username: socket.username,
      });

      if (onlineUsers.has(socket.userId)) {
        onlineUsers.get(socket.userId).currentRoom = null;
      }
    } catch (error) {
      console.error('Leave room error:', error);
    }
  });
};
