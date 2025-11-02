const os = require('os');
const fs = require('fs');

const config = {
  server: {
    port: process.env.PORT || 3001,
    fallbackPorts: [3001, 3002, 3003, 8080, 8081],
    host: '0.0.0.0'
  },

  gpio: {
    ledPin: 17,
    buttonPin: 27,
    ledDirection: 'out',
    buttonDirection: 'in',
    buttonEdge: 'both'
  },

  demo: {
    buttonPressInterval: 5000,
    buttonPressDuration: 500
  },

  platform: {
    isLinux: os.platform() === 'linux',
    hasGpio: fs.existsSync('/sys/class/gpio'),
    isRaspberryPi: false
  }
};

function detectRaspberryPi() {
  if (!config.platform.isLinux) {
    return false;
  }

  if (!config.platform.hasGpio) {
    return false;
  }

  try {
    const cpuInfo = fs.readFileSync('/proc/cpuinfo', 'utf8');
    const isRPi = cpuInfo.includes('Raspberry Pi') || 
                  cpuInfo.includes('BCM') ||
                  cpuInfo.includes('Hardware	: BCM');
    return isRPi;
  } catch (error) {
    return fs.existsSync('/boot/config.txt') || 
           fs.existsSync('/boot/firmware/config.txt');
  }
}

config.platform.isRaspberryPi = detectRaspberryPi();

config.isDemoMode = function() {
  return !config.platform.isRaspberryPi;
};

config.getPlatformInfo = function() {
  return {
    os: os.platform(),
    arch: os.arch(),
    hostname: os.hostname(),
    isLinux: config.platform.isLinux,
    hasGpio: config.platform.hasGpio,
    isRaspberryPi: config.platform.isRaspberryPi,
    mode: config.isDemoMode() ? 'Demo' : 'Production'
  };
};

config.displayBanner = function() {
  const info = config.getPlatformInfo();
  
  console.log('\n============================================');
  console.log('🍓 Raspberry Pi GPIO Control');
  console.log('============================================');
  console.log(`Platform: ${info.os} (${info.arch})`);
  console.log(`Hostname: ${info.hostname}`);
  console.log(`GPIO Available: ${info.hasGpio ? 'Yes' : 'No'}`);
  console.log(`Raspberry Pi Detected: ${info.isRaspberryPi ? 'Yes ✓' : 'No'}`);
  console.log(`Mode: ${info.mode}`);
  console.log('============================================\n');
};

module.exports = config;
