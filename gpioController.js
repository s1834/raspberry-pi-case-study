const config = require('./config');

let Gpio;
const isDemoMode = config.isDemoMode();

try {
  if (!isDemoMode) {
    Gpio = require('onoff').Gpio;
    console.log('✓ Loaded real GPIO library (onoff)');
  } else {
    throw new Error('Not on Raspberry Pi - using mock GPIO');
  }
} catch (error) {
  Gpio = require('./mockGpio').Gpio;
  console.log('🎬 Loaded mock GPIO library (demo mode)');
}

let LED = null;
let BUTTON = null;
let ledState = 0;
let buttonWatchCallback = null;

function initialize() {
  try {
    LED = new Gpio(config.gpio.ledPin, config.gpio.ledDirection);
    LED.writeSync(0);
    
    BUTTON = new Gpio(
      config.gpio.buttonPin,
      config.gpio.buttonDirection,
      config.gpio.buttonEdge
    );
    
    console.log('\nGPIO Pins Initialized:');
    console.log(`  - LED: GPIO ${config.gpio.ledPin} (Output)`);
    console.log(`  - Button: GPIO ${config.gpio.buttonPin} (Input with edge detection)`);
    console.log('');
    
    return true;
  } catch (error) {
    console.error('❌ Error initializing GPIO:', error.message);
    return false;
  }
}

function toggleLed() {
  ledState = ledState === 0 ? 1 : 0;
  LED.writeSync(ledState);
  
  const status = ledState === 1 ? 'ON' : 'OFF';
  console.log(`💡 LED toggled: ${status}`);
  
  return ledState;
}

function getLedState() {
  return ledState;
}

function setLedState(state) {
  ledState = state === 1 ? 1 : 0;
  LED.writeSync(ledState);
  
  const status = ledState === 1 ? 'ON' : 'OFF';
  console.log(`💡 LED set to: ${status}`);
  
  return ledState;
}

function getButtonState() {
  try {
    return BUTTON.readSync();
  } catch (error) {
    console.error('❌ Error reading button state:', error.message);
    return 0;
  }
}

function watchButton(callback) {
  buttonWatchCallback = callback;
  
  BUTTON.watch((err, value) => {
    if (err) {
      console.error('❌ Button watch error:', err);
      return;
    }
    
    if (buttonWatchCallback) {
      buttonWatchCallback(value);
    }
  });
  
  console.log('👀 Button monitoring started\n');
}

function cleanup() {
  console.log('\n🧹 Cleaning up GPIO resources...');
  
  try {
    if (LED) {
      LED.writeSync(0);
      LED.unexport();
      console.log('  ✓ LED cleaned up');
    }
    
    if (BUTTON) {
      BUTTON.unexport();
      console.log('  ✓ Button cleaned up');
    }
    
    console.log('✓ GPIO cleanup complete\n');
  } catch (error) {
    console.error('❌ Error during GPIO cleanup:', error.message);
  }
}

module.exports = {
  initialize,
  toggleLed,
  getLedState,
  setLedState,
  getButtonState,
  watchButton,
  cleanup,
  isDemoMode
};
