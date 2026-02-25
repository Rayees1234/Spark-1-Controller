/* ============================================
   SPARK 1 CONTROLLER - MAIN JAVASCRIPT v3.0
   Navigation, Settings & App Logic
   ============================================ */

// App Configuration
const CONFIG = {
    defaultIp: '192.168.4.1',
    version: '3.2.0',
    splashDuration: 2800
};

// App State
let appState = {
    currentTransmitter: null,
    isConnected: false,
    currentPage: 'pageControl',
    settings: {
        droneIp: '192.168.4.1',
        defaultController: 0,
        keepAwake: true,
        vibration: true
    },
    flightLog: [],
    droneSpecs: {},
    pilotProfile: {},
    totalFlightTime: 0,
    // Auto flight tracking
    flightSession: {
        isActive: false,
        startTime: null,
        armTime: 0,  // Current flight time in seconds
        timerInterval: null
    }
};

// DOM Elements
const elements = {};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        initApp();
    }, CONFIG.splashDuration);
});

function initApp() {
    console.log('[INIT] Starting app initialization...');

    try {
        const splash = document.getElementById('splashScreen');
        const app = document.getElementById('app');

        console.log('[INIT] Splash element:', splash ? 'FOUND' : 'NOT FOUND');
        console.log('[INIT] App element:', app ? 'FOUND' : 'NOT FOUND');

        if (splash) {
            splash.style.display = 'none';
            console.log('[INIT] Splash hidden');
        }

        if (app) {
            app.style.display = 'flex';
            console.log('[INIT] App shown - setting display to flex');
        }
    } catch (e) {
        console.error('[INIT ERROR] Failed to show/hide elements:', e);
    }

    try {
        initElements();
        console.log('[INIT] Elements initialized');
    } catch (e) {
        console.error('[INIT ERROR] initElements failed:', e);
    }

    try {
        loadAllData();
        console.log('[INIT] Data loaded');
    } catch (e) {
        console.error('[INIT ERROR] loadAllData failed:', e);
    }

    try {
        updateUI();
        console.log('[INIT] UI updated');
    } catch (e) {
        console.error('[INIT ERROR] updateUI failed:', e);
    }

    try {
        initParticles();
        console.log('[INIT] Particles initialized');
    } catch (e) {
        console.error('[INIT ERROR] initParticles failed:', e);
    }

    try {
        checkAutoLaunch();
        console.log('[INIT] Auto-launch checked');
    } catch (e) {
        console.error('[INIT ERROR] checkAutoLaunch failed:', e);
    }

    try {
        if (appState.settings.keepAwake) {
            requestWakeLock();
        }
    } catch (e) {
        console.error('[INIT ERROR] Wake lock failed:', e);
    }

    console.log('⚡ Spark 1 v3.2 initialized');
}

function initElements() {
    elements.transmitterContainer = document.getElementById('transmitterContainer');
    elements.transmitterFrame = document.getElementById('transmitterFrame');
    elements.connectionStatus = document.getElementById('connectionStatus');
    elements.settingsModal = document.getElementById('settingsModal');
    elements.loadingOverlay = document.getElementById('loadingOverlay');
    elements.flightLogModal = document.getElementById('flightLogModal');
}

// ============================================
// PAGE NAVIGATION
// ============================================

function showPage(pageId) {
    // Haptic feedback
    if (appState.settings.vibration && navigator.vibrate) {
        navigator.vibrate(15);
    }

    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    // Show selected page
    const page = document.getElementById(pageId);
    if (page) {
        page.classList.add('active');
    }

    // Update nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });

    // Find and activate matching nav item
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        if (item.getAttribute('onclick')?.includes(pageId)) {
            item.classList.add('active');
        }
    });

    appState.currentPage = pageId;

    // Update page-specific data
    if (pageId === 'pageLog') {
        updateFlightLogDisplay();
    } else if (pageId === 'pageControl') {
        updateQuickStats();
    }
}

// ============================================
// DATA MANAGEMENT
// ============================================

