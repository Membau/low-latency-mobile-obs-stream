const socket = io.connect(window.location.origin);
const localVideo = document.getElementById('localVideo');
const btnSwitchCamera = document.getElementById('btnSwitchCamera');
const status = document.getElementById('status');

const peerConnections = {};
let localStream = null;
let iceServersConfig = [];

const urlParams = new URLSearchParams(window.location.search);
let currentFacingMode = urlParams.get('cam') || 'environment';

// Lấy danh sách máy chủ TURN xịn từ Twilio
async function fetchTurnServers() {
  try {
    const response = await fetch('/api/turn');
    if (response.ok) {
      iceServersConfig = await response.json();
      console.log('Đã lấy mạng lưới TURN từ Twilio thành công!', iceServersConfig);
    } else {
      status.innerHTML = `<span style="color:red">Chưa cài đặt mã Twilio trên Server!</span>`;
    }
  } catch (err) {
    console.error('Không thể lấy TURN server', err);
  }
}

async function startCamera() {
  await fetchTurnServers();
  
  try {
    // Đẩy cấu hình lên mức tối đa vì H.264 trên WebRTC rất nhẹ
    localStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: currentFacingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: true
    });
    
    localVideo.srcObject = localStream;
    status.innerHTML = `Camera (<b>${currentFacingMode === 'user' ? 'Trước' : 'Sau'}</b>) - Mạng WebRTC HD`;
    socket.emit('broadcaster');
  } catch (err) {
    status.innerHTML = `<span style="color:red">Lỗi thiết bị: ${err.message}</span>`;
    console.error(err);
  }
}

socket.on('viewer_joined', (id) => {
  // Khởi tạo luồng P2P bọc qua Twilio TURN
  const peerConnection = new RTCPeerConnection({ iceServers: iceServersConfig });
  peerConnections[id] = peerConnection;

  localStream.getTracks().forEach(track => {
    peerConnection.addTrack(track, localStream);
  });

  peerConnection.onicecandidate = event => {
    if (event.candidate) {
      socket.emit('candidate', id, event.candidate);
    }
  };

  peerConnection.oniceconnectionstatechange = () => {
    console.log(`ICE State for ${id}:`, peerConnection.iceConnectionState);
    if (peerConnection.iceConnectionState === 'failed' || peerConnection.iceConnectionState === 'disconnected') {
      status.innerHTML = `<span style="color:orange">Kết nối bị nghẽn (ICE ${peerConnection.iceConnectionState}). Đang thử lại...</span>`;
    } else if (peerConnection.iceConnectionState === 'connected') {
      status.innerHTML = `Camera (<b>${currentFacingMode === 'user' ? 'Trước' : 'Sau'}</b>) - Đã kết nối WebRTC!`;
    }
  };

  peerConnection.createOffer()
    .then(sdp => peerConnection.setLocalDescription(sdp))
    .then(() => {
      socket.emit('offer', id, peerConnection.localDescription);
    });
});

socket.on('answer', (id, description) => {
  if (peerConnections[id]) peerConnections[id].setRemoteDescription(description);
});

socket.on('candidate', (id, candidate) => {
  if (peerConnections[id]) peerConnections[id].addIceCandidate(new RTCIceCandidate(candidate));
});

socket.on('disconnectPeer', (id) => {
  if (peerConnections[id]) {
    peerConnections[id].close();
    delete peerConnections[id];
  }
});

startCamera();

btnSwitchCamera.addEventListener('click', () => {
  const newCam = currentFacingMode === 'environment' ? 'user' : 'environment';
  window.location.href = `?cam=${newCam}`;
});
