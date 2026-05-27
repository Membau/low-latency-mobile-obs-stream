const socket = io.connect(window.location.origin);
const remoteStream = document.getElementById('remoteStream');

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
  };

  peerConnection.onicecandidate = event => {
    if (event.candidate) {
      socket.emit('candidate', id, event.candidate);
    }
  };
});

socket.on('candidate', (id, candidate) => {
  if (peerConnection) peerConnection.addIceCandidate(new RTCIceCandidate(candidate)).catch(e => console.error(e));
});

socket.on('disconnectPeer', () => {
  if (peerConnection) peerConnection.close();
  remoteStream.srcObject = null;
});
