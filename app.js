const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const config = require('./config');
const gpioController = require('./gpioController');
const socketHandler = require('./socketHandler');

config.displayBanner();

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    mode: config.isDemoMode() ? 'demo' : 'production',
    platform: config.getPlatformInfo(),
    connectedClients: socketHandler.getConnectedClientCount()
  });
});

console.log('Initializing GPIO...');
const gpioInitialized = gpioController.initialize();

if (!gpioInitialized) {
  console.error('❌ Failed to initialize GPIO. Exiting...');
  process.exit(1);
}

console.log('Initializing Socket.io...');
socketHandler.initialize(io);

function startServer(port, fallbackPorts = []) {
  server.listen(port, config.server.host, () => {
    displayServerInfo(port);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`⚠️  Port ${port} is already in use.`);
      
      if (fallbackPorts.length > 0) {
        const nextPort = fallbackPorts.shift();
        console.log(`🔄 Trying port ${nextPort}...\n`);
        startServer(nextPort, fallbackPorts);
      } else {
        console.error('\n❌ All ports are in use. Please free up a port or specify a different one.');
        console.error('   You can set a custom port using: PORT=3005 node app.js\n');
        cleanup();
        process.exit(1);
      }
    } else {
      console.error('\n❌ Server error:', err.message);
      cleanup();
      process.exit(1);
    }
  });
}

function displayServerInfo(port) {
  const networkInterfaces = require('os').networkInterfaces();
  const addresses = [];
  
  for (const interfaceName in networkInterfaces) {
    const interfaces = networkInterfaces[interfaceName];
    for (const iface of interfaces) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }
  
  console.log('============================================');
  console.log('🚀 SERVER STARTED SUCCESSFULLY');
  console.log('============================================');
  console.log(`Port: ${port}`);
  console.log(`Mode: ${config.isDemoMode() ? '🎬 Demo Mode' : '🍓 Production Mode'}`);
  console.log('\nAccess the web interface at:');
  console.log(`  → http://localhost:${port}`);
  
  if (addresses.length > 0) {
    addresses.forEach(addr => {
      console.log(`  → http://${addr}:${port}`);
    });
  }
  
  console.log('\nPress Ctrl+C to stop the server');
  console.log('============================================\n');
  
  if (config.isDemoMode()) {
    console.log('💡 Demo Mode Tips:');
    console.log('  • LED toggle is simulated (no hardware needed)');
    console.log('  • Button presses occur automatically every 5 seconds');
    console.log('  • Perfect for development and testing!');
    console.log('  • To run on Raspberry Pi, transfer files and run: sudo node app.js\n');
  } else {
    console.log('🔧 Hardware Tips:');
    console.log('  • LED connected to GPIO 17');
    console.log('  • Button connected to GPIO 27');
    console.log('  • Press the physical button to see real-time updates!\n');
  }
}

const primaryPort = config.server.port;
const fallbackPorts = [...config.server.fallbackPorts].filter(p => p !== primaryPort);

startServer(primaryPort, fallbackPorts);

function cleanup() {
  console.log('\n\n🛑 Shutting down gracefully...');
  
  try {
    gpioController.cleanup();
    server.close(() => {
      console.log('✓ Server closed');
    });
    console.log('✓ Shutdown complete\n');
  } catch (error) {
    console.error('❌ Error during shutdown:', error.message);
  }
}

process.on('SIGINT', () => {
  cleanup();
  process.exit(0);
});

process.on('SIGTERM', () => {
  cleanup();
  process.exit(0);
});

process.on('uncaughtException', (error) => {
  console.error('\n❌ Uncaught Exception:', error);
  cleanup();
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('\n❌ Unhandled Rejection at:', promise, 'reason:', reason);
  cleanup();
  process.exit(1);
});
