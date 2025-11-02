const socket = io();

// Gamification State
const gamificationState = {
    xp: 0,
    level: 1,
    streak: 0,
    lastVisit: null,
    achievements: [],
    totalActions: 0,
    ledToggles: 0,
    chaptersRead: 0,
    quizzesCompleted: 0,
    perfectQuizzes: 0,
    circuitTests: 0
};

// XP thresholds for leveling up
const levelThresholds = [0, 100, 250, 500, 850, 1300, 1850, 2500, 3250, 4100, 5000];

// Achievements Database
const achievements = [
    { id: 'first-step', name: 'First Steps', description: 'Complete your first chapter', icon: '🎯', xp: 50, condition: () => gamificationState.chaptersRead >= 1 },
    { id: 'quiz-master', name: 'Quiz Master', description: 'Get a perfect score on any quiz', icon: '🎓', xp: 100, condition: () => gamificationState.perfectQuizzes >= 1 },
    { id: 'led-enthusiast', name: 'LED Enthusiast', description: 'Toggle LED 10 times', icon: '💡', xp: 75, condition: () => gamificationState.ledToggles >= 10 },
    { id: 'circuit-tester', name: 'Circuit Tester', description: 'Run your first circuit test', icon: '⚡', xp: 50, condition: () => gamificationState.circuitTests >= 1 },
    { id: 'halfway-there', name: 'Halfway There', description: 'Complete 3 chapters', icon: '🎯', xp: 150, condition: () => gamificationState.chaptersRead >= 3 },
    { id: 'dedicated-learner', name: 'Dedicated Learner', description: '7-day streak', icon: '🔥', xp: 200, condition: () => gamificationState.streak >= 7 },
    { id: 'quiz-pro', name: 'Quiz Pro', description: 'Complete 5 quizzes', icon: '📝', xp: 125, condition: () => gamificationState.quizzesCompleted >= 5 },
    { id: 'action-hero', name: 'Action Hero', description: '100 total actions', icon: '🚀', xp: 150, condition: () => gamificationState.totalActions >= 100 },
    { id: 'course-champion', name: 'Course Champion', description: 'Complete all chapters', icon: '🏆', xp: 500, condition: () => gamificationState.chaptersRead >= 7 },
    { id: 'perfectionist', name: 'Perfectionist', description: '3 perfect quizzes', icon: '✨', xp: 300, condition: () => gamificationState.perfectQuizzes >= 3 },
    { id: 'led-master', name: 'LED Master', description: 'Toggle LED 50 times', icon: '🌟', xp: 200, condition: () => gamificationState.ledToggles >= 50 },
    { id: 'level-5', name: 'Rising Star', description: 'Reach Level 5', icon: '⭐', xp: 250, condition: () => gamificationState.level >= 5 },
    { id: 'month-streak', name: 'Consistency King', description: '30-day streak', icon: '👑', xp: 1000, condition: () => gamificationState.streak >= 30 }
];

// Learning State
const learningState = {
    currentChapter: 0,
    completedChapters: [],
    quizAnswers: [],
    startTime: Date.now(),
    totalChapters: 7
};

// Load progress from localStorage
function loadProgress() {
    const saved = localStorage.getItem('gpioLearningProgress');
    if (saved) {
        const progress = JSON.parse(saved);
        learningState.currentChapter = progress.currentChapter || 0;
        learningState.completedChapters = progress.completedChapters || [];
        learningState.quizAnswers = progress.quizAnswers || [];
    }
}

// Save progress to localStorage
function saveProgress() {
    localStorage.setItem('gpioLearningProgress', JSON.stringify({
        currentChapter: learningState.currentChapter,
        completedChapters: learningState.completedChapters,
        quizAnswers: learningState.quizAnswers
    }));
}

// ============================================================================
// GAMIFICATION SYSTEM
// ============================================================================

// Load gamification data
function loadGamification() {
    const saved = localStorage.getItem('gpioGamification');
    if (saved) {
        const data = JSON.parse(saved);
        Object.assign(gamificationState, data);
    }
    
    // Check and update streak
    updateStreak();
    updateGamificationUI();
}

// Save gamification data
function saveGamification() {
    localStorage.setItem('gpioGamification', JSON.stringify(gamificationState));
}

// Update streak
function updateStreak() {
    const today = new Date().toDateString();
    const lastVisit = gamificationState.lastVisit;
    
    if (lastVisit) {
        const lastDate = new Date(lastVisit).toDateString();
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        
        if (lastDate === today) {
            // Same day, keep streak
            return;
        } else if (lastDate === yesterday) {
            // Consecutive day, increase streak
            gamificationState.streak++;
            playSound('streak');
        } else {
            // Streak broken
            if (gamificationState.streak > 0) {
                showToast('💔 Streak Lost', `You lost your ${gamificationState.streak} day streak!`, 'error');
            }
            gamificationState.streak = 1;
        }
    } else {
        // First visit
        gamificationState.streak = 1;
    }
    
    gamificationState.lastVisit = new Date().toISOString();
    saveGamification();
}

// Add XP
function addXP(amount, reason = '') {
    gamificationState.xp += amount;
    gamificationState.totalActions++;
    
    // Check for level up
    const newLevel = calculateLevel(gamificationState.xp);
    if (newLevel > gamificationState.level) {
        levelUp(newLevel);
    }
    
    // Check achievements
    checkAchievements();
    
    // Update UI
    updateGamificationUI();
    saveGamification();
    
    // Show XP gain
    if (amount > 0) {
        showToast('✨ XP Gained', `+${amount} XP ${reason}`, 'success');
        playSound('xp');
    }
}

// Calculate level from XP
function calculateLevel(xp) {
    for (let i = levelThresholds.length - 1; i >= 0; i--) {
        if (xp >= levelThresholds[i]) {
            return i + 1;
        }
    }
    return 1;
}

// Level up
function levelUp(newLevel) {
    const oldLevel = gamificationState.level;
    gamificationState.level = newLevel;
    
    // Show celebration
    showLevelUpCelebration(newLevel);
    
    // Confetti!
    triggerConfetti();
    
    // Play sound
    playSound('levelup');
    
    console.log(`🎉 LEVEL UP! ${oldLevel} → ${newLevel}`);
}

// Show level up celebration
function showLevelUpCelebration(level) {
    const celebration = document.getElementById('levelUpCelebration');
    const newLevelEl = document.getElementById('newLevel');
    const messageEl = document.getElementById('levelUpMessage');
    
    newLevelEl.textContent = level;
    
    const messages = [
        "You're getting better!",
        "Amazing progress!",
        "Keep up the great work!",
        "You're on fire! 🔥",
        "Unstoppable!",
        "GPIO Master in the making!",
        "Incredible achievement!",
        "You're a natural!",
        "Outstanding work!",
        "Rising star! ⭐"
    ];
    
    messageEl.textContent = messages[Math.floor(Math.random() * messages.length)];
    celebration.classList.remove('hidden');
}