function loadAllData() {
    try {
        // Load settings
        const savedSettings = localStorage.getItem('spark1_settings');
        if (savedSettings) {
            appState.settings = { ...appState.settings, ...JSON.parse(savedSettings) };
        }

        // Load flight log
        const savedLog = localStorage.getItem('spark1_flightLog');
        if (savedLog) {
            appState.flightLog = JSON.parse(savedLog);
        }

        // Load drone specs
        const savedSpecs = localStorage.getItem('spark1_droneSpecs');
        if (savedSpecs) {
            appState.droneSpecs = JSON.parse(savedSpecs);
            loadSpecsToForm();
        }

        // Load pilot profile
        const savedProfile = localStorage.getItem('spark1_pilotProfile');
        if (savedProfile) {
            appState.pilotProfile = JSON.parse(savedProfile);
            loadProfileToForm();
        }

        // Calculate total flight time
        appState.totalFlightTime = appState.flightLog.reduce((total, flight) => total + flight.duration, 0);

    } catch (e) {
        console.log('Error loading data:', e);
    }
}

function saveSettings() {
    const ipInput = document.getElementById('ipInput');
    const defaultController = document.getElementById('defaultController');
    const keepAwake = document.getElementById('keepAwake');
    const vibration = document.getElementById('vibration');

    appState.settings.droneIp = ipInput?.value || CONFIG.defaultIp;
    appState.settings.defaultController = parseInt(defaultController?.value || 0);
    appState.settings.keepAwake = keepAwake?.checked ?? true;
    appState.settings.vibration = vibration?.checked ?? true;

    localStorage.setItem('spark1_settings', JSON.stringify(appState.settings));
    updateUI();
    closeSettings();

    if (appState.settings.vibration && navigator.vibrate) {
        navigator.vibrate([30, 50, 30]);
    }

    if (appState.settings.keepAwake) {
        requestWakeLock();
    } else {
        releaseWakeLock();
    }
}

// ============================================
// DRONE SPECS
// ============================================

function loadSpecsToForm() {
    const specs = appState.droneSpecs;
    const fields = ['Name', 'Frame', 'Motors', 'Props', 'FC', 'Battery', 'Weight', 'FlightTime', 'BuildDate', 'Notes'];

    fields.forEach(field => {
        const input = document.getElementById('spec' + field);
        if (input && specs[field]) {
            input.value = specs[field];
        }
    });
}

function saveSpecs() {
    const fields = ['Name', 'Frame', 'Motors', 'Props', 'FC', 'Battery', 'Weight', 'FlightTime', 'BuildDate', 'Notes'];

    fields.forEach(field => {
        const input = document.getElementById('spec' + field);
        if (input) {
            appState.droneSpecs[field] = input.value;
        }
    });

    localStorage.setItem('spark1_droneSpecs', JSON.stringify(appState.droneSpecs));

    if (appState.settings.vibration && navigator.vibrate) {
        navigator.vibrate([30, 50, 30]);
    }

    alert('✅ Specifications saved!');
}

// ============================================
// PILOT PROFILE
// ============================================

function loadProfileToForm() {
    const profile = appState.pilotProfile;
    const fields = ['Name', 'Callsign', 'Experience', 'Since', 'Email', 'Instagram', 'YouTube'];

    fields.forEach(field => {
        const input = document.getElementById('pilot' + field);
        if (input && profile[field]) {
            input.value = profile[field];
        }
    });
}

function saveProfile() {
    const fields = ['Name', 'Callsign', 'Experience', 'Since', 'Email', 'Instagram', 'YouTube'];

    fields.forEach(field => {
        const input = document.getElementById('pilot' + field);
        if (input) {
            appState.pilotProfile[field] = input.value;
        }
    });

    localStorage.setItem('spark1_pilotProfile', JSON.stringify(appState.pilotProfile));

    if (appState.settings.vibration && navigator.vibrate) {
        navigator.vibrate([30, 50, 30]);
    }

    alert('✅ Profile saved!');
}

// ============================================
// FLIGHT LOG
// ============================================

function logFlight() {
    const modal = document.getElementById('flightLogModal');
    if (modal) modal.style.display = 'flex';
}

function closeFlightLogModal() {
    const modal = document.getElementById('flightLogModal');
    if (modal) modal.style.display = 'none';
}

