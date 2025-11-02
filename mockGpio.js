class MockGpio {
  constructor(pin, direction, edge) {
    this.pin = pin;
    this.direction = direction;
    this.edge = edge;
    this.value = 0;
    this.watchCallback = null;
    
    console.log(`[DEMO MODE] Mock GPIO ${pin} initialized as ${direction.toUpperCase()}`);
    
    if (direction === 'in' && edge) {
      this.startButtonSimulation();
    }
  }
  
  writeSync(value) {
    this.value = value;
    console.log(`[DEMO MODE] GPIO ${this.pin} set to ${value === 1 ? 'HIGH (ON)' : 'LOW (OFF)'}`);
  }
  
  readSync() {
    return this.value;
  }
  
  watch(callback) {
    this.watchCallback = callback;
    console.log(`[DEMO MODE] Watching GPIO ${this.pin} for changes`);
  }
  
  startButtonSimulation() {
    setInterval(() => {
      this.value = 1;
      if (this.watchCallback) {
        this.watchCallback(null, 1);
      }
      
      setTimeout(() => {
        this.value = 0;
        if (this.watchCallback) {
          this.watchCallback(null, 0);
        }
      }, 500);
    }, 5000);
  }
  
  unexport() {
    console.log(`[DEMO MODE] GPIO ${this.pin} unexported (cleanup)`);
  }
}

module.exports = { Gpio: MockGpio };