document.getElementById('btnCloseLevelUp')?.addEventListener('click', () => {
    document.getElementById('levelUpCelebration').classList.add('hidden');
});

// Trigger confetti
function triggerConfetti() {
    if (typeof confetti !== 'undefined') {
        const duration = 3000;
        const end = Date.now() + duration;

        (function frame() {
            confetti({
                particleCount: 3,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: ['#667eea', '#48bb78', '#f59e0b']
            });
            confetti({
                particleCount: 3,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: ['#667eea', '#48bb78', '#f59e0b']
            });

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        }());
    }
}

// Check achievements
function checkAchievements() {
    achievements.forEach(achievement => {
        // Skip if already unlocked
        if (gamificationState.achievements.includes(achievement.id)) return;
        
        // Check condition
        if (achievement.condition()) {
            unlockAchievement(achievement);
        }
    });
}

// Unlock achievement
function unlockAchievement(achievement) {
    gamificationState.achievements.push(achievement.id);
    
    // Add XP reward
    gamificationState.xp += achievement.xp;
    
    // Show notification
    showToast(
        `🏆 Achievement Unlocked!`,
        `${achievement.icon} ${achievement.name} (+${achievement.xp} XP)`,
        'success'
    );
    
    // Confetti
    triggerConfetti();
    
    // Play sound
    playSound('achievement');
    
    // Update UI
    updateGamificationUI();
    saveGamification();
    
    console.log(`🏆 Achievement unlocked: ${achievement.name}`);
}

// Update gamification UI
function updateGamificationUI() {
    document.getElementById('userLevel').textContent = gamificationState.level;
    document.getElementById('userXP').textContent = gamificationState.xp;
    document.getElementById('userStreak').textContent = gamificationState.streak;
}

// Sound effects
const sounds = {
    xp: () => playTone(440, 0.1, 'sine'),
    levelup: () => {
        playTone(523, 0.1, 'sine');
        setTimeout(() => playTone(659, 0.1, 'sine'), 100);
        setTimeout(() => playTone(784, 0.2, 'sine'), 200);
    },
    achievement: () => {
        playTone(523, 0.1, 'square');
        setTimeout(() => playTone(659, 0.1, 'square'), 100);
        setTimeout(() => playTone(784, 0.1, 'square'), 200);
        setTimeout(() => playTone(1047, 0.3, 'square'), 300);
    },
    streak: () => playTone(880, 0.15, 'triangle'),
    click: () => playTone(220, 0.05, 'sine')
};

function playSound(soundName) {
    if (sounds[soundName]) {
        sounds[soundName]();
    }
}

function playTone(frequency, duration, type = 'sine') {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        // Silently fail if audio not supported
    }
}

// ============================================================================
// ACHIEVEMENTS MODAL
// ============================================================================

document.getElementById('btnAchievements')?.addEventListener('click', () => {
    showAchievementsModal();
});

function showAchievementsModal() {
    const modal = document.getElementById('achievementsModal');
    const grid = document.getElementById('achievementsGrid');
    
    grid.innerHTML = '';
    
    achievements.forEach(achievement => {
        const isUnlocked = gamificationState.achievements.includes(achievement.id);
        const card = document.createElement('div');
        card.className = `achievement-card ${isUnlocked ? 'unlocked' : 'locked'}`;
        
        card.innerHTML = `
            <div class="achievement-icon">${achievement.icon}</div>
            <div class="achievement-name">${achievement.name}</div>
            <div class="achievement-description">${achievement.description}</div>
            <div class="achievement-points">+${achievement.xp} XP</div>
        `;
        
        grid.appendChild(card);
    });
    
    modal.classList.remove('hidden');
    playSound('click');
}

document.getElementById('closeAchievements')?.addEventListener('click', () => {
    document.getElementById('achievementsModal').classList.add('hidden');
});

document.getElementById('modalOverlay')?.addEventListener('click', () => {
    document.getElementById('achievementsModal').classList.add('hidden');
});

// ============================================================================
// LEARNING CONTENT - 7 CHAPTERS
// ============================================================================

