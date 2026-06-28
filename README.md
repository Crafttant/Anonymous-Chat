# ⏱️ TimeChat - Temporary Anonymous Chat App

A feature-rich, high-performance, and visually stunning anonymous chat application that prioritizes user privacy. Rooms are automatically wiped of all messages, media files, and whiteboard content once their custom timer expires.

The application works **completely out-of-the-box** using built-in, in-memory databases and local disk storage fallback. For production environments, it easily scales by connecting MongoDB, Redis, and Cloudinary.

---

## ✨ Features

- **🛡️ 100% Anonymous & Ephemeral**: No registration, no login, no tracking. Just enter your name, create/join a room, and start chatting.
- **⏱️ Auto-Expiring Rooms**: Set room lifetimes from 1 minute to 24 hours. A background sweeper deletes all messages, whiteboard drawings, and uploaded media from the database and storage upon expiry.
- **📞 Voice & Video Calling**: Real-time peer-to-peer multi-user calls using WebRTC mesh networking. Toggle your camera, mute your microphone, and see active speaker indications.
- **🎨 Collaborative Whiteboard**: Sketch ideas collaboratively on a real-time synchronized whiteboard with adjustable stroke widths and colors.
- **📁 Rich Media Sharing**: Upload images, audio recordings, and videos (up to 50MB) directly into the chat with instant interactive previewers.
- **💬 Real-Time Chat Features**:
  - Typing indicators (e.g., "*User is typing...*").
  - Live rich presence status (*idle*, *recording*, *drawing*, *typing*).
  - Message emoji reactions.
- **🌈 Premium Glassmorphic UI**: Beautifully designed responsive interface utilizing React 19, Tailwind CSS, and Framer Motion.

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: [React 19](https://react.dev/) + [Vite](https://vite.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **State Management**: [Zustand](https://zustand-demo.pmnd.rs/)
- **Icons**: [Lucide React](https://lucide.dev/)

### Backend
- **Server**: [Node.js](https://nodejs.org/) + [Express](https://expressjs.com/)
- **Real-Time Communication**: [Socket.io](https://socket.io/) (WebSockets & WebRTC Signaling)
- **File Handling**: [Multer](https://github.com/expressjs/multer)

### Services & Databases (with Zero-Config In-Memory Fallbacks)
- **Database**: [MongoDB](https://www.mongodb.com/) (Fallback: In-Memory JS Maps)
- **Caching**: [Redis](https://redis.io/) (Fallback: Local Memory Caching)
- **Cloud Storage**: [Cloudinary](https://cloudinary.com/) (Fallback: Local Disk Storage under `server/uploads/`)

---

## 🚀 Getting Started

### 📋 Prerequisites
Ensure you have **Node.js** (v18 or higher) and **npm** installed.

---

### 1. Backend Setup (`/server`)

1. Navigate to the server folder:
   ```bash
   cd server
   ```
2. Install the server dependencies:
   ```bash
   npm install
   ```
3. Set up the environment variables:
   ```bash
   cp .env.example .env
   ```
4. Run the backend server in development mode:
   ```bash
   npm run dev
   ```
   *Note: The server will run on [http://localhost:5000](http://localhost:5000).*

---

### 2. Frontend Setup (`/client`)

1. Open a new terminal and navigate to the client folder:
   ```bash
   cd client
   ```
2. Install the client dependencies:
   ```bash
   npm install
   ```
3. Set up the environment variables:
   ```bash
   cp .env.example .env
   ```
4. Run the frontend dev server:
   ```bash
   npm run dev
   ```
   *Note: The app will typically open on [http://localhost:5173](http://localhost:5173).*

---

## ⚙️ Environment Variables

### Server Configuration (`server/.env`)

Configure the following variables to customize the databases and file storage services:

| Variable | Description | Default / Fallback |
| :--- | :--- | :--- |
| `PORT` | The port the backend server listens to. | `5000` |
| `MONGODB_URI` | Connection URI for MongoDB database. | Omit to run in **In-Memory database mode** |
| `REDIS_URL` | Connection URL for Redis instances. | Omit to run in **In-Memory cache mode** |
| `CLOUDINARY_URL` | Complete Cloudinary connection string. | Omit to store uploads on **Local Disk** |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary Cloud Name (Alternative setup). | - |
| `CLOUDINARY_API_KEY` | Cloudinary API Key (Alternative setup). | - |
| `CLOUDINARY_API_SECRET` | Cloudinary API Secret (Alternative setup). | - |

### Client Configuration (`client/.env`)

| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_BACKEND_URL` | URL of the running backend server. | `http://localhost:5000` |

---

## 📂 Project Structure

```
anonymous-chat-app/
├── client/                      # React Frontend
│   ├── src/
│   │   ├── components/          # Reusable UI widgets (Whiteboard, VoiceVideoCall, etc.)
│   │   ├── pages/               # Main pages (Landing, Create, Join, ChatRoom)
│   │   ├── store/               # Zustand global store configuration
│   │   ├── App.jsx              # Main App entry & routing
│   │   ├── main.jsx             # React entry mounting
│   │   └── index.css            # Tailwind styles & premium custom keyframes
│   ├── .env.example             # Frontend environment template
│   └── package.json
│
├── server/                      # Node.js Express Backend
│   ├── config/                  # DB, Redis, and Cloudinary configuration
│   ├── routes/                  # Express REST APIs (Room creation, validation, upload)
│   ├── socket/                  # Socket.io events handler (Webrtc signaling, messaging)
│   ├── server.js                # Core bootstrap file & Expiration Sweeper loop
│   ├── .env.example             # Backend environment template
│   └── package.json
└── README.md                    # Root workspace documentation
```

---

## 🔒 Security & Privacy Notice
- Rooms expire automatically. Once a room expires, **all data related to that room is permanently deleted**.
- In-memory database mode preserves messages and drawings inside memory arrays. Restarting the server clears all active rooms instantly.
- Text messages and drawing paths are relayed in real-time. Video and audio streams are directly negotiated peer-to-peer (P2P) using WebRTC, minimizing server bandwidth usage.
