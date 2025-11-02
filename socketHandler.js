const gpioController = require('./gpioController');

let io = null;
let connectedClients = 0;

function initialize(socketIoInstance) {
  io = socketIoInstance;
  io.on('connection', handleConnection);
  gpioController.watchButton(handleButtonChange);
  console.log('✓ Socket.io handlers initialized\n');
}

function handleConnection(socket) {
  connectedClients++;
  console.log(`👤 Client connected: ${socket.id} (Total: ${connectedClients})`);
  
  sendInitialStatus(socket);
  
  socket.on('toggleLed', () => handleLedToggle(socket));
  socket.on('getLedState', () => handleGetLedState(socket));
  socket.on('getButtonState', () => handleGetButtonState(socket));
  socket.on('disconnect', () => handleDisconnection(socket));
}

function handleDisconnection(socket) {
  connectedClients--;
  console.log(`👤 Client disconnected: ${socket.id} (Total: ${connectedClients})`);
}

function sendInitialStatus(socket) {
  socket.emit('demoMode', {
    isDemoMode: gpioController.isDemoMode
  });
  
  socket.emit('ledStatus', {
    state: gpioController.getLedState()
  });
  
  socket.emit('buttonStatus', {
    pressed: gpioController.getButtonState() === 1
  });
  
  console.log(`  → Sent initial status to ${socket.id}`);
}

function handleLedToggle(socket) {
  console.log(`🔄 LED toggle requested by ${socket.id}`);
  const newState = gpioController.toggleLed();
  broadcastLedStatus(newState);
}

function broadcastLedStatus(state) {
  if (io) {
    io.emit('ledStatus', { state: state });
    console.log(`  → Broadcast LED status: ${state === 1 ? 'ON' : 'OFF'} to ${connectedClients} client(s)`);
  }
}

function handleGetLedState(socket) {
  const state = gpioController.getLedState();
  socket.emit('ledStatus', { state: state });
  console.log(`  → Sent LED state to ${socket.id}: ${state === 1 ? 'ON' : 'OFF'}`);
}

function handleButtonChange(value) {
  broadcastButtonStatus(value === 1);
}

function broadcastButtonStatus(pressed) {
  if (io) {
    io.emit('buttonStatus', { pressed: pressed });
  }
}

function handleGetButtonState(socket) {
  const state = gpioController.getButtonState();
  socket.emit('buttonStatus', { pressed: state === 1 });
  console.log(`  → Sent button state to ${socket.id}: ${state === 1 ? 'PRESSED' : 'RELEASED'}`);
}

function getConnectedClientCount() {
  return connectedClients;
}

function refreshLedStatus() {
  broadcastLedStatus(gpioController.getLedState());
}

function refreshButtonStatus() {
  broadcastButtonStatus(gpioController.getButtonState() === 1);
}

module.exports = {
  initialize,
  getConnectedClientCount,
  refreshLedStatus,
  refreshButtonStatus,
  broadcastLedStatus,
  broadcastButtonStatus
};