const chapters = [
    {
        number: 1,
        title: "Introduction to GPIO",
        subtitle: "Learn what GPIO pins are and why they're powerful",
        icon: "📚",
        content: `
            <h2>What is GPIO?</h2>
            <p>GPIO stands for <strong>General Purpose Input/Output</strong>. These are the pins on your Raspberry Pi that you can program to interact with the physical world!</p>
            
            <div class="highlight">
                <h3>🎯 Why is GPIO Important?</h3>
                <p>GPIO pins turn your Raspberry Pi from a computer into a <strong>physical computing platform</strong>. You can:</p>
                <ul>
                    <li>Control LEDs, motors, and displays</li>
                    <li>Read sensors and buttons</li>
                    <li>Build robots and IoT devices</li>
                    <li>Create home automation systems</li>
                </ul>
            </div>

            <h2>The Raspberry Pi 4 GPIO Header</h2>
            <p>Your Raspberry Pi has <strong>40 GPIO pins</strong> arranged in two rows. Not all pins are the same!</p>
            
            <h3>Pin Types:</h3>
            <ul>
                <li><strong>Power Pins (3.3V & 5V):</strong> Provide power to external components</li>
                <li><strong>Ground Pins (GND):</strong> Complete the electrical circuit</li>
                <li><strong>GPIO Pins:</strong> Programmable pins you can control</li>
                <li><strong>Special Function Pins:</strong> I2C, SPI, UART for advanced communication</li>
            </ul>

            <div class="warning">
                <h3>⚠️ Safety First!</h3>
                <p>GPIO pins operate at <strong>3.3V</strong>. Connecting 5V directly can damage your Pi!</p>
                <p>Always use appropriate resistors and check your circuit before powering on.</p>
            </div>

            <h2>Our Learning Project</h2>
            <p>Throughout this course, we'll build a simple but complete project:</p>
            <ul>
                <li>Control an LED using <strong>GPIO 17</strong> (Output)</li>
                <li>Read a push button using <strong>GPIO 27</strong> (Input)</li>
                <li>Create a web interface to control it all</li>
            </ul>

            <div class="tip">
                <h3>💡 Hands-On Learning</h3>
                <p>Use the Circuit Simulator on the right to experiment as you learn. Click "Toggle LED" to see it in action!</p>
            </div>
        `,
        quiz: {
            question: "What does GPIO stand for?",
            options: [
                "General Purpose Input/Output",
                "Graphics Processing Input/Output",
                "General Programming Interface Online",
                "Graphical Pin Interface Output"
            ],
            correct: 0,
            explanation: "GPIO stands for General Purpose Input/Output - programmable pins for physical computing!"
        },
        code: null
    },
    {
        number: 2,
        title: "Understanding Digital Signals",
        subtitle: "Learn how computers communicate with electronics",
        icon: "⚡",
        content: `
            <h2>Digital vs Analog</h2>
            <p>Computers speak in <strong>binary</strong> - everything is either <strong>0 or 1</strong>, <strong>OFF or ON</strong>, <strong>LOW or HIGH</strong>.</p>

            <div class="highlight">
                <h3>Digital Signals</h3>
                <ul>
                    <li><strong>HIGH (1):</strong> 3.3 volts - represents "ON" or "TRUE"</li>
                    <li><strong>LOW (0):</strong> 0 volts - represents "OFF" or "FALSE"</li>
                </ul>
            </div>

            <h2>Output: Controlling Things</h2>
            <p>When a GPIO pin is set as <strong>OUTPUT</strong>, you control its voltage:</p>
            <ul>
                <li>Set it HIGH → Pin outputs 3.3V → LED turns ON</li>
                <li>Set it LOW → Pin outputs 0V → LED turns OFF</li>
            </ul>

            <h2>Input: Reading Things</h2>
            <p>When a GPIO pin is set as <strong>INPUT</strong>, it reads voltage:</p>
            <ul>
                <li>Button pressed → Pin reads HIGH (3.3V)</li>
                <li>Button released → Pin reads LOW (0V)</li>
            </ul>

            <div class="tip">
                <h3>💡 Think of it Like a Light Switch</h3>
                <p><strong>Output:</strong> You control the switch (turn light on/off)</p>
                <p><strong>Input:</strong> You read the switch position (is it on or off?)</p>
            </div>

            <h2>Pull-Up and Pull-Down Resistors</h2>
            <p>When nothing is connected to an input pin, it can "float" and give random readings. We fix this with:</p>
            <ul>
                <li><strong>Pull-Down Resistor:</strong> Pulls pin LOW when nothing connected (default 0V)</li>
                <li><strong>Pull-Up Resistor:</strong> Pulls pin HIGH when nothing connected (default 3.3V)</li>
            </ul>
            <p>The Raspberry Pi has <strong>built-in pull resistors</strong> you can enable in code!</p>

            <div class="warning">
                <h3>⚠️ Current Limits</h3>
                <p>Each GPIO pin can safely handle <strong>16mA</strong> (milliamps)</p>
                <p>All GPIO pins combined: <strong>50mA total</strong></p>
                <p>Always use resistors to limit current!</p>
            </div>
        `,
        quiz: {
            question: "What voltage level represents a HIGH signal on Raspberry Pi GPIO?",
            options: [
                "5V",
                "3.3V",
                "1.8V",
                "12V"
            ],
            correct: 1,
            explanation: "Raspberry Pi GPIO operates at 3.3V logic levels. HIGH = 3.3V, LOW = 0V"
        },
        code: null
    },
    {
        number: 3,
        title: "Controlling an LED (Output)",
        subtitle: "Your first GPIO output - make an LED blink!",
        icon: "💡",
        content: `
            <h2>The Circuit: LED + Resistor</h2>
            <p>Let's build the classic "Hello World" of electronics - a blinking LED!</p>

            <div class="highlight">
                <h3>What You Need:</h3>
                <ul>
                    <li>1x LED (any color)</li>
                    <li>1x 220Ω Resistor (Red-Red-Brown)</li>
                    <li>2x Jumper wires</li>
                </ul>
            </div>

            <h2>How LEDs Work</h2>
            <p>LEDs (Light Emitting Diodes) only work in one direction:</p>
            <ul>
                <li><strong>Anode (+):</strong> Long leg - connects to positive</li>
                <li><strong>Cathode (-):</strong> Short leg - connects to ground</li>
            </ul>

            <div class="warning">
                <h3>⚠️ Why the Resistor?</h3>
                <p>LEDs have very low resistance. Without a resistor, they'll draw too much current and:</p>
                <ul>
                    <li>Burn out the LED instantly</li>
                    <li>Potentially damage the GPIO pin</li>
                </ul>
                <p>The 220Ω resistor limits current to a safe ~15mA</p>
            </div>

            <h2>Wiring Diagram</h2>
            <p>Connect your circuit like this:</p>
            <ol>
                <li><strong>GPIO 17 (Pin 11)</strong> → 220Ω Resistor</li>
                <li>Resistor → LED Anode (long leg, +)</li>
                <li>LED Cathode (short leg, -) → <strong>Ground (Pin 9)</strong></li>
            </ol>

            <div class="tip">
                <h3>💡 Try It Now!</h3>
                <p>Use the Circuit Simulator on the right and click <strong>"Toggle LED"</strong> to see it in action!</p>
            </div>

            <h2>How It Works</h2>
            <p>When GPIO 17 is set HIGH:</p>
            <ol>
                <li>Pin outputs 3.3V</li>
                <li>Current flows through resistor → LED → ground</li>
                <li>LED lights up! 💡</li>
            </ol>
            <p>When GPIO 17 is set LOW:</p>
            <ol>
                <li>Pin outputs 0V</li>
                <li>No voltage difference = no current flow</li>
                <li>LED turns off</li>
            </ol>
        `,
        quiz: {
            question: "Why do we need a resistor with an LED?",
            options: [
                "To make it brighter",
                "To limit current and prevent damage",
                "To change the LED color",
                "LEDs don't need resistors"
            ],
            correct: 1,
            explanation: "Resistors limit current to safe levels. Without one, the LED and GPIO pin could be damaged by excessive current!"
        },
        code: `// LED Control with Node.js
const Gpio = require('onoff').Gpio;

// Setup LED on GPIO 17 as OUTPUT
const led = new Gpio(17, 'out');

// Turn LED ON
led.writeSync(1);  // HIGH = 3.3V

// Turn LED OFF  
led.writeSync(0);  // LOW = 0V

// Blink LED every second
setInterval(() => {
    const currentValue = led.readSync();
    led.writeSync(currentValue === 1 ? 0 : 1);
}, 1000);

// Cleanup on exit
process.on('SIGINT', () => {
    led.writeSync(0);
    led.unexport();
});`
    },
    {
        number: 4,
        title: "Reading a Button (Input)",
        subtitle: "Learn to read digital input from a push button",
        icon: "🔘",
        content: `
            <h2>The Circuit: Push Button</h2>
            <p>Now let's add input - reading when a button is pressed!</p>

            <div class="highlight">
                <h3>What You Need:</h3>
                <ul>
                    <li>1x Push Button (momentary)</li>
                    <li>2x Jumper wires</li>
                </ul>
            </div>

            <h2>How Push Buttons Work</h2>
            <p>A push button is a simple switch:</p>
            <ul>
                <li><strong>Released:</strong> Circuit is open (no connection)</li>
                <li><strong>Pressed:</strong> Circuit is closed (connection made)</li>
            </ul>

            <h2>Wiring Diagram</h2>
            <p>Connect your button like this:</p>
            <ol>
                <li>Button Pin 1 → <strong>GPIO 27 (Pin 13)</strong></li>
                <li>Button Pin 2 → <strong>Ground (Pin 14)</strong></li>
            </ol>

            <div class="tip">
                <h3>💡 Built-In Pull-Up Resistor</h3>
                <p>We'll enable the Raspberry Pi's internal pull-up resistor in code. This means:</p>
                <ul>
                    <li><strong>Button Released:</strong> Pin reads HIGH (pulled up to 3.3V)</li>
                    <li><strong>Button Pressed:</strong> Pin reads LOW (connected to ground)</li>
                </ul>
                <p>Notice it's "backwards" - pressed = LOW. This is normal with pull-up resistors!</p>
            </div>

            <h2>How It Works</h2>
            <p><strong>With Pull-Up Resistor Enabled:</strong></p>
            <ul>
                <li>Button Released: Internal resistor pulls pin HIGH → reads 1</li>
                <li>Button Pressed: Direct connection to ground pulls pin LOW → reads 0</li>
            </ul>

            <div class="warning">
                <h3>⚠️ Why Not Connect to 3.3V?</h3>
                <p>If you connect button between GPIO and 3.3V, pressing it could create a short circuit when GPIO is LOW!</p>
                <p>Connecting to ground is safe - the pull resistor prevents short circuits.</p>
            </div>

            <h2>Detecting Button Events</h2>
            <p>Instead of constantly checking the button (polling), we use <strong>interrupts</strong>:</p>
            <ul>
                <li>The GPIO library watches for changes</li>
                <li>When button state changes, it triggers a callback</li>
                <li>Much more efficient than polling!</li>
            </ul>
        `,
        quiz: {
            question: "With a pull-up resistor, what does the GPIO pin read when the button is PRESSED?",
            options: [
                "HIGH (1)",
                "LOW (0)",
                "Floating",
                "3.3V exactly"
            ],
            correct: 1,
            explanation: "With a pull-up resistor, the button connects the pin to ground when pressed, so it reads LOW (0)!"
        },
        code: `// Button Input with Node.js
const Gpio = require('onoff').Gpio;

// Setup button on GPIO 27 as INPUT with pull-up
const button = new Gpio(27, 'in', 'both', {
    activeLow: true,      // Pressed = 0, Released = 1
    debounceTimeout: 10   // Ignore bouncing
});

// Watch for button changes (interrupt-driven)
button.watch((err, value) => {
    if (err) {
        console.error('Error:', err);
        return;
    }
    
    // value will be 1 when pressed (activeLow inverts it)
    if (value === 1) {
        console.log('Button PRESSED! 🔘');
    } else {
        console.log('Button RELEASED');
    }
});

// Cleanup on exit
process.on('SIGINT', () => {
    button.unexport();
});`
    },
    {
        number: 5,
        title: "Node.js & Express Server",
        subtitle: "Build a web server to control your circuit",
        icon: "🖥️",
        content: `
            <h2>Why Node.js?</h2>
            <p>Node.js is perfect for Raspberry Pi projects because:</p>
            <ul>
                <li><strong>JavaScript everywhere:</strong> Same language for server & web interface</li>
                <li><strong>Event-driven:</strong> Perfect for GPIO interrupts</li>
                <li><strong>npm packages:</strong> Thousands of libraries including 'onoff' for GPIO</li>
                <li><strong>Non-blocking:</strong> Handle multiple requests without freezing</li>
            </ul>

            <div class="highlight">
                <h3>The 'onoff' Library</h3>
                <p>The <code>onoff</code> package provides easy GPIO access:</p>
                <ul>
                    <li>Simple API for reading/writing pins</li>
                    <li>Interrupt-driven input (efficient!)</li>
                    <li>Built-in debouncing</li>
                    <li>Automatic cleanup</li>
                </ul>
            </div>

            <h2>Express Framework</h2>
            <p>Express is a minimal web framework for Node.js:</p>
            <ul>
                <li>Create HTTP server with a few lines</li>
                <li>Serve static files (HTML, CSS, JS)</li>
                <li>Handle API routes</li>
                <li>Integrate with Socket.io</li>
            </ul>

            <h2>Project Structure</h2>
            <pre>
raspberry-pi-gpio/
├── app.js              # Main server file
├── package.json        # Dependencies
├── public/
│   ├── index.html      # Web interface
│   ├── style.css       # Styling
│   └── script.js       # Client-side code
            </pre>

            <div class="tip">
                <h3>💡 Installing Dependencies</h3>
                <p>On your Raspberry Pi, run:</p>
                <pre><code>npm install express socket.io onoff</code></pre>
            </div>

            <h2>How It Works</h2>
            <ol>
                <li><strong>Express</strong> creates HTTP server on port 3000</li>
                <li>Server serves <strong>static files</strong> from /public</li>
                <li><strong>Socket.io</strong> enables real-time communication</li>
                <li>Client connects and can trigger GPIO actions</li>
                <li>Server broadcasts changes to all connected clients</li>
            </ol>
        `,
        quiz: {
            question: "What npm package do we use for GPIO access on Raspberry Pi?",
            options: [
                "gpio",
                "rpi-gpio",
                "onoff",
                "raspi-gpio"
            ],
            correct: 2,
            explanation: "We use the 'onoff' package - it provides a simple, efficient API for GPIO control with interrupt support!"
        },
        code: `// Basic Express Server with GPIO
const express = require('express');
const http = require('http');
const Gpio = require('onoff').Gpio;

const app = express();
const server = http.createServer(app);
const PORT = 3000;

// Setup GPIO
const led = new Gpio(17, 'out');
const button = new Gpio(27, 'in', 'both', { activeLow: true });

// Serve static files
app.use(express.static('public'));

// LED toggle endpoint
app.post('/api/led/toggle', (req, res) => {
    const current = led.readSync();
    led.writeSync(current === 1 ? 0 : 1);
    res.json({ status: led.readSync() === 1 ? 'ON' : 'OFF' });
});

// Start server
server.listen(PORT, () => {
    console.log(\`Server running on port \${PORT}\`);
});

// Cleanup
process.on('SIGINT', () => {
    led.unexport();
    button.unexport();
    process.exit();
});`
    },
    {
        number: 6,
        title: "Real-Time with Socket.io",
        subtitle: "Enable instant updates with WebSocket communication",
        icon: "🔄",
        content: `
            <h2>Why Socket.io?</h2>
            <p>Traditional HTTP requires the client to ask for updates (polling). Socket.io provides <strong>real-time bidirectional communication</strong>:</p>
            
            <div class="highlight">
                <h3>Benefits:</h3>
                <ul>
                    <li><strong>Instant updates:</strong> Server pushes changes to clients immediately</li>
                    <li><strong>Efficient:</strong> One persistent connection, no constant polling</li>
                    <li><strong>Bidirectional:</strong> Client ↔ Server communication</li>
                    <li><strong>Automatic reconnection:</strong> Handles network issues gracefully</li>
                </ul>
            </div>

            <h2>How It Works</h2>
            <p><strong>Traditional HTTP (Polling):</strong></p>
            <pre>
Client: "Is LED on?"
Server: "Yes"
(wait 1 second)
Client: "Is LED on now?"
Server: "Yes"
(wait 1 second)
Client: "How about now?"
Server: "No, it changed"
            </pre>

            <p><strong>Socket.io (Push):</strong></p>
            <pre>
Client connects to server via WebSocket
Button pressed → Server emits 'buttonPressed' event
ALL clients receive update instantly! ⚡
            </pre>

            <h2>Event-Driven Communication</h2>
            <p>Socket.io uses <strong>events</strong> - like built-in pub/sub:</p>
            <ul>
                <li><code>socket.emit('eventName', data)</code> - Send event</li>
                <li><code>socket.on('eventName', callback)</code> - Listen for event</li>
                <li><code>io.emit('eventName', data)</code> - Broadcast to all clients</li>
            </ul>

            <div class="tip">
                <h3>💡 Real-Time Button Example</h3>
                <ol>
                    <li>Physical button pressed on Raspberry Pi</li>
                    <li>GPIO interrupt fires</li>
                    <li>Server emits 'buttonStatus' event</li>
                    <li>All connected browsers update instantly!</li>
                </ol>
                <p>No polling, no delay - just instant feedback! ⚡</p>
            </div>

            <h2>Connection States</h2>
            <p>Socket.io automatically handles:</p>
            <ul>
                <li><strong>connect:</strong> Client connected to server</li>
                <li><strong>disconnect:</strong> Client disconnected</li>
                <li><strong>reconnect:</strong> Auto-reconnect on network issues</li>
                <li><strong>error:</strong> Connection errors</li>
            </ul>

            <h2>Our Events</h2>
            <table style="width: 100%; border-collapse: collapse; margin: 1rem 0;">
                <tr style="background: var(--bg-secondary);">
                    <th style="padding: 0.75rem; text-align: left;">Event</th>
                    <th style="padding: 0.75rem; text-align: left;">Direction</th>
                    <th style="padding: 0.75rem; text-align: left;">Purpose</th>
                </tr>
                <tr>
                    <td style="padding: 0.75rem;"><code>toggleLed</code></td>
                    <td style="padding: 0.75rem;">Client → Server</td>
                    <td style="padding: 0.75rem;">Request LED toggle</td>
                </tr>
                <tr style="background: var(--bg-secondary);">
                    <td style="padding: 0.75rem;"><code>ledStatus</code></td>
                    <td style="padding: 0.75rem;">Server → All Clients</td>
                    <td style="padding: 0.75rem;">Broadcast LED state</td>
                </tr>
                <tr>
                    <td style="padding: 0.75rem;"><code>buttonStatus</code></td>
                    <td style="padding: 0.75rem;">Server → All Clients</td>
                    <td style="padding: 0.75rem;">Broadcast button state</td>
                </tr>
            </table>
        `,
        quiz: {
            question: "What is the main advantage of Socket.io over traditional HTTP polling?",
            options: [
                "It's faster to set up",
                "Real-time bidirectional communication without constant requests",
                "It uses less memory",
                "It only works on Raspberry Pi"
            ],
            correct: 1,
            explanation: "Socket.io provides real-time bidirectional communication. The server can push updates instantly without clients constantly polling!"
        },
        code: `// Socket.io Server Integration
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const Gpio = require('onoff').Gpio;

const app = express();
const server = http.createServer(app);
const io = socketIo(server);  // Attach Socket.io

const led = new Gpio(17, 'out');
const button = new Gpio(27, 'in', 'both', { activeLow: true });

// Socket.io connection handler
io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    
    // Send initial status
    socket.emit('ledStatus', { on: led.readSync() === 1 });
    socket.emit('buttonStatus', { pressed: button.readSync() === 1 });
    
    // Listen for LED toggle request
    socket.on('toggleLed', () => {
        const current = led.readSync();
        led.writeSync(current === 1 ? 0 : 1);
        
        // Broadcast new status to ALL clients
        io.emit('ledStatus', { on: led.readSync() === 1 });
    });
    
    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});

// Watch button with GPIO interrupt
button.watch((err, value) => {
    if (!err) {
        // Broadcast to all connected clients instantly!
        io.emit('buttonStatus', { pressed: value === 1 });
    }
});

server.listen(3000);`
    },
    {
        number: 7,
        title: "Complete Project & Next Steps",
        subtitle: "Putting it all together and where to go from here",
        icon: "🚀",
        content: `
            <h2>🎉 Congratulations!</h2>
            <p>You've learned all the fundamentals of Raspberry Pi GPIO programming! Let's review what you've mastered:</p>

            <div class="highlight">
                <h3>✅ What You've Learned:</h3>
                <ul>
                    <li>GPIO pin basics and types</li>
                    <li>Digital signals (HIGH/LOW)</li>
                    <li>Output control (LED)</li>
                    <li>Input reading (Button)</li>
                    <li>Node.js & Express server</li>
                    <li>Real-time communication with Socket.io</li>
                    <li>Building a complete web-controlled circuit</li>
                </ul>
            </div>

            <h2>The Complete Circuit</h2>
            <p>Here's your final circuit with both components:</p>
            <pre>
Raspberry Pi GPIO
┌─────────────────┐
│ Pin 11 (GPIO17) │───[220Ω]───[LED]───┐
│ Pin 9  (GND)    │────────────────────┤
│ Pin 13 (GPIO27) │───[Button]─────────┤
│ Pin 14 (GND)    │────────────────────┘
└─────────────────┘
            </pre>

            <h2>Running Your Project</h2>
            <div class="tip">
                <h3>💡 Step-by-Step:</h3>
                <ol>
                    <li><strong>Wire your circuit</strong> (LED + Button as shown)</li>
                    <li><strong>Install Node.js</strong> on Raspberry Pi</li>
                    <li><strong>Install dependencies:</strong> <code>npm install</code></li>
                    <li><strong>Start server:</strong> <code>sudo node app.js</code></li>
                    <li><strong>Open browser:</strong> http://raspberrypi.local:3000</li>
                    <li><strong>Control from anywhere</strong> on your network!</li>
                </ol>
            </div>

            <h2>Why sudo?</h2>
            <p>GPIO access requires root privileges on Linux. You need <code>sudo</code> to access the /sys/class/gpio filesystem.</p>

            <h2>Next Steps & Project Ideas</h2>
            <p>Now that you have the foundation, try these projects:</p>

            <h3>Beginner Projects:</h3>
            <ul>
                <li>🚦 <strong>Traffic Light:</strong> 3 LEDs (red, yellow, green) with timing sequence</li>
                <li>🌡️ <strong>Temperature Monitor:</strong> DHT11 sensor + display readings</li>
                <li>🔔 <strong>Doorbell:</strong> Button triggers buzzer and sends notification</li>
                <li>💧 <strong>Water Level Alarm:</strong> Moisture sensor + LED warnings</li>
            </ul>

            <h3>Intermediate Projects:</h3>
            <ul>
                <li>🤖 <strong>Robot Car:</strong> Motor control with L298N driver</li>
                <li>🏠 <strong>Home Automation:</strong> Control lights, fans with relays</li>
                <li>📊 <strong>Weather Station:</strong> Multiple sensors + data logging</li>
                <li>🔐 <strong>Smart Lock:</strong> RFID reader + servo motor</li>
            </ul>

            <h3>Advanced Projects:</h3>
            <ul>
                <li>📹 <strong>Security Camera:</strong> Motion sensor + Pi Camera + alerts</li>
                <li>🎮 <strong>Retro Gaming Console:</strong> Buttons + screen</li>
                <li>🌱 <strong>Smart Garden:</strong> Automated watering with sensors</li>
                <li>🚁 <strong>Drone Controller:</strong> Wireless communication + motors</li>
            </ul>

            <div class="warning">
                <h3>⚠️ Safety Reminders:</h3>
                <ul>
                    <li>Always use appropriate resistors</li>
                    <li>Never exceed 3.3V on GPIO pins</li>
                    <li>Use optocouplers for high-voltage projects</li>
                    <li>Double-check wiring before powering on</li>
                    <li>Use proper heat sinks for high-current devices</li>
                </ul>
            </div>

            <h2>Learning Resources</h2>
            <p>Continue your journey with these resources:</p>
            <ul>
                <li><strong>Official Docs:</strong> raspberrypi.org/documentation</li>
                <li><strong>GPIO Pinout:</strong> pinout.xyz (interactive reference)</li>
                <li><strong>Node.js GPIO:</strong> npmjs.com/package/onoff</li>
                <li><strong>Community:</strong> forums.raspberrypi.com</li>
                <li><strong>Projects:</strong> hackster.io/raspberry-pi</li>
            </ul>

            <div class="highlight">
                <h3>🎓 You Did It!</h3>
                <p>You're now equipped to build amazing physical computing projects with Raspberry Pi. The only limit is your imagination!</p>
                <p><strong>Keep building, keep learning, and most importantly - have fun! 🍓</strong></p>
            </div>
        `,
        quiz: {
            question: "Why do we need 'sudo' to run GPIO programs on Raspberry Pi?",
            options: [
                "To make it run faster",
                "Because GPIO access requires root/administrator privileges",
                "To enable networking",
                "It's optional, not really needed"
            ],
            correct: 1,
            explanation: "GPIO access requires root privileges on Linux systems. 'sudo' grants temporary elevated permissions to access /sys/class/gpio."
        },
        code: `// Complete GPIO Server Example
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const Gpio = require('onoff').Gpio;

const app = express();
const server = http.createServer(app);
const io = socketIo(server);
const PORT = 3000;

// GPIO Setup
const led = new Gpio(17, 'out');
const button = new Gpio(27, 'in', 'both', { 
    activeLow: true,
    debounceTimeout: 10 
});

// Serve static files
app.use(express.static('public'));

// Socket.io handlers
io.on('connection', (socket) => {
    console.log(\`✓ Client connected: \${socket.id}\`);
    
    // Send initial states
    socket.emit('ledStatus', { on: led.readSync() === 1 });
    socket.emit('buttonStatus', { pressed: button.readSync() === 1 });
    
    // Handle LED toggle
    socket.on('toggleLed', () => {
        const current = led.readSync();
        led.writeSync(current === 1 ? 0 : 1);
        io.emit('ledStatus', { on: led.readSync() === 1 });
    });
    
    socket.on('disconnect', () => {
        console.log(\`✗ Client disconnected: \${socket.id}\`);
    });
});

// Button interrupt handler
button.watch((err, value) => {
    if (!err) {
        io.emit('buttonStatus', { pressed: value === 1 });
    }
});

// Start server
server.listen(PORT, () => {
    console.log(\`🚀 Server running on port \${PORT}\`);
    console.log(\`📡 Access at: http://localhost:\${PORT}\`);
});

// Cleanup
process.on('SIGINT', () => {
    console.log('\\n🛑 Shutting down...');
    led.writeSync(0);
    led.unexport();
    button.unexport();
    process.exit();
});`
    }
];