function confirmLogFlight() {
    const duration = parseInt(document.getElementById('flightDuration')?.value || 5);
    const notes = document.getElementById('flightNotes')?.value || '';

    const flight = {
        id: Date.now(),
        date: new Date().toISOString(),
        duration: duration,
        notes: notes
    };

    appState.flightLog.unshift(flight);
    appState.totalFlightTime += duration;

    localStorage.setItem('spark1_flightLog', JSON.stringify(appState.flightLog));

    closeFlightLogModal();
    updateFlightLogDisplay();
    updateQuickStats();

    if (appState.settings.vibration && navigator.vibrate) {
        navigator.vibrate([30, 50, 30]);
    }
}

function clearFlightLog() {
    if (confirm('Clear all flight logs? This cannot be undone.')) {
        appState.flightLog = [];
        appState.totalFlightTime = 0;
        localStorage.setItem('spark1_flightLog', JSON.stringify(appState.flightLog));
        updateFlightLogDisplay();
        updateQuickStats();
    }
}

function updateFlightLogDisplay() {
    const totalFlights = document.getElementById('logTotalFlights');
    const totalTime = document.getElementById('logTotalTime');
    const lastFlight = document.getElementById('logLastFlight');
    const flightList = document.getElementById('flightList');

    if (totalFlights) totalFlights.textContent = appState.flightLog.length;
    if (totalTime) totalTime.textContent = formatTime(appState.totalFlightTime);

    if (lastFlight) {
        if (appState.flightLog.length > 0) {
            const last = new Date(appState.flightLog[0].date);
            lastFlight.textContent = last.toLocaleDateString();
        } else {
            lastFlight.textContent = 'Never';
        }
    }

    if (flightList) {
        if (appState.flightLog.length === 0) {
            flightList.innerHTML = '<div class="empty-state">No flights logged yet. Start flying!</div>';
        } else {
            flightList.innerHTML = appState.flightLog.slice(0, 10).map(flight => {
                const date = new Date(flight.date);
                return `
                    <div class="flight-item">
                        <div class="flight-info">
                            <div class="flight-date">${date.toLocaleDateString()} at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                            <div class="flight-duration">${flight.duration} minutes</div>
                            ${flight.notes ? `<div class="flight-notes">${flight.notes}</div>` : ''}
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
}

function formatTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:00`;
}

// ============================================
// PRE-FLIGHT CHECKLIST
// ============================================

function toggleCheck(item) {
    item.classList.toggle('checked');
    updateChecklistProgress();

    if (appState.settings.vibration && navigator.vibrate) {
        navigator.vibrate(15);
    }
}

function updateChecklistProgress() {
    const items = document.querySelectorAll('.checklist-item');
    const checked = document.querySelectorAll('.checklist-item.checked');
    const total = items.length;
    const completed = checked.length;

    const progressFill = document.getElementById('checkProgress');
    const progressText = document.getElementById('checkProgressText');

    if (progressFill) {
        progressFill.style.width = `${(completed / total) * 100}%`;
    }

    if (progressText) {
        progressText.textContent = `${completed}/${total} Complete`;
    }
}

function resetChecklist() {
    document.querySelectorAll('.checklist-item').forEach(item => {
        item.classList.remove('checked');
    });
    updateChecklistProgress();
}

// ============================================
// UI UPDATES
// ============================================

function updateUI() {
    updateQuickStats();

    // Update settings form
    const ipInput = document.getElementById('ipInput');
    const defaultController = document.getElementById('defaultController');
    const keepAwake = document.getElementById('keepAwake');
    const vibration = document.getElementById('vibration');

    if (ipInput) ipInput.value = appState.settings.droneIp;
    if (defaultController) defaultController.value = appState.settings.defaultController;
    if (keepAwake) keepAwake.checked = appState.settings.keepAwake;
    if (vibration) vibration.checked = appState.settings.vibration;
}

function updateQuickStats() {
    const totalFlights = document.getElementById('totalFlights');
    const totalTime = document.getElementById('totalTime');
    const droneIpDisplay = document.getElementById('droneIpDisplay');

    if (totalFlights) totalFlights.textContent = appState.flightLog.length;
    if (totalTime) {
        const hours = Math.floor(appState.totalFlightTime / 60);
        const mins = appState.totalFlightTime % 60;
        totalTime.textContent = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
    }
    if (droneIpDisplay) droneIpDisplay.textContent = appState.settings.droneIp;
}

function checkAutoLaunch() {
    if (appState.settings.defaultController > 0) {
        loadTransmitter(appState.settings.defaultController);
    }
}

// ============================================
// TRANSMITTER NAVIGATION
// ============================================

async function loadTransmitter(id) {
    appState.currentTransmitter = id;

    if (appState.settings.vibration && navigator.vibrate) {
        navigator.vibrate(30);
    }

    // Force landscape orientation for transmitter using Capacitor plugin
    try {
        if (window.Capacitor && window.Capacitor.Plugins.ScreenOrientation) {
            await window.Capacitor.Plugins.ScreenOrientation.lock({ orientation: 'landscape' });
        } else if (screen.orientation && screen.orientation.lock) {
            // Fallback for web/testing
            screen.orientation.lock('landscape').catch(() => { });
        }
    } catch (e) {
        console.log('Orientation lock failed:', e);
    }

    // Enable full immersive mode (hides status bar and navigation bar)
    try {
        if (window.Capacitor && window.Capacitor.Plugins.Fullscreen) {
            await window.Capacitor.Plugins.Fullscreen.enableImmersive();
        } else if (window.Capacitor && window.Capacitor.Plugins.StatusBar) {
            // Fallback to just hiding status bar
            await window.Capacitor.Plugins.StatusBar.hide();
        }
    } catch (e) {
        console.log('Fullscreen failed:', e);
    }

    // Hide main content, show transmitter
    document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
    document.querySelector('.bottom-nav').style.display = 'none';
    elements.transmitterContainer.style.display = 'block';

    if (elements.loadingOverlay) {
        elements.loadingOverlay.classList.remove('hidden');
    }

    const transmitterUrls = {
        1: 'transmitters/transmitter1.html',
        2: 'transmitters/transmitter2.html',
        3: 'transmitters/transmitter3.html',
        4: 'transmitters/transmitter4.html',
        5: 'transmitters/transmitter5.html',
        6: 'transmitters/transmitter6.html',
        7: 'transmitters/transmitter7.html',
        8: 'transmitters/transmitter8.html'
    };

    const url = `${transmitterUrls[id]}?ip=${encodeURIComponent(appState.settings.droneIp)}`;

    setTimeout(() => {
        elements.transmitterFrame.src = url;
    }, 100);

    elements.transmitterFrame.onload = () => {
        setTimeout(() => {
            if (elements.loadingOverlay) {
                elements.loadingOverlay.classList.add('hidden');
            }
        }, 500);
    };
}

async function goHome() {
    if (appState.settings.vibration && navigator.vibrate) {
        navigator.vibrate(20);
    }

    // Unlock orientation when returning home using Capacitor plugin
    try {
        if (window.Capacitor && window.Capacitor.Plugins.ScreenOrientation) {
            await window.Capacitor.Plugins.ScreenOrientation.unlock();
        } else if (screen.orientation && screen.orientation.unlock) {
            // Fallback for web/testing
            screen.orientation.unlock();
        }
    } catch (e) {
        console.log('Orientation unlock failed:', e);
    }

    // Disable immersive mode and restore normal UI
    try {
        if (window.Capacitor && window.Capacitor.Plugins.Fullscreen) {
            await window.Capacitor.Plugins.Fullscreen.disableImmersive();
        } else if (window.Capacitor && window.Capacitor.Plugins.StatusBar) {
            // Fallback to just showing status bar
            await window.Capacitor.Plugins.StatusBar.show();
        }
    } catch (e) {
        console.log('Fullscreen disable failed:', e);
    }

    elements.transmitterFrame.src = 'about:blank';
    elements.transmitterContainer.style.display = 'none';
    document.querySelector('.bottom-nav').style.display = 'flex';

    // Reset all pages to use class-based visibility (remove inline display:none)
    document.querySelectorAll('.page').forEach(p => {
        p.style.display = '';
    });

    showPage('pageControl');
    appState.currentTransmitter = null;

    // Restore connection status display
    updateConnectionStatus();
}

// Helper to update connection status display
function updateConnectionStatus() {
    const statusEl = document.getElementById('connectionStatus');
    const statusText = statusEl?.querySelector('.status-text');
    const statusDot = statusEl?.querySelector('.status-dot');

    if (mainWs && mainWs.readyState === WebSocket.OPEN) {
        appState.isConnected = true;
        if (statusText) statusText.textContent = 'CONNECTED';
        if (statusDot) statusDot.style.background = '#00ff9d';
        statusEl?.classList.add('connected');
    } else {
        appState.isConnected = false;
        if (statusText) statusText.textContent = 'TAP TO CONNECT';
        if (statusDot) statusDot.style.background = '#ff003c';
        statusEl?.classList.remove('connected');
    }
}

// ============================================
// SETTINGS MODAL
// ============================================

function openSettings() {
    updateUI();
    elements.settingsModal.style.display = 'flex';

    if (appState.settings.vibration && navigator.vibrate) {
        navigator.vibrate(15);
    }
}

function closeSettings() {
    elements.settingsModal.style.display = 'none';
}

// (Removed duplicate updateConnectionStatus - using version at line 583)

// ============================================
// SCREEN WAKE LOCK
// ============================================

let wakeLock = null;

async function requestWakeLock() {
    if ('wakeLock' in navigator) {
        try {
            wakeLock = await navigator.wakeLock.request('screen');
            console.log('⚡ Wake lock active');
        } catch (err) {
            console.log('Wake lock error:', err.message);
        }
    }
}

function releaseWakeLock() {
    if (wakeLock) {
        wakeLock.release();
        wakeLock = null;
    }
}

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && appState.settings.keepAwake) {
        requestWakeLock();
    }
});

// ============================================
// PARTICLE ANIMATION
// ============================================

function initParticles() {
    const container = document.getElementById('particles');
    if (!container) return;

    for (let i = 0; i < 20; i++) {
        createParticle(container, i);
    }
}

function createParticle(container, index) {
    const particle = document.createElement('div');
    const size = Math.random() * 3 + 1;
    const delay = Math.random() * 5;
    const duration = Math.random() * 15 + 15;
    const startX = Math.random() * 100;

    particle.style.cssText = `
        position: absolute;
        width: ${size}px;
        height: ${size}px;
        background: rgba(0, 243, 255, ${Math.random() * 0.5 + 0.2});
        border-radius: 50%;
        left: ${startX}%;
        bottom: -20px;
        pointer-events: none;
        animation: particleRise${index % 5} ${duration}s linear ${delay}s infinite;
        box-shadow: 0 0 ${size * 2}px rgba(0, 243, 255, 0.3);
    `;

    container.appendChild(particle);
}

// Particle keyframes
const particleStyles = document.createElement('style');
particleStyles.textContent = `
    @keyframes particleRise0 { 0% { transform: translateY(0) translateX(0); opacity: 0; } 10% { opacity: 1; } 90% { opacity: 1; } 100% { transform: translateY(-100vh) translateX(30px); opacity: 0; } }
    @keyframes particleRise1 { 0% { transform: translateY(0) translateX(0); opacity: 0; } 10% { opacity: 1; } 90% { opacity: 1; } 100% { transform: translateY(-100vh) translateX(-40px); opacity: 0; } }
    @keyframes particleRise2 { 0% { transform: translateY(0) translateX(0); opacity: 0; } 10% { opacity: 1; } 90% { opacity: 1; } 100% { transform: translateY(-100vh) translateX(50px); opacity: 0; } }
    @keyframes particleRise3 { 0% { transform: translateY(0) translateX(0); opacity: 0; } 10% { opacity: 1; } 90% { opacity: 1; } 100% { transform: translateY(-100vh) translateX(-20px); opacity: 0; } }
    @keyframes particleRise4 { 0% { transform: translateY(0) translateX(0); opacity: 0; } 10% { opacity: 1; } 90% { opacity: 1; } 100% { transform: translateY(-100vh) translateX(10px); opacity: 0; } }
`;
document.head.appendChild(particleStyles);

// ============================================
// EXPOSE FUNCTIONS GLOBALLY
// ============================================

window.showPage = showPage;
window.loadTransmitter = loadTransmitter;
window.goHome = goHome;
window.openSettings = openSettings;
window.closeSettings = closeSettings;
window.saveSettings = saveSettings;
window.saveSpecs = saveSpecs;
window.saveProfile = saveProfile;
window.logFlight = logFlight;
window.closeFlightLogModal = closeFlightLogModal;
window.confirmLogFlight = confirmLogFlight;
window.clearFlightLog = clearFlightLog;
window.toggleCheck = toggleCheck;
window.resetChecklist = resetChecklist;
window.openWifiSettings = openWifiSettings;
window.toggleConnection = toggleConnection;
window.handleArmStateChange = handleArmStateChange;

// ============================================
// BATTERY DISPLAY
// ============================================

function updateMainBatteryDisplay(percent) {
    const indicator = document.getElementById('mainBatteryIndicator');
    const percentEl = document.getElementById('mainBatteryPercent');

    if (indicator && percentEl) {
        indicator.style.display = 'flex';
        percentEl.textContent = percent + '%';

        // Color code based on battery level
        let color = '#00ff9d';  // Green
        if (percent <= 50) color = '#ffb800';  // Amber
        if (percent <= 20) color = '#ff003c';  // Red

        percentEl.style.color = color;
    }
}

// ============================================
// WIFI SETTINGS & MAIN CONNECTION
// ============================================

// Open WiFi settings on Android
function openWifiSettings() {
    if (appState.settings.vibration && navigator.vibrate) {
        navigator.vibrate(30);
    }

    // Try to open Android WiFi settings
    try {
        // For Capacitor/Android, use intent
        if (window.Capacitor && window.Capacitor.Plugins.App) {
            window.Capacitor.Plugins.App.openUrl({ url: 'android.settings.WIFI_SETTINGS' });
        } else {
            // Fallback - show alert with instructions
            alert('📶 Connect to ESP32 WiFi:\n\n1. Go to Settings > WiFi\n2. Find network: "DroneAP"\n3. Password: drone1234\n4. Return to app and tap "TAP TO CONNECT"');
        }
    } catch (e) {
        alert('📶 Connect to ESP32 WiFi:\n\n1. Go to Settings > WiFi\n2. Find network: "DroneAP"\n3. Password: drone1234\n4. Return to app and tap "TAP TO CONNECT"');
    }
}

// Main page WebSocket connection
let mainWs = null;

function toggleConnection() {
    if (appState.settings.vibration && navigator.vibrate) {
        navigator.vibrate(20);
    }

    const statusEl = document.getElementById('connectionStatus');
    const statusText = statusEl?.querySelector('.status-text');
    const statusDot = statusEl?.querySelector('.status-dot');

    if (mainWs && mainWs.readyState === WebSocket.OPEN) {
        // Disconnect
        mainWs.close();
        mainWs = null;
        appState.isConnected = false;
        if (statusText) statusText.textContent = 'TAP TO CONNECT';
        if (statusDot) statusDot.style.background = '#ff003c';
        statusEl?.classList.remove('connected');
    } else {
        // Connect
        if (statusText) statusText.textContent = 'CONNECTING...';

        try {
            mainWs = new WebSocket(`ws://${appState.settings.droneIp}/ws`);

            mainWs.onopen = () => {
                appState.isConnected = true;
                if (statusText) statusText.textContent = 'CONNECTED';
                if (statusDot) statusDot.style.background = '#00ff9d';
                statusEl?.classList.add('connected');
                console.log('✓ Connected to drone from main page');
            };

            mainWs.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);

                    // Update battery display if data includes voltage
                    if (data.percentage !== undefined) {
                        updateMainBatteryDisplay(Math.round(data.percentage));
                    }

                    // AUTO FLIGHT TRACKING: Check for ARM state changes
                    if (data.arm !== undefined) {
                        handleArmStateChange(data.arm);
                    }
                } catch (e) {
                    console.log('WebSocket message parse error:', e);
                }
            };

            mainWs.onerror = (error) => {
                console.log('WebSocket error:', error);
                if (statusText) statusText.textContent = 'CONNECTION ERROR';
            };

            mainWs.onclose = () => {
                appState.isConnected = false;
                if (statusText) statusText.textContent = 'DISCONNECTED';
                if (statusDot) statusDot.style.background = '#ff003c';
                statusEl?.classList.remove('connected');

                // Stop flight tracking if connection lost
                if (appState.flightSession.isActive) {
                    stopFlightSession(true); // auto-save on disconnect
                }
            };
        } catch (e) {
            if (statusText) statusText.textContent = 'CONNECTION FAILED';
            console.log('Connection error:', e);
        }
    }
}

