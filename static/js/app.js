/* ==========================================================================
   AegisSurv AI JavaScript Application Logic
   ========================================================================== */

// --- Global Application State ---
const state = {
    activeTab: 'dashboard',
    streamActive: false,
    activeCamera: '1',
    activeLocation: 'MAIN GATEWAY',
    confSurveillance: 0.40,
    confUpload: 0.40,
    soundAlarmEnabled: true,
    alarmMuted: false,
    threatActive: false,
    lastAlarmTime: 0,
    alertCooldown: 5000, // 5 seconds
    campusProfile: 'City Engineering College - Main Campus',
    audioType: 'voice',
    logs: [],
    uploadedFile: null,
    latencyList: [],
    fpsList: [],
    lastFrameTime: 0,
    totalThreatsToday: 0
};

// Web Audio API Context for generating robust alarms without external files
let audioCtx = null;
let alarmInterval = null;

// --- Initialize Chart.js ---
let alertChart = null;
function initChart() {
    const ctx = document.getElementById('chart-alerts').getContext('2d');
    
    // Generate simulated hourly labels
    const labels = [];
    const dataPoints = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
        const h = new Date(now.getTime() - i * 3600 * 1000);
        labels.push(`${h.getHours()}:00`);
        dataPoints.push(Math.floor(Math.random() * 2)); // minimal initial mock data
    }
    
    alertChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Threat Alerts',
                data: dataPoints,
                borderColor: '#00f2fe',
                borderWidth: 2,
                backgroundColor: 'rgba(0, 242, 254, 0.05)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#00f2fe',
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#8a9fc4', stepSize: 1 },
                    min: 0
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#8a9fc4' }
                }
            }
        }
    });
}

// --- Web Audio API Alarm Synthesizer ---
function startAudioSiren() {
    if (!state.soundAlarmEnabled || state.alarmMuted) return;
    
    try {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        
        if (state.audioType === 'voice') {
            triggerVoiceSynthesizer();
            return;
        }
        
        // Stop any running synthesizer
        stopAudioSiren();
        
        if (state.audioType === 'siren') {
            let osc = audioCtx.createOscillator();
            let gain = audioCtx.createGain();
            
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(400, audioCtx.currentTime);
            // Siren modulation
            osc.frequency.linearRampToValueAtTime(800, audioCtx.currentTime + 0.4);
            osc.frequency.linearRampToValueAtTime(400, audioCtx.currentTime + 0.8);
            
            gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
            
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            
            alarmInterval = setInterval(() => {
                try {
                    osc.frequency.setValueAtTime(400, audioCtx.currentTime);
                    osc.frequency.linearRampToValueAtTime(800, audioCtx.currentTime + 0.4);
                    osc.frequency.linearRampToValueAtTime(400, audioCtx.currentTime + 0.8);
                } catch(e) {}
            }, 800);
            
            state.activeOscillator = osc;
            state.activeGain = gain;
        } else if (state.audioType === 'beep') {
            let osc = audioCtx.createOscillator();
            let gain = audioCtx.createGain();
            
            osc.type = 'sine';
            osc.frequency.value = 1500;
            
            gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            osc.start();
            
            alarmInterval = setInterval(() => {
                // Beeping pattern
                gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
            }, 300);
            
            state.activeOscillator = osc;
            state.activeGain = gain;
        }
    } catch (e) {
        console.error("Synthesizer failed to start: ", e);
    }
}

function stopAudioSiren() {
    if (alarmInterval) {
        clearInterval(alarmInterval);
        alarmInterval = null;
    }
    
    if (state.activeOscillator) {
        try {
            state.activeOscillator.stop();
            state.activeOscillator.disconnect();
        } catch(e) {}
        state.activeOscillator = null;
    }
    
    if (state.activeGain) {
        try {
            state.activeGain.disconnect();
        } catch(e) {}
        state.activeGain = null;
    }
}

// AI Speech Synthesizer Voice Alerts
function triggerVoiceSynthesizer() {
    if ('speechSynthesis' in window) {
        const phrase = `Attention Security, Firearm Detected at the ${state.activeLocation}. Verify status immediately.`;
        const utterance = new SpeechSynthesisUtterance(phrase);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        
        // Find standard English voice
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(voice => voice.lang.includes('en') && voice.name.includes('Google'));
        if (preferredVoice) {
            utterance.voice = preferredVoice;
        }
        
        window.speechSynthesis.speak(utterance);
    }
}