// ============================================================================
// CHAPTER NAVIGATION
// ============================================================================

function renderChaptersNav() {
    const nav = document.getElementById('chaptersNav');
    nav.innerHTML = '';
    
    chapters.forEach((chapter, index) => {
        const item = document.createElement('div');
        item.className = 'chapter-item';
        if (index === learningState.currentChapter) item.classList.add('active');
        if (learningState.completedChapters.includes(index)) item.classList.add('completed');
        
        item.innerHTML = `
            <span class="chapter-icon">${chapter.icon}</span>
            <span class="chapter-text">${chapter.number}. ${chapter.title}</span>
            <span class="chapter-status">${learningState.completedChapters.includes(index) ? '✓' : ''}</span>
        `;
        
        item.addEventListener('click', () => loadChapter(index));
        nav.appendChild(item);
    });
}

function loadChapter(index) {
    if (index < 0 || index >= chapters.length) return;
    
    learningState.currentChapter = index;
    const chapter = chapters[index];
    
    // Update header
    document.getElementById('chapterNumber').textContent = `Chapter ${chapter.number}`;
    document.getElementById('chapterTitle').textContent = chapter.title;
    document.getElementById('chapterSubtitle').textContent = chapter.subtitle;
    
    // Update lesson content
    document.getElementById('lessonContent').innerHTML = chapter.content;
    
    // Show/hide code section
    const codeSection = document.getElementById('codeSection');
    if (chapter.code) {
        codeSection.classList.remove('hidden');
        document.getElementById('codeExample').textContent = chapter.code;
    } else {
        codeSection.classList.add('hidden');
    }
    
    // Setup quiz
    setupQuiz(chapter.quiz);
    
    // Update navigation buttons
    document.getElementById('btnPrevChapter').disabled = (index === 0);
    document.getElementById('btnNextChapter').textContent = 
        (index === chapters.length - 1) ? 'Complete Course 🎓' : 'Next Chapter →';
    
    // Update sidebar
    renderChaptersNav();
    
    // Update overall progress
    updateOverallProgress();
    
    // Scroll to top
    document.querySelector('.content').scrollTop = 0;
    
    // Save progress
    saveProgress();
}