// ============================================
// AUTOMATIC FLIGHT TIME TRACKING
// ============================================

function handleArmStateChange(armValue) {
    // ARM state: 2000 = Armed, 1000 = Disarmed
    const isArmed = armValue >= 1500;

    if (isArmed && !appState.flightSession.isActive) {
        // Just armed - start flight session
        startFlightSession();
    } else if (!isArmed && appState.flightSession.isActive) {
        // Just disarmed - stop and save flight session
        stopFlightSession(true);
    }
}

function startFlightSession() {
    appState.flightSession.isActive = true;
    appState.flightSession.startTime = Date.now();
    appState.flightSession.armTime = 0;

    // Start live timer
    appState.flightSession.timerInterval = setInterval(() => {
        appState.flightSession.armTime++;
        console.log(`Flight time: ${appState.flightSession.armTime}s`);
    }, 1000);

    console.log('🛫 Flight session started (auto-tracking)');

    if (appState.settings.vibration && navigator.vibrate) {
        navigator.vibrate([50, 100, 50]); // Double pulse for ARM
    }
}

function stopFlightSession(autoSave = false) {
    if (!appState.flightSession.isActive) return;

    // Stop timer
    if (appState.flightSession.timerInterval) {
        clearInterval(appState.flightSession.timerInterval);
        appState.flightSession.timerInterval = null;
    }

    const durationSeconds = appState.flightSession.armTime;
    const durationMinutes = Math.max(1, Math.round(durationSeconds / 60)); // Minimum 1 minute

    appState.flightSession.isActive = false;

    console.log(`🛬 Flight session ended - ${durationSeconds}s (${durationMinutes} minutes)`);

    // Auto-save if duration is significant (at least 30 seconds)
    // Increased from 10s to prevent logging bench tests or connection blips
    if (autoSave && durationSeconds >= 30) {
        const flight = {
            id: Date.now(),
            date: new Date(appState.flightSession.startTime).toISOString(),
            duration: durationMinutes,
            notes: 'Auto-tracked flight'
        };

        appState.flightLog.unshift(flight);
        appState.totalFlightTime += durationMinutes;

        localStorage.setItem('spark1_flightLog', JSON.stringify(appState.flightLog));

        console.log('✅ Flight auto-saved to log');

        if (appState.settings.vibration && navigator.vibrate) {
            navigator.vibrate([30, 50, 30]); // Confirmation vibration
        }

        // Update UI if on log page
        if (appState.currentPage === 'pageLog') {
            updateFlightLogDisplay();
        }
        updateQuickStats();
    }

    // Reset session
    appState.flightSession.startTime = null;
    appState.flightSession.armTime = 0;
}

