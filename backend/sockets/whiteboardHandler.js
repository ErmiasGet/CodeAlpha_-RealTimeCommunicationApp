module.exports = (io, socket, onlineUsers) => {
  socket.on('whiteboard-draw', (data) => {
    const { roomId } = data;
    socket.to(roomId).emit('whiteboard-draw', data);
  });

  socket.on('whiteboard-clear', (data) => {
    const { roomId } = data;
    socket.to(roomId).emit('whiteboard-clear');
  });

  socket.on('whiteboard-undo', (data) => {
    const { roomId } = data;
    socket.to(roomId).emit('whiteboard-undo');
  });
};
