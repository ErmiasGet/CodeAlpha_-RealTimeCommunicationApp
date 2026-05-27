# CollabMeet - Real-Time Communication & Collaboration App

A full-stack real-time collaboration platform combining video conferencing, screen sharing, collaborative whiteboard, file sharing, and live chat — inspired by Zoom, Google Meet, and Miro.

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript, WebRTC, Canvas API, Socket.io-client
- **Backend:** Node.js, Express.js, Socket.io, JWT, bcrypt, Multer
- **Database:** MongoDB with Mongoose

## Features

- Video conferencing with multiple participants (WebRTC)
- Screen sharing (entire screen, window, or tab)
- Collaborative real-time whiteboard (Canvas + Socket.io)
- File sharing during meetings
- Real-time chat with typing indicators
- JWT authentication with bcrypt password hashing
- Dark/light mode
- Responsive design
- Meeting room creation and management

## Project Structure

```
├── backend/
│   ├── config/          # Database connection
│   ├── controllers/     # Route handlers (auth, room, file)
│   ├── middleware/       # Auth middleware, error handler
│   ├── models/          # Mongoose schemas (User, Room, Message, File)
│   ├── routes/          # Express routes
│   ├── sockets/         # Socket.io event handlers (meeting, chat, whiteboard)
│   ├── uploads/         # Uploaded files directory
│   ├── utils/           # Validators
│   └── server.js        # Entry point
├── frontend/
│   ├── pages/           # HTML pages (login, register, dashboard, meeting, whiteboard)
│   ├── css/             # Stylesheets (main, meeting, whiteboard, dark-mode)
│   ├── js/              # Client-side JS (auth, webrtc, meeting, chat, whiteboard, etc.)
│   └── index.html       # Landing page
└── package.json         # Root scripts
```

## Installation

### Prerequisites

- Node.js v18+
- MongoDB (local or Atlas)

### Setup

1. **Clone the repository**

```bash
git clone <repo-url>
cd realtime-collab-app
```

2. **Install backend dependencies**

```bash
npm run install:backend
```

3. **Configure environment variables**

Edit `backend/.env`:

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/realtime-collab
JWT_SECRET=your_jwt_secret_key_change_in_production
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

4. **Start MongoDB**

Ensure MongoDB is running locally or update `MONGODB_URI` to point to your Atlas instance.

5. **Run the server**

```bash
npm run dev
```

The server starts at `http://localhost:5000`.

6. **Open the app**

Open `frontend/index.html` in a browser, or serve the frontend directory with a static server:

```bash
npx serve frontend
```

## API Endpoints

### Auth
| Method | Endpoint             | Description        |
|--------|----------------------|--------------------|
| POST   | `/api/auth/register` | Register new user  |
| POST   | `/api/auth/login`    | Login user         |
| GET    | `/api/auth/me`       | Get current user   |

### Rooms
| Method | Endpoint                | Description      |
|--------|-------------------------|------------------|
| POST   | `/api/rooms/create`     | Create meeting   |
| GET    | `/api/rooms/:id`        | Get room details |
| POST   | `/api/rooms/:id/join`   | Join a room      |
| POST   | `/api/rooms/:id/leave`  | Leave a room     |

### Files
| Method | Endpoint                  | Description        |
|--------|---------------------------|--------------------|
| POST   | `/api/files/upload`        | Upload file        |
| GET    | `/api/files/:roomId`       | List room files    |
| GET    | `/api/files/download/:id`  | Download file      |

## Socket.io Events

| Event              | Direction       | Description                |
|--------------------|-----------------|----------------------------|
| `join-room`        | Client→Server   | Join a meeting room        |
| `user-joined`      | Server→Client   | Notify new participant     |
| `user-left`        | Server→Client   | Notify participant left    |
| `offer`            | Bidirectional   | WebRTC SDP offer           |
| `answer`           | Bidirectional   | WebRTC SDP answer          |
| `ice-candidate`    | Bidirectional   | WebRTC ICE candidate       |
| `chat-message`     | Bidirectional   | Send/receive chat message  |
| `typing`           | Bidirectional   | Typing indicator           |
| `whiteboard-draw`  | Bidirectional   | Whiteboard drawing data    |
| `whiteboard-clear` | Bidirectional   | Clear whiteboard           |
| `screen-share-start`| Bidirectional  | Screen sharing started     |
| `screen-share-stop`| Bidirectional   | Screen sharing stopped     |
| `file-shared`      | Bidirectional   | File shared notification   |
| `video-toggle`     | Bidirectional   | Video on/off status        |
| `audio-toggle`     | Bidirectional   | Audio on/off status        |

## Deployment

### Backend (Render / Railway / Fly.io)

1. Set environment variables in your hosting dashboard
2. Build command: `npm install`
3. Start command: `npm start`
4. Ensure MongoDB is accessible (use MongoDB Atlas)

### Frontend

Serve the `frontend/` directory via any static hosting (Netlify, Vercel, Cloudflare Pages). Update the `API_BASE` in `frontend/js/app.js` to point to your deployed backend URL.

## Security

- JWT-based authentication with token expiry
- bcrypt password hashing (12 salt rounds)
- Input validation and sanitization
- Protected API routes
- WebRTC encrypted media channels (DTLS-SRTP)
- CORS configuration
- Environment variable management

## License

MIT