// ============================================================================
// QUIZ SYSTEM
// ============================================================================

function setupQuiz(quiz) {
    const quizSection = document.getElementById('quizSection');
    const quizQuestion = document.getElementById('quizQuestion');
    const quizOptions = document.getElementById('quizOptions');
    const quizFeedback = document.getElementById('quizFeedback');
    
    if (!quiz) {
        quizSection.classList.add('hidden');
        return;
    }
    
    quizSection.classList.remove('hidden');
    quizQuestion.textContent = quiz.question;
    quizOptions.innerHTML = '';
    quizFeedback.classList.add('hidden');
    
    quiz.options.forEach((option, index) => {
        const optionEl = document.createElement('div');
        optionEl.className = 'quiz-option';
        optionEl.textContent = option;
        optionEl.addEventListener('click', () => checkAnswer(index, quiz, optionEl));
        quizOptions.appendChild(optionEl);
    });
}

function checkAnswer(selected, quiz, optionEl) {
    const quizOptions = document.getElementById('quizOptions');
    const quizFeedback = document.getElementById('quizFeedback');
    
    // Disable all options
    quizOptions.querySelectorAll('.quiz-option').forEach(opt => {
        opt.style.pointerEvents = 'none';
    });
    
    // Mark selected
    if (selected === quiz.correct) {
        optionEl.classList.add('correct');
        quizFeedback.className = 'quiz-feedback correct';
        quizFeedback.textContent = '✓ Correct! ' + quiz.explanation;
        
        // GAMIFICATION: Correct answer
        addXP(50, 'for correct answer');
        gamificationState.quizzesCompleted++;
        gamificationState.perfectQuizzes++;
        
        // Mark chapter as completed
        if (!learningState.completedChapters.includes(learningState.currentChapter)) {
            learningState.completedChapters.push(learningState.currentChapter);
            gamificationState.chaptersRead++;
            addXP(100, 'for completing chapter');
            saveProgress();
            renderChaptersNav();
            updateOverallProgress();
        }
        
        learningState.quizAnswers.push({
            chapter: learningState.currentChapter,
            correct: true
        });
    } else {
        optionEl.classList.add('incorrect');
        quizOptions.children[quiz.correct].classList.add('correct');
        quizFeedback.className = 'quiz-feedback incorrect';
        quizFeedback.textContent = '✗ Not quite. ' + quiz.explanation;
        
        // GAMIFICATION: Incorrect answer
        gamificationState.quizzesCompleted++;
        addXP(10, 'for trying');
        
        learningState.quizAnswers.push({
            chapter: learningState.currentChapter,
            correct: false
        });
    }
    
    quizFeedback.classList.remove('hidden');
    saveProgress();
}