// --- Threat Alarm Activator ---
function activateThreatAlert(confidenceValue) {
    state.threatActive = true;
    document.body.classList.add('threat-active');
    
    const banner = document.getElementById('threat-alert-banner');
    const border = document.getElementById('feed-danger-border');
    const overlay = document.getElementById('threat-overlay');
    
    banner.style.display = 'flex';
    border.className = 'danger-border-active';
    overlay.className = 'threat-overlay-active';
    
    // Status card indicator
    const sidebarDot = document.querySelector('.sidebar-status-card .status-dot');
    sidebarDot.className = 'status-dot pulsing-red';
    
    const now = Date.now();
    if (now - state.lastAlarmTime > state.alertCooldown) {
        state.lastAlarmTime = now;
        startAudioSiren();
        
        // Log incident into table
        logThreatIncident(state.activeLocation, confidenceValue);
    }
}

function deactivateThreatAlert() {
    state.threatActive = false;
    document.body.classList.remove('threat-active');
    
    const banner = document.getElementById('threat-alert-banner');
    const border = document.getElementById('feed-danger-border');
    const overlay = document.getElementById('threat-overlay');
    
    banner.style.display = 'none';
    border.className = 'danger-border-inactive';
    overlay.className = 'threat-overlay-inactive';
    
    // Reset sidebar indicator
    const sidebarDot = document.querySelector('.sidebar-status-card .status-dot');
    sidebarDot.className = 'status-dot pulsing-green';
    
    stopAudioSiren();
}

// --- Surveillance Live Logger ---
function logThreatIncident(locationName, confidence) {
    state.totalThreatsToday++;
    document.getElementById('threat-stat-total').innerText = `${state.totalThreatsToday} Alerts Today`;
    
    const timestamp = new Date();
    const timestampStr = timestamp.toLocaleTimeString() + ' ' + timestamp.toLocaleDateString();
    const incidentId = 'INC-' + Math.floor(100000 + Math.random() * 900000);
    const severity = confidence >= 0.60 ? 'HIGH' : 'LOW';
    
    const logItem = {
        id: incidentId,
        time: timestampStr,
        location: locationName,
        class: 'Firearm',
        confidence: (confidence * 100).toFixed(1) + '%',
        index: severity === 'HIGH' ? 'Critical Action Required' : 'Manual verification',
        status: 'Logged'
    };
    
    state.logs.unshift(logItem);
    renderLogsTable();
    
    // Add point to Chart
    if (alertChart) {
        const lastIndex = alertChart.data.datasets[0].data.length - 1;
        alertChart.data.datasets[0].data[lastIndex]++;
        alertChart.update();
    }
}

