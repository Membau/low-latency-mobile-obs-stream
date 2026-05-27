const socket = io.connect(window.location.origin);
const remoteStream = document.getElementById('remoteStream');
const status = document.getElementById('status');

let peerConnection;
let iceServersConfig = [];

async function fetchTurnServers() {
  try {
    const response = await fetch('/api/turn');
    if (response.ok) {
      iceServersConfig = await response.json();
    }
  } catch (err) {
    console.error(err);
  }
}

fetchTurnServers().then(() => {
  socket.emit('viewer');
});

socket.on('broadcaster_joined', () => {
  socket.emit('viewer');
});

socket.on('offer', (id, description) => {
  peerConnection = new RTCPeerConnection({ iceServers: iceServersConfig });
  
  peerConnection.setRemoteDescription(description)
    .then(() => peerConnection.createAnswer())
    .then(sdp => peerConnection.setLocalDescription(sdp))
    .then(() => {
      socket.emit('answer', id, peerConnection.localDescription);
    });

  peerConnection.ontrack = event => {
    remoteStream.srcObject = event.streams[0];
    if (status) status.innerHTML = "Đang xem Live (WebRTC H.264 HD)";
    
    // Mở khoá nút bật tiếng
    const btnUnmute = document.getElementById('btnUnmute');
    if (btnUnmute) {
      btnUnmute.style.display = 'inline-block';
      btnUnmute.onclick = () => {
        remoteStream.muted = false;
        btnUnmute.style.display = 'none';
      };
    }
  };

  peerConnection.onicecandidate = event => {
    if (event.candidate) {
      socket.emit('candidate', id, event.candidate);
    }
  };

  peerConnection.oniceconnectionstatechange = () => {
    console.log('ICE State:', peerConnection.iceConnectionState);
    if (status) {
      if (peerConnection.iceConnectionState === 'connected') {
        status.innerHTML = "Kết nối THÀNH CÔNG (WebRTC H.264 HD) 🚀";
      } else if (peerConnection.iceConnectionState === 'failed') {
        status.innerHTML = "<span style='color:red'>Lỗi tường lửa: Không thể xuyên thủng (ICE Failed)</span>";
      } else {
        status.innerHTML = `Đang đàm phán luồng... (${peerConnection.iceConnectionState})`;
      }
    }
  };
});

socket.on('candidate', (id, candidate) => {
  if (peerConnection) peerConnection.addIceCandidate(new RTCIceCandidate(candidate)).catch(e => console.error(e));
});

socket.on('disconnectPeer', () => {
  if (peerConnection) peerConnection.close();
  remoteStream.srcObject = null;
  if(status) status.innerHTML = "Mất kết nối. Đang chờ...";
});