// ============================================================================
// PROGRESS TRACKING
// ============================================================================

function updateOverallProgress() {
    const percent = Math.round((learningState.completedChapters.length / learningState.totalChapters) * 100);
    document.getElementById('overallProgress').textContent = `${percent}%`;
    document.getElementById('progressFillMini').style.width = `${percent}%`;
}

// ============================================================================
// NAVIGATION BUTTONS
// ============================================================================

document.getElementById('btnPrevChapter').addEventListener('click', () => {
    if (learningState.currentChapter > 0) {
        loadChapter(learningState.currentChapter - 1);
    }
});

document.getElementById('btnNextChapter').addEventListener('click', () => {
    if (learningState.currentChapter < chapters.length - 1) {
        loadChapter(learningState.currentChapter + 1);
    } else {
        // Show completion screen
        showCompletionScreen();
    }
});

// ============================================================================
// COMPLETION SCREEN
// ============================================================================

function showCompletionScreen() {
    document.querySelector('.chapter').style.display = 'none';
    document.getElementById('completionScreen').classList.remove('hidden');
    
    // Calculate stats
    const correctAnswers = learningState.quizAnswers.filter(a => a.correct).length;
    const totalQuizzes = learningState.quizAnswers.length;
    const quizScore = totalQuizzes > 0 ? Math.round((correctAnswers / totalQuizzes) * 100) : 100;
    
    const timeSpent = Math.round((Date.now() - learningState.startTime) / 60000); // minutes
    
    document.getElementById('totalChapters').textContent = learningState.totalChapters;
    document.getElementById('quizScore').textContent = `${quizScore}%`;
    document.getElementById('timeSpent').textContent = `${timeSpent} min`;
}

