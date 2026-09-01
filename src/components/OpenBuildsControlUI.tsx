'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
    Play, Pause, Square, Upload, RotateCcw, Home, Lock, Unlock, 
    Compass, Terminal, Code2, Plus, Trash2, Cpu, Zap, AlertOctagon, 
    CheckCircle2, RefreshCw, Settings, Sliders, LayoutDashboard, Layers, FileCode,
    ZoomIn, ZoomOut, Maximize2, Gauge, Activity, Download, Copy, Check, ShieldCheck, Sparkles, Key
} from 'lucide-react';
import DeviceRegisterWizard from './DeviceRegisterWizard';

interface Macro {
    id: string;
    name: string;
    code: string;
    color: string;
}

export default function OpenBuildsControlUI() {
    // Active Tab Navigation State
    const [activeTab, setActiveTab] = useState<'control' | 'gcode' | 'macros' | 'firmware' | 'settings'>('control');

    // Machine Connection & State
    const [connectedDevice, setConnectedDevice] = useState({
        deviceId: 'MGT-CNC-ESP32-001',
        machineName: 'Mill-Master Pro 3040',
        machineProfile: '3-Axis CNC Router',
        status: 'IDLE' // IDLE, RUNNING, PAUSED, ALARM
    });

    const [wizardOpen, setWizardOpen] = useState(false);

    // Form Input Registrasi Mesin & Firmware Generator State
    const [regForm, setRegForm] = useState({
        deviceId: 'MGT-CNC-ESP32-8F31',
        machineName: 'Mill-Master Pro 3040',
        machineProfile: '3-Axis CNC Router',
        category: 'Woodworking & MDF',
        controllerType: 'GRBL 1.1h',
        baudRate: 115200,
        stepX: 400,
        stepY: 400,
        stepZ: 800,
        wifiSsid: 'MGT_FACTORY_WIFI',
        wifiPassword: 'Password123',
        apiEndpoint: 'https://mgt-cnc.saas.internal/api'
    });

    const [deviceToken, setDeviceToken] = useState('MGT_SEC_4D47542D434E432D45535033');
    const [copied, setCopied] = useState(false);
    const [savedNotice, setSavedNotice] = useState(false);

    // Auto-generate Arduino IDE Code string dynamically from regForm inputs
    const generatedArduinoCode = `/*
 * MGT-CNC Smart Machine Firmware v1.0.0 (Auto-Generated)
 * -------------------------------------------------------------
 * Target Hardware : ESP32 / ESP32-S3 Board
 * Device ID       : ${regForm.deviceId}
 * Machine Name    : ${regForm.machineName}
 * Profile         : ${regForm.machineProfile} (${regForm.category})
 * Controller Type : ${regForm.controllerType} @ ${regForm.baudRate} baud
 * Generated At    : ${new Date().toISOString()}
 * -------------------------------------------------------------
 * PETUNJUK COMPILATION ARDUINO IDE:
 * 1. Buka Arduino IDE -> Install ESP32 Board Package.
 * 2. Select Board: "ESP32 Dev Module" / "ESP32S3 Dev Module".
 * 3. Pilih Port COM USB Controller ESP32 -> Klik Upload.
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <HardwareSerial.h>
#include <ArduinoJson.h>

// --- HARDWARE CONFIGURATION & IDENTIFICATION ---
const char* DEVICE_ID       = "${regForm.deviceId}";
const char* MACHINE_NAME    = "${regForm.machineName}";
const char* MACHINE_PROFILE = "${regForm.machineProfile}";
const char* DEVICE_TOKEN    = "${deviceToken}";
const char* API_BASE_URL    = "${regForm.apiEndpoint}";

// --- NETWORK CONFIGURATION ---
const char* WIFI_SSID     = "${regForm.wifiSsid}";
const char* WIFI_PASSWORD = "${regForm.wifiPassword}";

// --- MOTION CONTROLLER HARDWARE PINOUT (ESP32 UART2) ---
#define GRBL_RX_PIN 16
#define GRBL_TX_PIN 17
#define GRBL_BAUD   ${regForm.baudRate}
#define STATUS_LED  2

// --- STEPPER MOTOR RESOLUTION CALIBRATION ---
const float STEPS_PER_MM_X = ${regForm.stepX}.0;
const float STEPS_PER_MM_Y = ${regForm.stepY}.0;
const float STEPS_PER_MM_Z = ${regForm.stepZ}.0;

HardwareSerial SerialGrbl(2);
unsigned long lastHeartbeat = 0;
const unsigned long HEARTBEAT_INTERVAL = 10000; // 10 Detik

void setup() {
  Serial.begin(115200);
  SerialGrbl.begin(GRBL_BAUD, SERIAL_8N1, GRBL_RX_PIN, GRBL_TX_PIN);
  pinMode(STATUS_LED, OUTPUT);
  digitalWrite(STATUS_LED, LOW);

  Serial.println("\\n==========================================");
  Serial.println("   MGT-CNC SMART CONTROLLER FIRMWARE");
  Serial.print("   Device ID : "); Serial.println(DEVICE_ID);
  Serial.print("   Machine   : "); Serial.println(MACHINE_NAME);
  Serial.println("==========================================");

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to WiFi");
  
  int timeout = 0;
  while (WiFi.status() != WL_CONNECTED && timeout < 20) {
    delay(500);
    Serial.print(".");
    timeout++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\\n[WiFi] Connected! IP: " + WiFi.localIP().toString());
    digitalWrite(STATUS_LED, HIGH);
    registerDeviceWithCloud();
  } else {
    Serial.println("\\n[WiFi] Connection Failed. Running in Offline Proxy Mode.");
  }
}

void loop() {
  // Pass-through Serial Terminal proxy ke Controller GRBL
  while (Serial.available()) SerialGrbl.write(Serial.read());
  while (SerialGrbl.available()) Serial.write(SerialGrbl.read());

  // Cloud Telemetry Heartbeat ke Server SaaS MGT-CNC
  if (WiFi.status() == WL_CONNECTED && (millis() - lastHeartbeat > HEARTBEAT_INTERVAL)) {
    lastHeartbeat = millis();
    sendTelemetryHeartbeat();
  }
}

void registerDeviceWithCloud() {
  HTTPClient http;
  http.begin(String(API_BASE_URL) + "/device/register");
  http.addHeader("Content-Type", "application/json");

  StaticJsonDocument<256> doc;
  doc["deviceId"] = DEVICE_ID;
  doc["machineId"] = MACHINE_NAME;
  doc["deviceToken"] = DEVICE_TOKEN;
  doc["firmwareVersion"] = "1.0.0-ino";

  String jsonBody;
  serializeJson(doc, jsonBody);
  http.POST(jsonBody);
  http.end();
}

void sendTelemetryHeartbeat() {
  HTTPClient http;
  http.begin(String(API_BASE_URL) + "/device/heartbeat");
  http.addHeader("Content-Type", "application/json");

  StaticJsonDocument<256> doc;
  doc["deviceId"] = DEVICE_ID;
  doc["uptimeSeconds"] = millis() / 1000;
  doc["heapFreeBytes"] = ESP.getFreeHeap();
  doc["rssiDbm"] = WiFi.RSSI();

  String jsonBody;
  serializeJson(doc, jsonBody);
  http.POST(jsonBody);
  http.end();
}
`;

    // Machine Calibration & Settings State
    const [machineSettings, setMachineSettings] = useState({
        stepX: 400,
        stepY: 400,
        stepZ: 800,
        maxFeedX: 3000,
        maxFeedY: 3000,
        maxFeedZ: 1000,
        accelX: 100,
        accelY: 100,
        accelZ: 50,
        workAreaX: 300,
        workAreaY: 400,
        workAreaZ: 80,
        baudRate: 115200,
        controllerType: 'GRBL 1.1h'
    });

    // DRO Coordinates
    const [coords, setCoords] = useState({
        workX: 0.000,
        workY: 0.000,
        workZ: 0.000,
        machX: 0.000,
        machY: 0.000,
        machZ: 0.000
    });

    // Jog Settings
    const [stepDistance, setStepDistance] = useState<number>(10);
    const [jogFeed, setJogFeed] = useState<number>(1000);

    // G-Code File & Execution State
    const [gcodeFile, setGcodeFile] = useState<{ 
        name: string; 
        lines: string[];
        bounds: { minX: number; maxX: number; minY: number; maxY: number };
    } | null>(null);

    const [currentLineIndex, setCurrentLineIndex] = useState<number>(0);
    const [isRunning, setIsRunning] = useState<boolean>(false);
    const [isPaused, setIsPaused] = useState<boolean>(false);
    const [feedOverride, setFeedOverride] = useState<number>(100);

    // Canvas Zoom & Pan
    const [zoomLevel, setZoomLevel] = useState<number>(1.0);

    // Console Logs
    const [logs, setLogs] = useState<Array<{ text: string; type: 'cmd' | 'resp' | 'sys' | 'err' }>>([
        { text: 'MGT-CNC Smart Control Interface Initialized.', type: 'sys' },
        { text: 'Connected to Hardware Controller ESP32-S3 via WebSockets / GRBL 1.1h.', type: 'sys' },
        { text: 'Grbl 1.1h [\'$\' for help]', type: 'resp' }
    ]);
    const [commandInput, setCommandInput] = useState('');

    // Custom JavaScript Macros
    const [macros, setMacros] = useState<Macro[]>([
        {
            id: 'm1',
            name: 'Probe Z-Zero',
            code: `logMessage("Initiating Touch Plate Probe Z...");\nsendGcode("G91 G38.2 Z-25 F80");\nsendGcode("G92 Z15.00");\nsendGcode("G90 G0 Z25 F500");\nlogMessage("Z Zero Calibrated!");`,
            color: 'cyan'
        },
        {
            id: 'm2',
            name: 'Go Work Zero',
            code: `logMessage("Moving to G54 Work Zero...");\nsendGcode("G90 G0 Z10");\nsendGcode("G0 X0 Y0");\nsendGcode("G0 Z0");`,
            color: 'indigo'
        },
        {
            id: 'm3',
            name: 'Spindle 5000 RPM',
            code: `logMessage("Starting Spindle 5000 RPM...");\nsendGcode("M3 S5000");\ndelay(1000);\nlogMessage("Spindle ready.");`,
            color: 'emerald'
        },
        {
            id: 'm4',
            name: 'Laser Pulse Test',
            code: `logMessage("Laser 10% pulse test (500ms)...");\nsendGcode("M3 S100");\ndelay(500);\nsendGcode("M5");`,
            color: 'amber'
        }
    ]);

    const [editingMacro, setEditingMacro] = useState<Macro | null>(null);
    const [newMacroName, setNewMacroName] = useState('');
    const [newMacroCode, setNewMacroCode] = useState('');
    const [isMacroModalOpen, setIsMacroModalOpen] = useState(false);

    // Canvas Visualizer Ref & Console Terminal Ref
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const terminalScrollRef = useRef<HTMLDivElement | null>(null);

    // Add log entry and auto scroll
    const addLog = (text: string, type: 'cmd' | 'resp' | 'sys' | 'err' = 'sys') => {
        setLogs(prev => [...prev.slice(-200), { text, type }]);
    };

    // Auto scroll terminal log on update
    useEffect(() => {
        if (terminalScrollRef.current) {
            terminalScrollRef.current.scrollTop = terminalScrollRef.current.scrollHeight;
        }
    }, [logs]);

    // Feed Override Handler
    const changeFeedOverride = (newPct: number) => {
        const clampedPct = Math.min(200, Math.max(10, newPct));
        setFeedOverride(clampedPct);
        addLog(`[Feed Override] Set to ${clampedPct}%`, 'sys');
        addLog(`> Realtime Command: Feed Rate Override ${clampedPct}%`, 'cmd');
        addLog('ok', 'resp');
    };

    // Terminal command submit
    const handleSendCommand = (e: React.FormEvent) => {
        e.preventDefault();
        if (!commandInput.trim()) return;
        const cmd = commandInput.trim().toUpperCase();
        addLog(`> ${cmd}`, 'cmd');

        if (cmd === '$H') {
            addLog('Homing cycle initialized...', 'sys');
            setCoords({ workX: 0, workY: 0, workZ: 0, machX: 0, machY: 0, machZ: 0 });
            addLog('ok', 'resp');
        } else if (cmd === '$X') {
            setConnectedDevice(prev => ({ ...prev, status: 'IDLE' }));
            addLog('[Unlock] Machine alarm reset', 'sys');
            addLog('ok', 'resp');
        } else if (cmd.startsWith('G0') || cmd.startsWith('G1')) {
            const matchX = cmd.match(/X(-?\d+\.?\d*)/);
            const matchY = cmd.match(/Y(-?\d+\.?\d*)/);
            const matchZ = cmd.match(/Z(-?\d+\.?\d*)/);
            setCoords(prev => ({
                ...prev,
                workX: matchX ? parseFloat(matchX[1]) : prev.workX,
                workY: matchY ? parseFloat(matchY[1]) : prev.workY,
                workZ: matchZ ? parseFloat(matchZ[1]) : prev.workZ,
            }));
            addLog('ok', 'resp');
        } else {
            addLog('ok', 'resp');
        }
        setCommandInput('');
    };

    // Handle G-code file upload & auto-calculate bounding box
    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target?.result as string;
            const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0 && !l.startsWith(';'));
            
            let minX = 0, maxX = 0, minY = 0, maxY = 0;
            lines.forEach(line => {
                const mX = line.match(/X(-?\d+\.?\d*)/i);
                const mY = line.match(/Y(-?\d+\.?\d*)/i);
                if (mX) {
                    const vx = parseFloat(mX[1]);
                    if (vx < minX) minX = vx;
                    if (vx > maxX) maxX = vx;
                }
                if (mY) {
                    const vy = parseFloat(mY[1]);
                    if (vy < minY) minY = vy;
                    if (vy > maxY) maxY = vy;
                }
            });

            setGcodeFile({ 
                name: file.name, 
                lines,
                bounds: { minX, maxX, minY, maxY }
            });
            setCurrentLineIndex(0);
            setZoomLevel(1.0);
            addLog(`Loaded G-Code file: ${file.name} (${lines.length} lines)`, 'sys');
            addLog(`G-Code Work Bounds: X[${minX.toFixed(1)} to ${maxX.toFixed(1)}], Y[${minY.toFixed(1)} to ${maxY.toFixed(1)}]`, 'sys');
        };
        reader.readAsText(file);
    };

    // Dynamic Speed Execution Loop (Using Feed Override)
    useEffect(() => {
        let interval: any = null;
        if (isRunning && !isPaused && gcodeFile && currentLineIndex < gcodeFile.lines.length) {
            const delayMs = Math.max(20, Math.round(200 / (feedOverride / 100)));

            interval = setInterval(() => {
                setCurrentLineIndex(prev => {
                    const next = prev + 1;
                    if (next >= gcodeFile.lines.length) {
                        setIsRunning(false);
                        setConnectedDevice(d => ({ ...d, status: 'IDLE' }));
                        addLog(`Job Complete: ${gcodeFile.name}`, 'sys');
                        return prev;
                    }
                    const line = gcodeFile.lines[next];
                    if (line) {
                        const matchX = line.match(/X(-?\d+\.?\d*)/i);
                        const matchY = line.match(/Y(-?\d+\.?\d*)/i);
                        const matchZ = line.match(/Z(-?\d+\.?\d*)/i);
                        if (matchX || matchY || matchZ) {
                            setCoords(c => ({
                                ...c,
                                workX: matchX ? parseFloat(matchX[1]) : c.workX,
                                workY: matchY ? parseFloat(matchY[1]) : c.workY,
                                workZ: matchZ ? parseFloat(matchZ[1]) : c.workZ,
                            }));
                        }
                    }
                    return next;
                });
            }, delayMs);
        }
        return () => clearInterval(interval);
    }, [isRunning, isPaused, gcodeFile, currentLineIndex, feedOverride]);

    // Canvas 2D Toolpath Visualizer Render with Auto-Center and Auto-Scale
    useEffect(() => {
        if (activeTab !== 'control') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const width = canvas.clientWidth || 600;
        const height = canvas.clientHeight || 320;
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }

        ctx.fillStyle = '#090D16';
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = '#151D2A';
        ctx.lineWidth = 1;
        const gridSize = 30 * zoomLevel;
        for (let x = 0; x < width; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
        }
        for (let y = 0; y < height; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
        }

        let scale = 1.8 * zoomLevel;
        let offsetX = width / 2;
        let offsetY = height / 2;

        if (gcodeFile && gcodeFile.bounds) {
            const { minX, maxX, minY, maxY } = gcodeFile.bounds;
            const spanX = Math.max(10, maxX - minX);
            const spanY = Math.max(10, maxY - minY);
            
            const fitScaleX = (width * 0.75) / spanX;
            const fitScaleY = (height * 0.75) / spanY;
            scale = Math.min(fitScaleX, fitScaleY) * zoomLevel;

            const centerX = (minX + maxX) / 2;
            const centerY = (minY + maxY) / 2;
            offsetX = (width / 2) - (centerX * scale);
            offsetY = (height / 2) + (centerY * scale);
        }

        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(offsetX - 25, offsetY); ctx.lineTo(offsetX + 25, offsetY);
        ctx.moveTo(offsetX, offsetY - 25); ctx.lineTo(offsetX, offsetY + 25);
        ctx.stroke();

        ctx.fillStyle = '#64748B';
        ctx.font = '10px monospace';
        ctx.fillText('(0,0)', offsetX + 4, offsetY - 4);

        if (gcodeFile && gcodeFile.lines.length > 0) {
            ctx.strokeStyle = '#06B6D4';
            ctx.lineWidth = 1.5;
            ctx.beginPath();

            let currX = offsetX;
            let currY = offsetY;
            ctx.moveTo(currX, currY);

            gcodeFile.lines.forEach((line) => {
                const mX = line.match(/X(-?\d+\.?\d*)/i);
                const mY = line.match(/Y(-?\d+\.?\d*)/i);
                if (mX) currX = offsetX + (parseFloat(mX[1]) * scale);
                if (mY) currY = offsetY - (parseFloat(mY[1]) * scale);
                ctx.lineTo(currX, currY);
            });
            ctx.stroke();

            const toolCanvasX = offsetX + (coords.workX * scale);
            const toolCanvasY = offsetY - (coords.workY * scale);

            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.arc(toolCanvasX, toolCanvasY, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.stroke();
        } else {
            const toolCanvasX = offsetX + (coords.workX * scale);
            const toolCanvasY = offsetY - (coords.workY * scale);
            ctx.fillStyle = '#06B6D4';
            ctx.beginPath();
            ctx.arc(toolCanvasX, toolCanvasY, 6, 0, Math.PI * 2);
            ctx.fill();
        }
    }, [gcodeFile, coords, activeTab, zoomLevel]);

    // Execute Custom JavaScript Macro
    const executeMacro = (macro: Macro) => {
        addLog(`[Macro Exec] Running: ${macro.name}`, 'sys');
        try {
            const sendGcode = (cmd: string) => {
                addLog(`> ${cmd}`, 'cmd');
                addLog('ok', 'resp');
            };
            const logMessage = (msg: string) => {
                addLog(`[JS Macro] ${msg}`, 'sys');
            };
            const delay = (ms: number) => {
                addLog(`[JS Macro] Delaying ${ms}ms`, 'sys');
            };
            const getCoords = () => coords;

            const runSandbox = new Function('sendGcode', 'logMessage', 'delay', 'getCoords', macro.code);
            runSandbox(sendGcode, logMessage, delay, getCoords);
        } catch (err: any) {
            addLog(`[JS Macro Error] ${err.message}`, 'err');
        }
    };

    // Jog Helper
    const jog = (axis: 'X' | 'Y' | 'Z', direction: '+' | '-') => {
        const val = direction === '+' ? stepDistance : -stepDistance;
        const gcode = `$J=G91 ${axis}${val} F${jogFeed}`;
        addLog(`> ${gcode}`, 'cmd');
        setCoords(prev => ({
            ...prev,
            workX: axis === 'X' ? prev.workX + val : prev.workX,
            workY: axis === 'Y' ? prev.workY + val : prev.workY,
            workZ: axis === 'Z' ? prev.workZ + val : prev.workZ,
        }));
        addLog('ok', 'resp');
    };

    // Save Macro
    const handleSaveMacro = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMacroName.trim()) return;
        if (editingMacro) {
            setMacros(prev => prev.map(m => m.id === editingMacro.id ? { ...m, name: newMacroName, code: newMacroCode } : m));
        } else {
            const newM: Macro = {
                id: `m_${Date.now()}`,
                name: newMacroName,
                code: newMacroCode,
                color: 'cyan'
            };
            setMacros(prev => [...prev, newM]);
        }
        setIsMacroModalOpen(false);
        setEditingMacro(null);
        setNewMacroName('');
        setNewMacroCode('');
    };

    // Copy Arduino Code to Clipboard
    const copyArduinoCode = () => {
        navigator.clipboard.writeText(generatedArduinoCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // Download .INO File
    const downloadInoFile = () => {
        const element = document.createElement('a');
        const file = new Blob([generatedArduinoCode], { type: 'text/plain' });
        element.href = URL.createObjectURL(file);
        element.download = `mgt_cnc_${regForm.deviceId.toLowerCase().replace(/[^a-z0-9]/g, '_')}.ino`;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
    };

    // Submit Registration & Connect Machine
    const handleRegisterSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setConnectedDevice({
            deviceId: regForm.deviceId,
            machineName: regForm.machineName,
            machineProfile: regForm.machineProfile,
            status: 'IDLE'
        });
        setSavedNotice(true);
        addLog(`Machine registered & connected: ${regForm.deviceId} (${regForm.machineName})`, 'sys');
        setTimeout(() => setSavedNotice(false), 3000);
    };

    return (
        <div className="min-h-screen max-h-screen overflow-hidden bg-[#0B0F19] text-slate-100 flex flex-col font-sans select-none">
            
            {/* Main Branding Header - MGT-CNC CONTROL */}
            <header className="bg-[#121824] border-b border-slate-800 px-6 py-2.5 flex flex-wrap justify-between items-center gap-4 shrink-0">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2.5">
                        <Cpu className="w-7 h-7 text-cyan-400" />
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-extrabold text-lg tracking-wider text-slate-100">MGT-CNC CONTROL</span>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 font-mono uppercase">Pro SaaS</span>
                            </div>
                        </div>
                    </div>

                    <div className="hidden xl:flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1 rounded-lg text-xs">
                        <span className="text-slate-400">Connected Unit:</span>
                        <span className="font-mono text-cyan-300 font-bold">{connectedDevice.deviceId}</span>
                        <span className="text-slate-500">({connectedDevice.machineName})</span>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setActiveTab('firmware')}
                        className="px-3 py-1.5 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-extrabold text-xs rounded-lg flex items-center gap-1.5 transition-all shadow-md shadow-cyan-500/20"
                    >
                        <Zap className="w-3.5 h-3.5" /> Registrasi Mesin & Firmware (.INO)
                    </button>

                    <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1 rounded-lg">
                        <span className={`w-2.5 h-2.5 rounded-full ${connectedDevice.status === 'RUNNING' ? 'bg-indigo-400 animate-pulse' : connectedDevice.status === 'ALARM' ? 'bg-rose-500 animate-ping' : 'bg-emerald-400'}`}></span>
                        <span className="text-xs font-mono font-bold uppercase tracking-wider">{connectedDevice.status}</span>
                    </div>

                    <button
                        onClick={() => {
                            setConnectedDevice(d => ({ ...d, status: 'ALARM' }));
                            setIsRunning(false);
                            addLog('!!! EMERGENCY STOP ACTIVATED !!!', 'err');
                        }}
                        className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs tracking-wider rounded-lg shadow-lg shadow-rose-600/30 flex items-center gap-1.5 uppercase transition-all"
                    >
                        <AlertOctagon className="w-4 h-4" /> E-STOP
                    </button>
                </div>
            </header>

            {/* Sub Navigation Bar - Dedicated Menu Items for MGT-CNC */}
            <nav className="bg-[#0E1420] border-b border-slate-800 px-6 py-1.5 flex flex-wrap justify-between items-center gap-2 text-xs font-semibold shrink-0">
                <div className="flex items-center gap-1">
                    <button
                        onClick={() => setActiveTab('control')}
                        className={`px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all ${activeTab === 'control' ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
                    >
                        <Compass className="w-4 h-4" /> Control & Jogging
                    </button>
                    <button
                        onClick={() => setActiveTab('gcode')}
                        className={`px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all ${activeTab === 'gcode' ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
                    >
                        <FileCode className="w-4 h-4" /> G-Code Editor & Preview
                    </button>
                    <button
                        onClick={() => setActiveTab('macros')}
                        className={`px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all ${activeTab === 'macros' ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
                    >
                        <Code2 className="w-4 h-4" /> JavaScript Macros ({macros.length})
                    </button>

                    {/* DEDICATED MACHINE REGISTRATION & AUTO-FIRMWARE GENERATOR TAB */}
                    <button
                        onClick={() => setActiveTab('firmware')}
                        className={`px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all ${activeTab === 'firmware' ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-slate-950 font-extrabold shadow-md shadow-cyan-500/20' : 'text-cyan-400 hover:bg-slate-800/80 border border-cyan-500/30'}`}
                    >
                        <Zap className="w-4 h-4 text-cyan-300" /> ⚡ Registrasi Mesin & Firmware (.INO)
                    </button>

                    <button
                        onClick={() => setActiveTab('settings')}
                        className={`px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all ${activeTab === 'settings' ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
                    >
                        <Sliders className="w-4 h-4" /> Calibration & Settings
                    </button>
                </div>

                <div className="flex items-center gap-3">
                    <a
                        href="/dashboard"
                        className="px-3 py-1 text-slate-400 hover:text-cyan-300 flex items-center gap-1.5 transition-colors border border-slate-800 rounded-lg bg-slate-900/50 text-[11px]"
                    >
                        <LayoutDashboard className="w-3.5 h-3.5 text-cyan-400" /> Segmen B: IoT Dashboard &rarr;
                    </a>
                </div>
            </nav>

            {/* TAB CONTENT 1: CONTROL & JOGGING */}
            {activeTab === 'control' && (
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 overflow-hidden">
                    <div className="lg:col-span-7 flex flex-col gap-3 h-full overflow-hidden">
                        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 flex flex-wrap justify-between items-center gap-2 shrink-0">
                            <div className="flex items-center gap-2">
                                <label className="px-3.5 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-lg cursor-pointer flex items-center gap-2 transition-all shadow-md shadow-cyan-500/20">
                                    <Upload className="w-4 h-4" /> Buka File G-Code
                                    <input type="file" accept=".gcode,.nc,.tap,.txt" onChange={handleFileUpload} className="hidden" />
                                </label>
                                {gcodeFile && (
                                    <span className="text-xs font-mono text-slate-300 bg-slate-900 border border-slate-800 px-3 py-1 rounded-lg truncate max-w-[180px]">
                                        {gcodeFile.name}
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                {!isRunning ? (
                                    <button
                                        disabled={!gcodeFile}
                                        onClick={() => {
                                            if (!gcodeFile) return;
                                            setIsRunning(true);
                                            setIsPaused(false);
                                            setConnectedDevice(d => ({ ...d, status: 'RUNNING' }));
                                            addLog(`Starting Job: ${gcodeFile.name}`, 'sys');
                                        }}
                                        className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs rounded-lg flex items-center gap-1.5 shadow-md shadow-emerald-500/20 uppercase transition-all"
                                    >
                                        <Play className="w-4 h-4 fill-slate-950" /> Run Job
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => {
                                            setIsPaused(!isPaused);
                                            setConnectedDevice(d => ({ ...d, status: !isPaused ? 'PAUSED' : 'RUNNING' }));
                                            addLog(isPaused ? 'Job Resumed' : 'Job Paused', 'sys');
                                        }}
                                        className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1.5 uppercase transition-all"
                                    >
                                        <Pause className="w-4 h-4 fill-slate-950" /> {isPaused ? 'Resume' : 'Pause'}
                                    </button>
                                )}

                                <button
                                    disabled={!isRunning && !isPaused}
                                    onClick={() => {
                                        setIsRunning(false);
                                        setIsPaused(false);
                                        setConnectedDevice(d => ({ ...d, status: 'IDLE' }));
                                        addLog('Job Aborted by Operator.', 'err');
                                    }}
                                    className="px-3.5 py-1.5 bg-slate-800 hover:bg-rose-950 text-rose-400 disabled:opacity-50 border border-slate-700 hover:border-rose-800 font-bold text-xs rounded-lg flex items-center gap-1.5 uppercase transition-all"
                                >
                                    <Square className="w-4 h-4 fill-rose-400" /> Abort
                                </button>
                            </div>
                        </div>

                        {gcodeFile && (
                            <div className="bg-slate-950 border border-cyan-500/30 rounded-xl p-2.5 px-4 flex items-center justify-between shrink-0">
                                <div className="flex items-center gap-3">
                                    <div className={`p-1.5 rounded-lg ${isRunning ? 'bg-indigo-500/20 text-indigo-400 animate-pulse' : 'bg-slate-800 text-slate-400'}`}>
                                        <Activity className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
                                            <span>Progression: <span className="font-mono text-cyan-400">{Math.round((currentLineIndex / gcodeFile.lines.length) * 100)}%</span></span>
                                            <span className="text-slate-500">|</span>
                                            <span className="text-slate-400 font-mono text-[11px]">Line {currentLineIndex + 1} / {gcodeFile.lines.length}</span>
                                        </div>
                                        <p className="text-[11px] font-mono text-cyan-300/80 truncate max-w-[280px]">
                                            {gcodeFile.lines[currentLineIndex] || 'G-Code Ready'}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                                        Speed: {feedOverride}%
                                    </span>
                                </div>
                            </div>
                        )}

                        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 flex flex-col flex-1 relative overflow-hidden">
                            <div className="flex justify-between items-center mb-1.5 shrink-0">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                    <Compass className="w-3.5 h-3.5 text-cyan-400" /> 2D Toolpath Visualizer Preview
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <button onClick={() => setZoomLevel(z => Math.max(0.5, z - 0.25))} className="p-1 bg-slate-900 hover:bg-slate-800 rounded text-slate-300">
                                        <ZoomOut className="w-3.5 h-3.5" />
                                    </button>
                                    <span className="text-[10px] font-mono text-slate-400 w-10 text-center">{Math.round(zoomLevel * 100)}%</span>
                                    <button onClick={() => setZoomLevel(z => Math.min(3.0, z + 0.25))} className="p-1 bg-slate-900 hover:bg-slate-800 rounded text-slate-300">
                                        <ZoomIn className="w-3.5 h-3.5" />
                                    </button>
                                    <button onClick={() => setZoomLevel(1.0)} className="p-1 bg-slate-900 hover:bg-slate-800 rounded text-cyan-400 ml-1">
                                        <Maximize2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>

                            <div className="flex-1 w-full relative min-h-[220px]">
                                <canvas
                                    ref={canvasRef}
                                    className="w-full h-full absolute inset-0 rounded-lg bg-[#090D16] border border-slate-900"
                                />
                            </div>

                            <div className="mt-2.5 bg-slate-950 p-2 rounded-lg border border-slate-800/80 flex flex-wrap justify-between items-center gap-2 shrink-0">
                                <div className="flex items-center gap-2">
                                    <Gauge className="w-4 h-4 text-cyan-400" />
                                    <span className="text-xs font-bold text-slate-300">Feed Override: <span className="font-mono text-cyan-400">{feedOverride}%</span></span>
                                </div>

                                <div className="flex items-center gap-1">
                                    <button
                                        onClick={() => changeFeedOverride(feedOverride - 10)}
                                        className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold rounded"
                                    >
                                        -10%
                                    </button>
                                    {[50, 100, 150, 200].map(pct => (
                                        <button
                                            key={pct}
                                            onClick={() => changeFeedOverride(pct)}
                                            className={`px-2 py-1 rounded text-xs font-mono font-bold transition-all ${feedOverride === pct ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                                        >
                                            {pct}%
                                        </button>
                                    ))}
                                    <button
                                        onClick={() => changeFeedOverride(feedOverride + 10)}
                                        className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold rounded"
                                    >
                                        +10%
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 flex flex-col h-44 shrink-0">
                            <div className="flex justify-between items-center mb-1 text-xs font-bold text-slate-400 uppercase tracking-wider shrink-0">
                                <span className="flex items-center gap-1.5"><Terminal className="w-3.5 h-3.5 text-cyan-400" /> Serial Console Terminal</span>
                                <button onClick={() => setLogs([])} className="hover:text-slate-200 text-[11px]">Clear</button>
                            </div>

                            <div 
                                ref={terminalScrollRef}
                                className="flex-1 bg-[#090D16] border border-slate-900 rounded-lg p-2.5 font-mono text-[11px] overflow-y-auto space-y-1"
                            >
                                {logs.map((log, i) => (
                                    <div
                                        key={i}
                                        className={`${log.type === 'cmd' ? 'text-cyan-300 font-semibold' :
                                            log.type === 'resp' ? 'text-emerald-400' :
                                                log.type === 'err' ? 'text-rose-400 font-bold' : 'text-slate-400'}`}
                                    >
                                        {log.text}
                                    </div>
                                ))}
                            </div>

                            <form onSubmit={handleSendCommand} className="mt-1.5 flex gap-2 shrink-0">
                                <input
                                    type="text"
                                    placeholder="Ketik perintah GRBL (mis. $H, $X, G0 X0 Y0, M3 S1000)..."
                                    value={commandInput}
                                    onChange={e => setCommandInput(e.target.value)}
                                    className="flex-1 bg-[#090D16] border border-slate-800 rounded-lg px-3 py-1 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-500"
                                />
                                <button type="submit" className="px-3.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-lg border border-slate-700">
                                    Send
                                </button>
                            </form>
                        </div>
                    </div>

                    <div className="lg:col-span-5 flex flex-col gap-3 h-full overflow-y-auto pr-1">
                        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 shrink-0">
                            <div className="flex justify-between items-center mb-2.5">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Digital Read Out (DRO)</span>
                                <div className="flex gap-2">
                                    <button onClick={() => addLog('> $H (Homing)', 'cmd')} className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-slate-700 text-xs font-bold rounded flex items-center gap-1">
                                        <Home className="w-3.5 h-3.5" /> $H Home
                                    </button>
                                    <button onClick={() => addLog('> $X (Unlock)', 'cmd')} className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 text-xs font-bold rounded flex items-center gap-1">
                                        <Unlock className="w-3.5 h-3.5" /> $X Unlock
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2 font-mono">
                                <div className="bg-[#090D16] border border-slate-900 rounded-lg p-2 flex justify-between items-center">
                                    <span className="text-cyan-400 font-extrabold text-base w-8">X</span>
                                    <div className="text-right">
                                        <div className="text-xl font-extrabold text-slate-100 tracking-tight">{coords.workX.toFixed(3)} <span className="text-xs text-slate-500">mm</span></div>
                                    </div>
                                    <button onClick={() => setCoords(c => ({ ...c, workX: 0 }))} className="px-2 py-1 bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-slate-300 text-[11px] font-bold rounded border border-slate-700">
                                        Zero X
                                    </button>
                                </div>

                                <div className="bg-[#090D16] border border-slate-900 rounded-lg p-2 flex justify-between items-center">
                                    <span className="text-emerald-400 font-extrabold text-base w-8">Y</span>
                                    <div className="text-right">
                                        <div className="text-2xl font-extrabold text-slate-100 tracking-tight">{coords.workY.toFixed(3)} <span className="text-xs text-slate-500">mm</span></div>
                                    </div>
                                    <button onClick={() => setCoords(c => ({ ...c, workY: 0 }))} className="px-2 py-1 bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-300 text-[11px] font-bold rounded border border-slate-700">
                                        Zero Y
                                    </button>
                                </div>

                                <div className="bg-[#090D16] border border-slate-900 rounded-lg p-2 flex justify-between items-center">
                                    <span className="text-amber-400 font-extrabold text-base w-8">Z</span>
                                    <div className="text-right">
                                        <div className="text-xl font-extrabold text-slate-100 tracking-tight">{coords.workZ.toFixed(3)} <span className="text-xs text-slate-500">mm</span></div>
                                    </div>
                                    <button onClick={() => setCoords(c => ({ ...c, workZ: 0 }))} className="px-2 py-1 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-300 text-[11px] font-bold rounded border border-slate-700">
                                        Zero Z
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 shrink-0">
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Jog Control Pad</div>

                            <div className="flex justify-between items-center bg-slate-950 p-1.5 rounded-lg border border-slate-800 mb-3">
                                <span className="text-[11px] text-slate-400 font-semibold">Step (mm):</span>
                                <div className="flex gap-1">
                                    {[0.1, 1, 10, 100].map(dist => (
                                        <button
                                            key={dist}
                                            onClick={() => setStepDistance(dist)}
                                            className={`px-2 py-0.5 rounded text-xs font-mono font-bold transition-all ${stepDistance === dist ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                                        >
                                            {dist}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2 max-w-[220px] mx-auto">
                                <div></div>
                                <button onClick={() => jog('Y', '+')} className="py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-400 font-extrabold rounded-lg text-sm">Y+</button>
                                <div></div>

                                <button onClick={() => jog('X', '-')} className="py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-400 font-extrabold rounded-lg text-sm">X-</button>
                                <button onClick={() => setCoords(c => ({ ...c, workX: 0, workY: 0, workZ: 0 }))} className="py-2.5 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold rounded-lg text-xs">XY 0</button>
                                <button onClick={() => jog('X', '+')} className="py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-400 font-extrabold rounded-lg text-sm">X+</button>

                                <div></div>
                                <button onClick={() => jog('Y', '-')} className="py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-400 font-extrabold rounded-lg text-sm">Y-</button>
                                <div></div>
                            </div>

                            <div className="flex gap-2 mt-3 pt-2 border-t border-slate-800">
                                <button onClick={() => jog('Z', '+')} className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 font-extrabold rounded-lg text-xs">
                                    Z+ Up ({stepDistance}mm)
                                </button>
                                <button onClick={() => jog('Z', '-')} className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 font-extrabold rounded-lg text-xs">
                                    Z- Down ({stepDistance}mm)
                                </button>
                            </div>
                        </div>

                        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 flex-1 flex flex-col min-h-[160px]">
                            <div className="flex justify-between items-center mb-2 shrink-0">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                    <Code2 className="w-3.5 h-3.5 text-cyan-400" /> Custom JavaScript Macros
                                </span>
                                <button
                                    onClick={() => {
                                        setEditingMacro(null);
                                        setNewMacroName('');
                                        setNewMacroCode('// Tulis script macro JavaScript Anda:\nsendGcode("G90 G0 X10 Y10");\nlogMessage("Macro executed successfully!");');
                                        setIsMacroModalOpen(true);
                                    }}
                                    className="px-2 py-0.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[11px] rounded flex items-center gap-1 shadow-md shadow-cyan-500/20"
                                >
                                    <Plus className="w-3 h-3" /> Add Macro
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2 flex-1 overflow-y-auto">
                                {macros.map(m => (
                                    <div
                                        key={m.id}
                                        className="bg-[#090D16] border border-slate-800 hover:border-slate-700 rounded-lg p-2 flex flex-col justify-between"
                                    >
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="font-bold text-[11px] text-slate-200 truncate">{m.name}</span>
                                            <button
                                                onClick={() => setMacros(prev => prev.filter(x => x.id !== m.id))}
                                                className="text-slate-500 hover:text-rose-400 ml-1"
                                            >
                                                <Trash2 className="w-3 h-3" />
                                            </button>
                                        </div>
                                        <button
                                            onClick={() => executeMacro(m)}
                                            className="w-full py-1 bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-cyan-300 font-mono font-bold text-[10px] rounded transition-all flex items-center justify-center gap-1 border border-slate-700 mt-1"
                                        >
                                            <Play className="w-3 h-3" /> Run Macro
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB CONTENT 4: DEDICATED MACHINE REGISTRATION & AUTO-FIRMWARE GENERATOR WORKSPACE */}
            {activeTab === 'firmware' && (
                <div className="flex-1 p-4 overflow-y-auto">
                    <div className="max-w-7xl mx-auto space-y-4">
                        
                        {/* Header Banner */}
                        <div className="bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border border-cyan-500/30 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div className="flex items-center gap-4">
                                <div className="p-3.5 bg-cyan-500/20 text-cyan-400 rounded-xl border border-cyan-500/30">
                                    <Cpu className="w-7 h-7" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-extrabold text-slate-100 flex items-center gap-2">
                                        Form Registrasi Mesin & Live Firmware Generator (.INO)
                                    </h2>
                                    <p className="text-xs text-slate-400">
                                        Konfigurasi identitas unik mesin CNC, spesifikasi motor, dan secara otomatis generate kode C++/Arduino IDE yang konsisten tanpa edit manual.
                                    </p>
                                </div>
                            </div>

                            {savedNotice && (
                                <div className="px-4 py-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold flex items-center gap-2 animate-bounce">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Mesin Berhasil Terhubung & Didaftarkan!
                                </div>
                            )}
                        </div>

                        {/* 2-Column Main Workspace */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                            
                            {/* Left Column: Form Input Specs (5 Cols) */}
                            <div className="lg:col-span-5 bg-[#121824] border border-slate-800 rounded-2xl p-5 space-y-4">
                                <h3 className="text-xs font-extrabold text-cyan-400 uppercase tracking-wider flex items-center gap-2 pb-2 border-b border-slate-800">
                                    <Settings className="w-4 h-4" /> 1. Parameter Identitas & Spesifikasi Mesin
                                </h3>

                                <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs">
                                    <div>
                                        <div className="flex justify-between items-center mb-1">
                                            <label className="font-semibold text-slate-300">Device ID (Unique Hardware ID)</label>
                                            <button
                                                type="button"
                                                onClick={() => setRegForm({ ...regForm, deviceId: `MGT-CNC-ESP32-${Math.floor(1000 + Math.random() * 9000)}` })}
                                                className="text-[10px] text-cyan-400 hover:underline flex items-center gap-1"
                                            >
                                                <RefreshCw className="w-2.5 h-2.5" /> Randomize ID
                                            </button>
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            value={regForm.deviceId}
                                            onChange={e => setRegForm({ ...regForm, deviceId: e.target.value })}
                                            className="w-full bg-[#090D16] border border-slate-800 rounded-lg px-3 py-2 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block font-semibold text-slate-300 mb-1">Nama Mesin</label>
                                        <input
                                            type="text"
                                            required
                                            value={regForm.machineName}
                                            onChange={e => setRegForm({ ...regForm, machineName: e.target.value })}
                                            className="w-full bg-[#090D16] border border-slate-800 rounded-lg px-3 py-2 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Profil Kinematis</label>
                                            <select
                                                value={regForm.machineProfile}
                                                onChange={e => setRegForm({ ...regForm, machineProfile: e.target.value })}
                                                className="w-full bg-[#090D16] border border-slate-800 rounded-lg px-2 py-2 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                                            >
                                                <option value="3-Axis CNC Router">3-Axis CNC Router</option>
                                                <option value="Laser Engraver 40W">Laser Engraver 40W</option>
                                                <option value="Plasma Cutter CNC">Plasma Cutter CNC</option>
                                                <option value="PCB Precision Milling">PCB Precision Milling</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Kategori Workload</label>
                                            <select
                                                value={regForm.category}
                                                onChange={e => setRegForm({ ...regForm, category: e.target.value })}
                                                className="w-full bg-[#090D16] border border-slate-800 rounded-lg px-2 py-2 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                                            >
                                                <option value="Woodworking & MDF">Woodworking & MDF</option>
                                                <option value="PCB Electronics">PCB Electronics</option>
                                                <option value="Metalwork">Metalwork (Aluminum)</option>
                                                <option value="Prototyping & Acrylic">Prototyping & Acrylic</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Baud Rate</label>
                                            <select
                                                value={regForm.baudRate}
                                                onChange={e => setRegForm({ ...regForm, baudRate: Number(e.target.value) })}
                                                className="w-full bg-[#090D16] border border-slate-800 rounded-lg px-2 py-2 text-slate-200 text-xs font-mono"
                                            >
                                                <option value={115200}>115200 Baud</option>
                                                <option value={250000}>250000 Baud</option>
                                                <option value={57600}>57600 Baud</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Controller Type</label>
                                            <select
                                                value={regForm.controllerType}
                                                onChange={e => setRegForm({ ...regForm, controllerType: e.target.value })}
                                                className="w-full bg-[#090D16] border border-slate-800 rounded-lg px-2 py-2 text-slate-200 text-xs font-mono"
                                            >
                                                <option value="GRBL 1.1h">GRBL 1.1h</option>
                                                <option value="GrblHAL (32-bit)">GrblHAL (32-bit)</option>
                                                <option value="FluidNC">FluidNC</option>
                                            </select>
                                        </div>
                                    </div>

                                    {/* Resolution Settings */}
                                    <div className="bg-[#090D16] p-3 rounded-xl border border-slate-800/80 space-y-2">
                                        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Resolusi Motor Stepper (Steps / mm)</label>
                                        <div className="grid grid-cols-3 gap-2">
                                            <div>
                                                <span className="text-[10px] text-cyan-400 block mb-0.5">X Axis</span>
                                                <input
                                                    type="number"
                                                    value={regForm.stepX}
                                                    onChange={e => setRegForm({ ...regForm, stepX: Number(e.target.value) })}
                                                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                                                />
                                            </div>
                                            <div>
                                                <span className="text-[10px] text-emerald-400 block mb-0.5">Y Axis</span>
                                                <input
                                                    type="number"
                                                    value={regForm.stepY}
                                                    onChange={e => setRegForm({ ...regForm, stepY: Number(e.target.value) })}
                                                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                                                />
                                            </div>
                                            <div>
                                                <span className="text-[10px] text-amber-400 block mb-0.5">Z Axis</span>
                                                <input
                                                    type="number"
                                                    value={regForm.stepZ}
                                                    onChange={e => setRegForm({ ...regForm, stepZ: Number(e.target.value) })}
                                                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Network WiFi Credentials */}
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">WiFi SSID</label>
                                            <input
                                                type="text"
                                                value={regForm.wifiSsid}
                                                onChange={e => setRegForm({ ...regForm, wifiSsid: e.target.value })}
                                                className="w-full bg-[#090D16] border border-slate-800 rounded-lg px-3 py-1.5 text-slate-200 text-xs"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">WiFi Password</label>
                                            <input
                                                type="password"
                                                value={regForm.wifiPassword}
                                                onChange={e => setRegForm({ ...regForm, wifiPassword: e.target.value })}
                                                className="w-full bg-[#090D16] border border-slate-800 rounded-lg px-3 py-1.5 text-slate-200 text-xs"
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg shadow-cyan-500/20 transition-all uppercase tracking-wider flex items-center justify-center gap-2"
                                    >
                                        <CheckCircle2 className="w-4 h-4" /> Simpan & Hubungkan Mesin
                                    </button>
                                </form>
                            </div>

                            {/* Right Column: Live Output Firmware Arduino IDE (.INO) Code Terminal (7 Cols) */}
                            <div className="lg:col-span-7 bg-[#121824] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-3">
                                <div>
                                    <div className="flex flex-wrap justify-between items-center mb-3 gap-2">
                                        <h3 className="text-xs font-extrabold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                                            <FileCode className="w-4 h-4" /> 2. Real-Time Generated Arduino IDE Firmware (.INO)
                                        </h3>
                                        
                                        <div className="flex gap-2">
                                            <button
                                                onClick={copyArduinoCode}
                                                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-all"
                                            >
                                                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                                {copied ? 'Terkopi!' : 'Salin Kode'}
                                            </button>

                                            <button
                                                onClick={downloadInoFile}
                                                className="px-4 py-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-md shadow-cyan-500/20 transition-all"
                                            >
                                                <Download className="w-3.5 h-3.5" /> Download .INO
                                            </button>
                                        </div>
                                    </div>

                                    {/* Security Token Status Info */}
                                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 mb-3 flex items-center justify-between text-xs font-mono">
                                        <span className="text-slate-400 flex items-center gap-1.5">
                                            <ShieldCheck className="w-4 h-4 text-emerald-400" /> Auth Token:
                                        </span>
                                        <span className="text-emerald-300 font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                                            {deviceToken}
                                        </span>
                                    </div>

                                    {/* Code Editor Container */}
                                    <div className="bg-[#090D16] border border-slate-900 rounded-xl p-4 font-mono text-[11px] text-cyan-300 max-h-[380px] overflow-y-auto leading-relaxed">
                                        <pre className="whitespace-pre-wrap">{generatedArduinoCode}</pre>
                                    </div>
                                </div>

                                <div className="text-[11px] text-slate-500 bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center gap-2">
                                    <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
                                    <span>Kode di atas dapat langsung disalin ke Arduino IDE tanpa perlu edit manual. Seluruh Device ID dan konfigurasi baudrate sudah terintegrasi secara persis.</span>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            )}

            {/* TAB CONTENT 5: MACHINE SETTINGS & CALIBRATION */}
            {activeTab === 'settings' && (
                <div className="flex-1 p-4 flex flex-col gap-3 overflow-y-auto">
                    <div className="bg-[#121824] border border-slate-800 rounded-xl p-5 max-w-4xl mx-auto w-full space-y-4">
                        <div>
                            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                                <Sliders className="w-5 h-5 text-cyan-400" /> Machine Calibration & Motor Settings
                            </h2>
                            <p className="text-xs text-slate-400">Konfigurasi resolusi stepper motor (steps/mm), batas area kerja, dan kecepatan maksimum sumbu.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div className="bg-[#090D16] p-3.5 rounded-xl border border-slate-800">
                                <label className="block text-xs font-bold text-cyan-400 uppercase mb-1.5">Sumbu X (Steps/mm)</label>
                                <input
                                    type="number"
                                    value={machineSettings.stepX}
                                    onChange={e => setMachineSettings({ ...machineSettings, stepX: Number(e.target.value) })}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100"
                                />
                            </div>

                            <div className="bg-[#090D16] p-3.5 rounded-xl border border-slate-800">
                                <label className="block text-xs font-bold text-emerald-400 uppercase mb-1.5">Sumbu Y (Steps/mm)</label>
                                <input
                                    type="number"
                                    value={machineSettings.stepY}
                                    onChange={e => setMachineSettings({ ...machineSettings, stepY: Number(e.target.value) })}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100"
                                />
                            </div>

                            <div className="bg-[#090D16] p-3.5 rounded-xl border border-slate-800">
                                <label className="block text-xs font-bold text-amber-400 uppercase mb-1.5">Sumbu Z (Steps/mm)</label>
                                <input
                                    type="number"
                                    value={machineSettings.stepZ}
                                    onChange={e => setMachineSettings({ ...machineSettings, stepZ: Number(e.target.value) })}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                            <button
                                onClick={() => addLog('Settings saved to EEPROM ($$)', 'sys')}
                                className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-lg shadow-md shadow-cyan-500/20"
                            >
                                Simpan Parameter ke EEPROM ($$)
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Add / Edit Custom JavaScript Macro */}
            {isMacroModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 text-slate-100 space-y-4">
                        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                            <h3 className="text-base font-bold flex items-center gap-2 text-cyan-400">
                                <Code2 className="w-5 h-5" /> Editor Macro JavaScript MGT-CNC
                            </h3>
                            <button onClick={() => setIsMacroModalOpen(false)} className="text-slate-400 hover:text-slate-200">✕</button>
                        </div>

                        <form onSubmit={handleSaveMacro} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Nama Tombol Macro</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="mis. Auto Z-Probe Tool"
                                    value={newMacroName}
                                    onChange={e => setNewMacroName(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Script Sandbox JavaScript</label>
                                <textarea
                                    required
                                    rows={8}
                                    value={newMacroCode}
                                    onChange={e => setNewMacroCode(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500 leading-relaxed"
                                />
                                <p className="text-[10px] text-slate-500 mt-1">Fungsi yang tersedia: <code>sendGcode(cmd)</code>, <code>logMessage(msg)</code>, <code>delay(ms)</code>, <code>getCoords()</code>.</p>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setIsMacroModalOpen(false)} className="px-4 py-2 text-xs font-semibold bg-slate-800 text-slate-300 rounded-lg">Batal</button>
                                <button type="submit" className="px-4 py-2 text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg shadow-md shadow-cyan-500/20">Simpan Macro</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Device Register / Auto Firmware Generator Wizard Modal */}
            <DeviceRegisterWizard
                isOpen={wizardOpen}
                onClose={() => setWizardOpen(false)}
                onDeviceRegistered={(dev) => {
                    setConnectedDevice(d => ({
                        ...d,
                        deviceId: dev.deviceId,
                        machineName: dev.machineName,
                        machineProfile: dev.machineProfile
                    }));
                    addLog(`Device ${dev.deviceId} onboarding complete. Token paired.`, 'sys');
                }}
            />
        </div>
    );
}
