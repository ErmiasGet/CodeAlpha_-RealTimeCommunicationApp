require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');
const fileRoutes = require('./routes/files');

const meetingHandler = require('./sockets/meetingHandler');
const chatHandler = require('./sockets/chatHandler');
const whiteboardHandler = require('./sockets/whiteboardHandler');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' ? false : '*',
    methods: ['GET', 'POST'],
  },
  maxHttpBufferSize: 1e8,
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/files', fileRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

if (process.env.NODE_ENV === 'production') {
  const frontendPath = path.join(__dirname, '..', 'frontend');
  app.use(express.static(frontendPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
  });
}

app.use(errorHandler);

const onlineUsers = new Map();

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication required'));

  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.id;
    socket.data.userId = decoded.id;
    next();
  } catch (error) {
    next(new Error('Invalid token'));
  }
});

io.on('connection', async (socket) => {
  const User = require('./models/User');
  const user = await User.findById(socket.userId);
  if (!user) {
    socket.disconnect(true);
    return;
  }
  socket.username = user.username;
  socket.data.username = user.username;

  onlineUsers.set(socket.userId, {
    socketId: socket.id,
    username: socket.username,
    currentRoom: null,
  });

  meetingHandler(io, socket, onlineUsers);
  chatHandler(io, socket, onlineUsers);
  whiteboardHandler(io, socket, onlineUsers);

  socket.on('disconnect', async () => {
    const userData = onlineUsers.get(socket.userId);
    if (userData && userData.currentRoom) {
      const Room = require('./models/Room');
      const room = await Room.findOne({ roomId: userData.currentRoom });
      if (room) {
        room.participants = room.participants.filter(
          (p) => p.userId.toString() !== socket.userId
        );
        if (room.participants.length === 0) room.isActive = false;
        await room.save();
      }

      io.to(userData.currentRoom).emit('user-left', {
        userId: socket.userId,
        username: socket.username,
      });
    }

    onlineUsers.delete(socket.userId);
  });
});

connectDB();

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