function renderLogsTable() {
    const tbody = document.getElementById('logs-table-body');
    const searchVal = document.getElementById('log-search').value.toLowerCase();
    const severityVal = document.getElementById('log-filter-class').value;
    
    let filteredLogs = state.logs;
    
    // Search filter
    if (searchVal) {
        filteredLogs = filteredLogs.filter(log => 
            log.id.toLowerCase().includes(searchVal) ||
            log.location.toLowerCase().includes(searchVal) ||
            log.index.toLowerCase().includes(searchVal)
        );
    }
    
    // Severity filter
    if (severityVal === 'high') {
        filteredLogs = filteredLogs.filter(log => parseFloat(log.confidence) >= 60.0);
    } else if (severityVal === 'low') {
        filteredLogs = filteredLogs.filter(log => parseFloat(log.confidence) < 60.0);
    }
    
    if (filteredLogs.length === 0) {
        tbody.innerHTML = `
            <tr class="empty-table-row">
                <td colspan="7">
                    <div class="empty-table-content">
                        <i class="fa-solid fa-database-check"></i>
                        <p>No matching incidents found.</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = filteredLogs.map(log => {
        const isCritical = parseFloat(log.confidence) >= 60.0;
        const indexClass = isCritical ? 'threat-high' : 'threat-low';
        const rowClass = isCritical ? 'table-row-danger' : '';
        
        return `
            <tr class="${rowClass}">
                <td style="font-weight: 700;">${log.id}</td>
                <td style="color: var(--text-secondary);">${log.time}</td>
                <td><span class="cam-badge" style="margin-right:6px;">CAM</span> ${log.location}</td>
                <td><i class="fa-solid fa-person-military-pointing" style="color:var(--neon-red); margin-right:6px;"></i> ${log.class}</td>
                <td style="font-weight: 700; color: ${isCritical ? 'var(--neon-red)' : 'var(--neon-amber)'};">${log.confidence}</td>
                <td><span class="threat-indicator ${indexClass}">${log.index}</span></td>
                <td>
                    <span class="status-pill-table" style="color: ${isCritical ? 'var(--neon-red)' : 'var(--text-secondary)'};">
                        <span class="glow-dot" style="background-color: ${isCritical ? 'var(--neon-red)' : 'var(--text-secondary)'};"></span> Logged
                    </span>
                </td>
            </tr>
        `;
    }).join('');
}

// --- Webcam Video Capture Streamer Pipeline ---
const videoElement = document.getElementById('webcam');
const canvasElement = document.createElement('canvas'); // hidden offscreen canvas
const canvasCtx = canvasElement.getContext('2d');
let streamingTimer = null;

async function startSurveillanceFeed() {
    if (state.activeCamera !== '1') {
        alert("Camera " + state.activeCamera + " is on stand-by simulation. Select Camera 01 to connect your actual webcam.");
        return;
    }
    
    const standbyScreen = document.getElementById('standby-screen');
    const loadingSpinner = document.getElementById('loading-spinner');
    const standbyPrompt = document.getElementById('standby-prompt');
    const feedImg = document.getElementById('processed-feed');
    const hud = document.getElementById('hud-display');
    
    loadingSpinner.style.display = 'block';
    standbyPrompt.style.display = 'none';
    
    try {
        const constraints = {
            video: {
                width: { ideal: 640 },
                height: { ideal: 480 },
                facingMode: "user"
            },
            audio: false
        };
        
        const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        videoElement.srcObject = mediaStream;
        
        // Wait for metadata to load
        videoElement.onloadedmetadata = () => {
            canvasElement.width = 640;
            canvasElement.height = 480;
            
            loadingSpinner.style.display = 'none';
            standbyScreen.style.display = 'none';
            feedImg.style.display = 'block';
            hud.style.display = 'flex';
            
            state.streamActive = true;
            document.getElementById('btn-start-stream').style.display = 'none';
            document.getElementById('btn-stop-stream').disabled = false;
            
            // Start pipeline frame rate loops (sequential loop)
            state.lastFrameTime = performance.now();
            streamingTimer = setTimeout(captureSurveillanceFrame, 50);
            
            // Update HUD Clock
            setInterval(() => {
                const now = new Date();
                document.getElementById('hud-time').innerText = now.toTimeString().split(' ')[0];
            }, 1000);
        };
    } catch(e) {
        console.error("Camera access rejected: ", e);
        loadingSpinner.style.display = 'none';
        standbyPrompt.style.display = 'block';
        alert("Could not access camera. Please verify device permissions and connection.");
    }
}

function stopSurveillanceFeed() {
    if (streamingTimer) {
        clearTimeout(streamingTimer);
        streamingTimer = null;
    }
    
    if (videoElement.srcObject) {
        const tracks = videoElement.srcObject.getTracks();
        tracks.forEach(track => track.stop());
        videoElement.srcObject = null;
    }
    
    state.streamActive = false;
    deactivateThreatAlert();
    
    const standbyScreen = document.getElementById('standby-screen');
    const standbyPrompt = document.getElementById('standby-prompt');
    const feedImg = document.getElementById('processed-feed');
    const hud = document.getElementById('hud-display');
    
    feedImg.style.display = 'none';
    hud.style.display = 'none';
    standbyScreen.style.display = 'flex';
    standbyPrompt.style.display = 'block';
    
    document.getElementById('btn-start-stream').style.display = 'block';
    document.getElementById('btn-stop-stream').disabled = true;
    
    document.getElementById('sys-latency').innerText = '-- ms';
    document.getElementById('sys-fps').innerText = '-- fps';
}

// Capture frame, draw offscreen, compress and POST base64 to FastAPI
async function captureSurveillanceFrame() {
    if (!state.streamActive) return;
    
    // Draw current frame to hidden canvas
    canvasCtx.drawImage(videoElement, 0, 0, canvasElement.width, canvasElement.height);
    
    // Compress and retrieve base64 data URI (45% quality compression for faster transmission)
    const dataUrl = canvasElement.toDataURL('image/jpeg', 0.45);
    
    const startTime = performance.now();
    
    try {
        const response = await fetch('/api/detect-frame', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                image: dataUrl,
                threshold: state.confSurveillance
            })
        });
        
        if (response.ok && state.streamActive) {
            const data = await response.json();
            
            // Render the annotated base64 frame returned from FastAPI onto the screen
            const feedImg = document.getElementById('processed-feed');
            feedImg.src = data.image;
            
            // Performance Analytics
            const endTime = performance.now();
            const latency = Math.round(endTime - startTime);
            state.latencyList.push(latency);
            if (state.latencyList.length > 10) state.latencyList.shift();
            
            const avgLatency = Math.round(state.latencyList.reduce((a,b)=>a+b, 0) / state.latencyList.length);
            document.getElementById('sys-latency').innerText = `${avgLatency} ms`;
            
            const fps = Math.round(1000 / (endTime - state.lastFrameTime));
            state.lastFrameTime = endTime;
            state.fpsList.push(fps);
            if (state.fpsList.length > 10) state.fpsList.shift();
            const avgFps = Math.round(state.fpsList.reduce((a,b)=>a+b, 0) / state.fpsList.length);
            document.getElementById('sys-fps').innerText = `${avgFps} fps`;
            
            // Threat Management
            if (data.threat_detected) {
                // Find highest confidence among detections
                let maxConf = 0;
                data.detections.forEach(det => {
                    if (det.confidence > maxConf) maxConf = det.confidence;
                });
                activateThreatAlert(maxConf);
            } else {
                if (state.threatActive) {
                    deactivateThreatAlert();
                }
            }
        }
    } catch(e) {
        console.error("Frame pipeline HTTP upload failed: ", e);
    }
    
    // Schedule next frame IMMEDIATELY once previous frame is fully processed
    if (state.streamActive) {
        streamingTimer = setTimeout(captureSurveillanceFrame, 10);
    }
}

// --- Drag & Drop / Asset Upload Processing ---
function handleUploadSelect(file) {
    state.uploadedFile = file;
    const dropzone = document.getElementById('upload-zone');
    
    dropzone.innerHTML = `
        <i class="fa-solid fa-file-shield dropzone-icon" style="color: var(--cyan);"></i>
        <h4 style="color: #fff;">${file.name}</h4>
        <p class="dropzone-sub">Size: ${(file.size / (1024*1024)).toFixed(2)} MB | Ready for Verification</p>
    `;
    
    document.getElementById('btn-submit-upload').disabled = false;
    document.getElementById('result-status-text').innerText = 'Ready for Inspection';
}

async function processUploadedAsset() {
    if (!state.uploadedFile) return;
    
    const file = state.uploadedFile;
    const isVideo = file.type.startsWith('video/');
    const endpoint = isVideo ? '/api/detect-video' : '/api/detect-image';
    
    // UI states
    const btnSubmit = document.getElementById('btn-submit-upload');
    const resultStatus = document.getElementById('result-status-text');
    const analysisStandby = document.getElementById('analysis-standby');
    const imgView = document.getElementById('image-result-view');
    const videoView = document.getElementById('video-result-view');
    const threatOverlay = document.getElementById('threat-summary-overlay');
    
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Processing Neural Network...`;
    resultStatus.innerText = 'Scanning...';
    
    // Hide previews
    analysisStandby.style.display = 'none';
    imgView.style.display = 'none';
    videoView.style.display = 'none';
    threatOverlay.style.display = 'none';
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('threshold', state.confUpload);
    
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            body: formData
        });
        
        if (response.ok) {
            const data = await response.json();
            btnSubmit.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> Process Asset`;
            btnSubmit.disabled = false;
            
            if (isVideo) {
                resultStatus.innerText = data.threats_detected ? 'Threat Found' : 'Verified Secure';
                resultStatus.className = data.threats_detected ? 'status-pill text-red' : 'status-pill text-cyan';
                
                videoView.style.display = 'block';
                const dlBtn = document.getElementById('btn-download-video');
                dlBtn.href = data.download_url;
                
                if (data.threats_detected) {
                    threatOverlay.style.display = 'block';
                    document.getElementById('threat-count-label').innerText = `Scanned threat indicators were confirmed. Bounding boxes annotated.`;
                    
                    // Sound alert once
                    logThreatIncident('UPLOAD STATION', state.confUpload);
                    startAudioSiren();
                    setTimeout(stopAudioSiren, 3000);
                }
            } else {
                resultStatus.innerText = data.threat_detected ? 'Threat Found' : 'Verified Secure';
                resultStatus.className = data.threat_detected ? 'status-pill text-red' : 'status-pill text-cyan';
                
                imgView.style.display = 'flex';
                document.getElementById('processed-img-result').src = data.processed_image;
                
                if (data.threat_detected) {
                    threatOverlay.style.display = 'block';
                    let maxConf = 0;
                    data.detections.forEach(det => {
                        if (det.confidence > maxConf) maxConf = det.confidence;
                    });
                    
                    document.getElementById('threat-count-label').innerText = `Detected ${data.threat_count} threat weapon(s) with ${(maxConf * 100).toFixed(1)}% confidence`;
                    
                    logThreatIncident('UPLOAD STATION', maxConf);
                    startAudioSiren();
                    setTimeout(stopAudioSiren, 3000);
                }
            }
        }
    } catch(e) {
        console.error("Upload process error: ", e);
        btnSubmit.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> Process Asset`;
        btnSubmit.disabled = false;
        resultStatus.innerText = 'Inference Error';
        alert("Verification server error. Verify backend logs.");
    }
}

