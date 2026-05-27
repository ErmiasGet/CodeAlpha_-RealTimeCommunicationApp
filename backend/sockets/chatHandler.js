const Message = require('../models/Message');

module.exports = (io, socket, onlineUsers) => {
  socket.on('chat-message', async (data) => {
    try {
      const { roomId, content } = data;

      const message = await Message.create({
        roomId,
        sender: socket.userId,
        username: socket.username,
        content,
      });

      io.to(roomId).emit('chat-message', {
        id: message._id,
        sender: socket.userId,
        username: socket.username,
        content: message.content,
        timestamp: message.timestamp,
      });
    } catch (error) {
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  socket.on('typing', (data) => {
    const { roomId, isTyping } = data;
    socket.to(roomId).emit('typing', {
      userId: socket.userId,
      username: socket.username,
      isTyping,
    });
  });

  socket.on('get-messages', async (data) => {
    try {
      const { roomId } = data;
      const messages = await Message.find({ roomId })
        .sort('timestamp')
        .limit(100);
      socket.emit('message-history', messages);
    } catch (error) {
      socket.emit('error', { message: 'Failed to load messages' });
    }
  });
};