// ============================================
// FLIGHT LOG DISPLAY
// ============================================

function updateFlightLogDisplay() {
    const logList = document.getElementById('flightList');
    const totalFlightsEl = document.getElementById('logTotalFlights');
    const totalTimeEl = document.getElementById('logTotalTime');
    const lastFlightEl = document.getElementById('logLastFlight');

    if (!logList) return;

    // Update stat cards
    if (totalFlightsEl) {
        totalFlightsEl.textContent = appState.flightLog.length;
    }

    if (totalTimeEl) {
        const hours = Math.floor(appState.totalFlightTime / 60);
        const mins = appState.totalFlightTime % 60;
        totalTimeEl.textContent = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:00`;
    }

    if (lastFlightEl && appState.flightLog.length > 0) {
        const lastFlight = appState.flightLog[0];
        const date = new Date(lastFlight.date);
        lastFlightEl.textContent = date.toLocaleDateString();
    } else if (lastFlightEl) {
        lastFlightEl.textContent = 'Never';
    }


    if (appState.flightLog.length === 0) {
        logList.innerHTML = '<div class="empty-state">No flights recorded yet. Arm your drone to start tracking!</div>';
        return;
    }

    logList.innerHTML = appState.flightLog.map(flight => {
        const date = new Date(flight.date);
        const dateStr = date.toLocaleDateString();
        const timeStr = date.toLocaleTimeString();

        return `
            <div class="log-item">
                <div class="log-date">${dateStr} ${timeStr}</div>
                <div class="log-duration">${flight.duration} min</div>
                <div class="log-notes">${flight.notes || 'Auto-tracked flight'}</div>
            </div>
        `;
    }).join('');
}

// Export functions for transmitter access
window.getFlightTime = () => appState.flightSession.armTime;
window.isFlightActive = () => appState.flightSession.isActive;