// --- Application Navigation Control ---
function switchTab(tabId) {
    if (tabId === state.activeTab) return;
    
    // Toggle active menu button
    document.querySelectorAll('.nav-btn').forEach(btn => {
        if (btn.getAttribute('data-tab') === tabId) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // Toggle active content container
    document.querySelectorAll('.tab-content').forEach(section => {
        if (section.id === `tab-${tabId}`) {
            section.classList.add('active');
        } else {
            section.classList.remove('active');
        }
    });
    
    state.activeTab = tabId;
    
    // Update top header titles
    const title = document.getElementById('tab-title');
    const subtitle = document.getElementById('tab-subtitle');
    
    if (tabId === 'dashboard') {
        title.innerText = 'Campus Real-Time Surveillance';
        subtitle.innerText = 'Monitoring active college perimeter feeds using computer vision';
    } else if (tabId === 'upload') {
        title.innerText = 'Static Threat Analysis';
        subtitle.innerText = 'Upload image logs or video captures to trigger neural network validation';
    } else if (tabId === 'logs') {
        title.innerText = 'AI Security Database';
        subtitle.innerText = 'Review verifiable timestamps and visual classification results';
        renderLogsTable();
    } else if (tabId === 'settings') {
        title.innerText = 'Surveillance Configurations';
        subtitle.innerText = 'Recalibrate camera sensors and customize local siren alert mechanisms';
    }
}

// --- Core Event Listeners & Bootstrapping ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Analytics Chart
    initChart();
    
    // 2. Fetch System Status
    fetch('/api/system-status')
        .then(res => res.json())
        .then(data => {
            if (data.model_loaded) {
                document.getElementById('sys-model').innerText = 'YOLOv8n';
            }
        })
        .catch(e => console.error("FastAPI Status unreachable:", e));
        
    // 3. Tab switching listeners
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });
    
    // 4. Sound & Audio volume controller
    const btnSound = document.getElementById('btn-sound-toggle');
    btnSound.addEventListener('click', () => {
        state.alarmMuted = !state.alarmMuted;
        if (state.alarmMuted) {
            btnSound.innerHTML = `<i class="fa-solid fa-volume-xmark"></i>`;
            btnSound.className = 'header-icon-btn'; // remove glow
            stopAudioSiren();
        } else {
            btnSound.innerHTML = `<i class="fa-solid fa-volume-high"></i>`;
            btnSound.className = 'header-icon-btn glow-cyan';
        }
    });
    
    // 5. Manual panic buttons
    const btnPanic = document.getElementById('btn-panic');
    btnPanic.addEventListener('click', () => {
        if (state.threatActive) {
            deactivateThreatAlert();
            btnPanic.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> MANUAL PANIC`;
            btnPanic.className = 'header-action-btn';
        } else {
            btnPanic.innerHTML = `<i class="fa-solid fa-shield-halved"></i> STAND DOWN`;
            btnPanic.className = 'header-action-btn glow-red';
            activateThreatAlert(0.99);
        }
    });
    
    // 6. Webcam toggle controls
    document.getElementById('btn-start-stream').addEventListener('click', startSurveillanceFeed);
    document.getElementById('btn-stop-stream').addEventListener('click', stopSurveillanceFeed);
    
    // 7. Range thresholds slider controls
    const rangeSurv = document.getElementById('range-conf-surv');
    const lblSurv = document.getElementById('lbl-conf-surv');
    rangeSurv.addEventListener('input', (e) => {
        state.confSurveillance = parseFloat(e.target.value) / 100;
        lblSurv.innerText = `${e.target.value}%`;
    });
    
    const rangeUpload = document.getElementById('range-conf-upload');
    const lblUpload = document.getElementById('lbl-conf-upload');
    rangeUpload.addEventListener('input', (e) => {
        state.confUpload = parseFloat(e.target.value) / 100;
        lblUpload.innerText = `${e.target.value}%`;
    });
    
    // 8. Multiple camera switcher simulated grid
    document.querySelectorAll('.sub-feed-item').forEach(item => {
        item.addEventListener('click', () => {
            const camId = item.getAttribute('data-cam');
            const locName = item.getAttribute('data-location');
            
            // Toggle active thumbnails UI
            document.querySelectorAll('.sub-feed-item').forEach(c => c.classList.remove('active'));
            item.classList.add('active');
            
            state.activeCamera = camId;
            state.activeLocation = locName;
            
            // Update Active Camera Headers
            document.getElementById('active-cam-badge').innerText = `CAM 0${camId}`;
            document.getElementById('active-cam-location').innerText = `SURVEILLANCE UNIT - ${locName}`;
            
            if (camId !== '1') {
                // If switching away from webcam, disconnect actual video stream and show simulation loading
                stopSurveillanceFeed();
                
                const standbyPrompt = document.getElementById('standby-prompt');
                standbyPrompt.innerHTML = `
                    <i class="fa-solid fa-camera-rotate standby-icon"></i>
                    <h3>Simulation Unit - CAM 0${camId}</h3>
                    <p>Feeds from the ${locName} are simulated for training and testing.</p>
                    <button class="action-btn-primary glow-btn" id="btn-sim-alert">
                        <i class="fa-solid fa-triangle-exclamation"></i> Simulate Weapon Trigger
                    </button>
                `;
                
                // Simulated alert event
                document.getElementById('btn-sim-alert').addEventListener('click', () => {
                    activateThreatAlert(0.85 + Math.random() * 0.1);
                    setTimeout(deactivateThreatAlert, 4000);
                });
            } else {
                // Restore camera 1 webcam prompt
                const standbyPrompt = document.getElementById('standby-prompt');
                standbyPrompt.innerHTML = `
                    <i class="fa-solid fa-video-slash standby-icon"></i>
                    <h3>Camera Feed Inactive</h3>
                    <p>Select Camera 01 and activate feed to launch AI detection pipeline</p>
                    <button class="action-btn-primary glow-btn" id="btn-start-stream">
                        <i class="fa-solid fa-video"></i> Start AI Surveillance
                    </button>
                `;
                document.getElementById('btn-start-stream').addEventListener('click', startSurveillanceFeed);
            }
        });
    });
    
    // 9. File Uploader event handlers
    const dropzone = document.getElementById('upload-zone');
    const fileUploader = document.getElementById('file-uploader');
    
    dropzone.addEventListener('click', () => fileUploader.click());
    
    fileUploader.addEventListener('change', (e) => {
        if (e.target.files.length > 0) handleUploadSelect(e.target.files[0]);
    });
    
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
    });
    
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) handleUploadSelect(e.dataTransfer.files[0]);
    });
    
    document.getElementById('btn-submit-upload').addEventListener('click', processUploadedAsset);
    
    // 10. Table searching & filtering filters
    document.getElementById('log-search').addEventListener('input', renderLogsTable);
    document.getElementById('log-filter-class').addEventListener('change', renderLogsTable);
    
    document.getElementById('btn-clear-logs').addEventListener('click', () => {
        if (confirm("Are you sure you want to purge the security incident records?")) {
            state.logs = [];
            renderLogsTable();
        }
    });
    
    document.getElementById('btn-export-logs').addEventListener('click', () => {
        if (state.logs.length === 0) {
            alert("No incidents recorded. Nothing to export.");
            return;
        }
        
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Incident ID,Timestamp,Location,Class,Confidence,Threat Index,Status\n";
        
        state.logs.forEach(log => {
            csvContent += `"${log.id}","${log.time}","${log.location}","${log.class}","${log.confidence}","${log.index}","${log.status}"\n`;
        });
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `aegissurv_report_${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });
    
    // 11. Configurations Settings Panel logic
    document.getElementById('btn-save-settings').addEventListener('click', () => {
        state.audioType = document.getElementById('setting-audio-type').value;
        state.campusProfile = document.getElementById('setting-campus').value;
        state.alertCooldown = parseInt(document.getElementById('setting-alert-time').value) * 1000;
        state.soundAlarmEnabled = document.getElementById('chk-sound-enabled').checked;
        
        alert("Surveillance configurations applied successfully!");
    });
    
    document.getElementById('btn-recalibrate').addEventListener('click', () => {
        alert("Recalibrating camera matrix focal length... Lens calibration complete.");
    });
});