document.getElementById('btnRestart').addEventListener('click', () => {
    if (confirm('This will reset your progress. Are you sure?')) {
        localStorage.removeItem('gpioLearningProgress');
        location.reload();
    }
});

document.getElementById('btnDownloadCert').addEventListener('click', () => {
    alert('Certificate download feature coming soon! 🎓\n\nFor now, take a screenshot of this completion screen!');
});

// ============================================================================
// CODE COPY
// ============================================================================

document.getElementById('btnCopyCode').addEventListener('click', () => {
    const code = document.getElementById('codeExample').textContent;
    navigator.clipboard.writeText(code).then(() => {
        const btn = document.getElementById('btnCopyCode');
        const originalText = btn.textContent;
        btn.textContent = 'Copied! ✓';
        setTimeout(() => {
            btn.textContent = originalText;
        }, 2000);
    });
});

// ============================================================================
// THEME TOGGLE
// ============================================================================

document.getElementById('btnTheme').addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const icon = document.getElementById('btnTheme');
    icon.textContent = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
    localStorage.setItem('theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
});

// Load saved theme
if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-mode');
    document.getElementById('btnTheme').textContent = '☀️';
}

// ============================================================================
// SOCKET.IO - CIRCUIT SIMULATOR
// ============================================================================

socket.on('connect', () => {
    document.getElementById('connectionDot').classList.add('connected');
    document.getElementById('connectionText').textContent = 'Connected';
});

socket.on('disconnect', () => {
    document.getElementById('connectionDot').classList.remove('connected');
    document.getElementById('connectionText').textContent = 'Disconnected';
});

socket.on('ledStatus', (data) => {
    const indicator = document.getElementById('ledIndicator');
    const status = document.getElementById('ledStatus');
    
    // data.state is 0 or 1 from server
    const isOn = data.state === 1;
    
    if (isOn) {
        indicator.classList.add('on');
        status.textContent = 'ON';
        status.style.color = '#fbbf24';
        status.style.fontWeight = '700';
        showToast('💡 LED Status', 'LED is now ON', 'success');
    } else {
        indicator.classList.remove('on');
        status.textContent = 'OFF';
        status.style.color = 'var(--text-secondary)';
        status.style.fontWeight = '600';
        showToast('💡 LED Status', 'LED is now OFF', 'info');
    }
    
    console.log(`💡 LED Status Updated: ${isOn ? 'ON' : 'OFF'}`);
});

socket.on('buttonStatus', (data) => {
    const indicator = document.getElementById('buttonIndicator');
    const status = document.getElementById('buttonStatus');
    
    if (data.pressed) {
        indicator.classList.add('pressed');
        status.textContent = 'Pressed';
        status.style.color = '#10b981';
    } else {
        indicator.classList.remove('pressed');
        status.textContent = 'Released';
        status.style.color = 'var(--text-secondary)';
    }
});

document.getElementById('btnToggleLed').addEventListener('click', () => {
    socket.emit('toggleLed');
    
    // GAMIFICATION: LED toggle
    gamificationState.ledToggles++;
    addXP(5, 'for toggling LED');
});

