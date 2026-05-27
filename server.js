const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const twilio = require('twilio');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

app.use(express.static('public'));

// ==========================================
// ⚠️ QUAN TRỌNG: ĐIỀN THÔNG SỐ TWILIO Ở ĐÂY
// ==========================================
const TWILIO_ACCOUNT_SID = 'NHẬP_ACCOUNT_SID_CỦA_BẠN';
const TWILIO_AUTH_TOKEN = 'NHẬP_AUTH_TOKEN_CỦA_BẠN';

app.get('/api/turn', async (req, res) => {
  try {
    if (TWILIO_ACCOUNT_SID.includes('NHẬP_')) {
      return res.status(400).json({ error: 'Vui lòng nhập Twilio SID và Token vào file server.js' });
    }
    const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
    const token = await client.tokens.create();
    res.json(token.iceServers); // Trả về danh sách TURN servers mới nhất
  } catch (err) {
    console.error('Lỗi lấy TURN Server:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// API kiểm tra trạng thái live (Dành cho bot hoặc OBS script)
app.get('/api/status', (req, res) => {
  res.json({
    isLive: broadcaster !== null,
    broadcasterId: broadcaster
  });
});

let broadcaster = null;

io.on('connection', (socket) => {
  // Báo hiệu Broadcaster lên sóng
  socket.on('broadcaster', () => {
    broadcaster = socket.id;
    socket.broadcast.emit('broadcaster_joined');
    console.log('Broadcaster connected:', broadcaster);
  });

  // Báo hiệu Viewer (PC/OBS) kết nối
  socket.on('viewer', () => {
    if (broadcaster) {
      socket.to(broadcaster).emit('viewer_joined', socket.id);
    }
  });

  // WebRTC Signaling
  socket.on('offer', (id, message) => {
    socket.to(id).emit('offer', socket.id, message);
  });

  socket.on('answer', (id, message) => {
    socket.to(id).emit('answer', socket.id, message);
  });

  socket.on('candidate', (id, message) => {
    socket.to(id).emit('candidate', socket.id, message);
  });

  socket.on('disconnect', () => {
    if (socket.id === broadcaster) {
      broadcaster = null;
      socket.broadcast.emit('disconnectPeer');
      console.log('Broadcaster disconnected');
    } else {
      if (broadcaster) socket.to(broadcaster).emit('disconnectPeer', socket.id);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`WebRTC (Twilio TURN) Streaming server running on port ${PORT}`);
});