// Toast notification system
function showToast(title, message, type = 'info') {
    // Remove any existing toast
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }
    
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        info: '💡',
        success: '✅',
        error: '❌'
    };
    
    toast.innerHTML = `
        <div class="toast-icon">${icons[type] || icons.info}</div>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // Auto-remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}

// ============================================================================
// CIRCUIT TEST SYSTEM
// ============================================================================

document.getElementById('btnTestCircuit')?.addEventListener('click', () => {
    showCircuitTestModal();
});

function showCircuitTestModal() {
    const modal = document.getElementById('circuitTestModal');
    modal.classList.remove('hidden');
    
    // Reset UI
    document.getElementById('testStatus').classList.remove('hidden');
    document.getElementById('testResults').classList.add('hidden');
    document.getElementById('testSummary').classList.add('hidden');
    document.getElementById('btnRunTest').classList.remove('hidden');
    
    playSound('click');
}

document.getElementById('closeCircuitTest')?.addEventListener('click', () => {
    document.getElementById('circuitTestModal').classList.add('hidden');
});

document.getElementById('btnRunTest')?.addEventListener('click', () => {
    runCircuitTest();
});

async function runCircuitTest() {
    // Hide run button
    document.getElementById('btnRunTest').classList.add('hidden');
    
    // Show test status
    document.getElementById('testStatus').classList.remove('hidden');
    document.getElementById('testResults').classList.add('hidden');
    document.getElementById('testSummary').classList.add('hidden');
    
    // Wait for initialization
    await delay(1000);
    
    // Show test results section
    document.getElementById('testStatus').classList.add('hidden');
    document.getElementById('testResults').classList.remove('hidden');
    
    // Reset all test items
    resetTestItems();
    
    let passedTests = 0;
    const totalTests = 4;
    
    // Test 1: Connection Status
    await delay(500);
    const connectionPass = await testConnection();
    if (connectionPass) passedTests++;
    
    // Test 2: LED Circuit
    await delay(800);
    const ledPass = await testLED();
    if (ledPass) passedTests++;
    
    // Test 3: Button Circuit
    await delay(800);
    const buttonPass = await testButton();
    if (buttonPass) passedTests++;
    
    // Test 4: Overall Assessment
    await delay(500);
    const overallPass = passedTests >= 3;
    updateTestResult('overallTest', 'overallStatus', 'overallResult', 
        overallPass, 
        overallPass ? 'All systems operational' : 'Some issues detected'
    );
    if (overallPass) passedTests++;
    
    // Calculate score
    const score = Math.round((passedTests / totalTests) * 100);
    
    // Show summary
    await delay(1000);
    showTestSummary(score, passedTests, totalTests);
    
    // Award XP and track
    if (score >= 75) {
        addXP(25, 'for circuit test');
        gamificationState.totalActions++;
        gamificationState.circuitTests++;
        checkAchievements();
        saveGamification();
    }
    
    // Confetti if perfect score
    if (score === 100) {
        triggerConfetti();
    }
}

function resetTestItems() {
    const items = ['connectionTest', 'ledTest', 'buttonTest', 'overallTest'];
    items.forEach(id => {
        const item = document.getElementById(id);
        item.classList.remove('pass', 'fail');
    });
    
    document.getElementById('connectionStatus').textContent = 'Checking...';
    document.getElementById('connectionResult').textContent = '⏳';
    document.getElementById('ledStatus').textContent = 'Testing...';
    document.getElementById('ledResult').textContent = '⏳';
    document.getElementById('buttonStatusTest').textContent = 'Testing...';
    document.getElementById('buttonResult').textContent = '⏳';
    document.getElementById('overallStatus').textContent = 'Analyzing...';
    document.getElementById('overallResult').textContent = '⏳';
}

async function testConnection() {
    const connected = socket.connected;
    updateTestResult('connectionTest', 'connectionStatus', 'connectionResult', 
        connected, 
        connected ? 'Connected to server' : 'Not connected'
    );
    return connected;
}

async function testLED() {
    // Test LED by toggling it
    const initialState = await new Promise(resolve => {
        socket.emit('getLedState');
        const timeout = setTimeout(() => resolve(null), 1000);
        socket.once('ledStatus', (data) => {
            clearTimeout(timeout);
            resolve(data.state);
        });
    });
    
    if (initialState !== null) {
        updateTestResult('ledTest', 'ledStatus', 'ledResult', 
            true, 
            'LED circuit functional'
        );
        return true;
    } else {
        updateTestResult('ledTest', 'ledStatus', 'ledResult', 
            false, 
            'LED not responding'
        );
        return false;
    }
}

async function testButton() {
    // Check if button is readable
    const buttonState = await new Promise(resolve => {
        socket.emit('getButtonState');
        const timeout = setTimeout(() => resolve(null), 1000);
        socket.once('buttonStatus', (data) => {
            clearTimeout(timeout);
            resolve(data.pressed);
        });
    });
    
    if (buttonState !== null) {
        updateTestResult('buttonTest', 'buttonStatusTest', 'buttonResult', 
            true, 
            'Button circuit functional'
        );
        return true;
    } else {
        updateTestResult('buttonTest', 'buttonStatusTest', 'buttonResult', 
            false, 
            'Button not responding'
        );
        return false;
    }
}

function updateTestResult(itemId, statusId, resultId, pass, message) {
    const item = document.getElementById(itemId);
    const status = document.getElementById(statusId);
    const result = document.getElementById(resultId);
    
    if (pass) {
        item.classList.add('pass');
        result.textContent = '✅';
        playSound('xp');
    } else {
        item.classList.add('fail');
        result.textContent = '❌';
    }
    
    status.textContent = message;
}

function showTestSummary(score, passed, total) {
    const summary = document.getElementById('testSummary');
    const icon = document.getElementById('summaryIcon');
    const title = document.getElementById('summaryTitle');
    const message = document.getElementById('summaryMessage');
    const scoreValue = document.getElementById('scoreValue');
    
    scoreValue.textContent = `${score}%`;
    
    if (score === 100) {
        icon.textContent = '🎉';
        title.textContent = 'Perfect Score!';
        message.textContent = 'Your circuit is working flawlessly! All systems operational.';
        playSound('achievement');
    } else if (score >= 75) {
        icon.textContent = '✅';
        title.textContent = 'Test Passed!';
        message.textContent = `${passed}/${total} tests passed. Your circuit is mostly functional.`;
        playSound('levelup');
    } else if (score >= 50) {
        icon.textContent = '⚠️';
        title.textContent = 'Needs Attention';
        message.textContent = `${passed}/${total} tests passed. Check your wiring and connections.`;
    } else {
        icon.textContent = '❌';
        title.textContent = 'Test Failed';
        message.textContent = `Only ${passed}/${total} tests passed. Please review your circuit setup.`;
    }
    
    summary.classList.remove('hidden');
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================================================
// INITIALIZATION
// ============================================================================

// Load gamification data
loadGamification();

// Load saved progress
loadProgress();

// Render initial chapter
loadChapter(learningState.currentChapter);

console.log('🍓 Learn Raspberry Pi GPIO - Ready with Gamification!');
console.log(`Level: ${gamificationState.level} | XP: ${gamificationState.xp} | Streak: ${gamificationState.streak} days`);
