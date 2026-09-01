'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
    Play, Pause, Square, Upload, RotateCcw, Home, Lock, Unlock, 
    Compass, Terminal, Code2, Plus, Trash2, Cpu, Zap, AlertOctagon, 
    CheckCircle2, RefreshCw, Settings, Sliders, LayoutDashboard, Layers, FileCode,
    ZoomIn, ZoomOut, Maximize2, Minimize2, Gauge, Activity, Download, Copy, Check, ShieldCheck, Sparkles, Move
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

    // Auto-generate Arduino IDE Code string
    const generatedArduinoCode = `/*
 * MGT-CNC Smart Machine Firmware v2.0.0 (Production Dual-Core Architecture)
 * Target Hardware : ESP32-S3 Board (FreeRTOS Dual-Core Enabled)
 * Target Device ID: ${regForm.deviceId}
 * Machine Name    : ${regForm.machineName}
 * Controller      : ${regForm.controllerType} @ ${regForm.baudRate} baud
 */

#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <HardwareSerial.h>
#include <ArduinoJson.h>

const char* DEVICE_ID       = "${regForm.deviceId}";
const char* MACHINE_NAME    = "${regForm.machineName}";
const char* DEVICE_TOKEN    = "${deviceToken}";
const char* API_BASE_URL    = "${regForm.apiEndpoint}";

#define GRBL_UART_NUM     1
#define GRBL_TX_PIN       43
#define GRBL_RX_PIN       44
#define GRBL_BAUD_RATE    ${regForm.baudRate}
#define HARDWARE_ESTOP_PIN 4

enum class MachineState { IDLE, RUNNING, PAUSED, ALARM, E_STOP_ACTIVE };
volatile MachineState g_currentMachineState = MachineState::IDLE;

HardwareSerial SerialGrbl(GRBL_UART_NUM);

void IRAM_ATTR handleHardwareESTOP_ISR() {
    g_currentMachineState = MachineState::E_STOP_ACTIVE;
    SerialGrbl.write('!');
    SerialGrbl.write(0x18);
}

void TaskCNCControl(void *pvParameters) {
    SerialGrbl.begin(GRBL_BAUD_RATE, SERIAL_8N1, GRBL_RX_PIN, GRBL_TX_PIN);
    pinMode(HARDWARE_ESTOP_PIN, INPUT_PULLUP);
    attachInterrupt(digitalPinToInterrupt(HARDWARE_ESTOP_PIN), handleHardwareESTOP_ISR, FALLING);

    char rxBuffer[256];
    size_t rxIndex = 0;

    for (;;) {
        if (g_currentMachineState == MachineState::E_STOP_ACTIVE) {
            vTaskDelay(pdMS_TO_TICKS(50));
            continue;
        }

        while (SerialGrbl.available() > 0) {
            char c = SerialGrbl.read();
            if (c == '\\n' || c == '\\r') {
                if (rxIndex > 0) {
                    rxBuffer[rxIndex] = '\\0';
                    if (rxBuffer[0] == '<') {
                        if (strstr(rxBuffer, "Idle")) g_currentMachineState = MachineState::IDLE;
                        else if (strstr(rxBuffer, "Run")) g_currentMachineState = MachineState::RUNNING;
                        else if (strstr(rxBuffer, "Hold")) g_currentMachineState = MachineState::PAUSED;
                        else if (strstr(rxBuffer, "Alarm")) g_currentMachineState = MachineState::ALARM;
                    }
                    rxIndex = 0;
                }
            } else if (rxIndex < sizeof(rxBuffer) - 1) {
                rxBuffer[rxIndex++] = c;
            }
        }

        while (Serial.available() > 0) {
            SerialGrbl.write(Serial.read());
        }

        vTaskDelay(pdMS_TO_TICKS(5));
    }
}

void TaskNetworkTelemetry(void *pvParameters) {
    unsigned long lastHeartbeat = 0;
    for (;;) {
        if (WiFi.status() == WL_CONNECTED && millis() - lastHeartbeat > 10000) {
            lastHeartbeat = millis();
            HTTPClient http;
            http.begin(String(API_BASE_URL) + "/device/heartbeat");
            http.addHeader("Content-Type", "application/json");
            http.POST("{\"deviceId\":\"" + String(DEVICE_ID) + "\",\"uptime\":" + String(millis()/1000) + "}");
            http.end();
        }
        vTaskDelay(pdMS_TO_TICKS(1000));
    }
}

void setup() {
    Serial.begin(115200);
    xTaskCreatePinnedToCore(TaskCNCControl, "TaskCNC", 8192, NULL, 5, NULL, 1);
    xTaskCreatePinnedToCore(TaskNetworkTelemetry, "TaskNet", 8192, NULL, 1, NULL, 0);
}

void loop() {
    vTaskDelete(NULL);
}
`;

    // Machine Calibration State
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

    // Visualizer Expansion & Pan States
    const [isCanvasExpanded, setIsCanvasExpanded] = useState<boolean>(false);
    const [zoomLevel, setZoomLevel] = useState<number>(1.0);
    const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
    const [mouseCoords, setMouseCoords] = useState<{ x: number; y: number } | null>(null);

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

    // Add log entry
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

    // Handle G-code file upload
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
            setPanOffset({ x: 0, y: 0 });
            addLog(`Loaded G-Code file: ${file.name} (${lines.length} lines)`, 'sys');
            addLog(`G-Code Work Bounds: X[${minX.toFixed(1)} to ${maxX.toFixed(1)}], Y[${minY.toFixed(1)} to ${maxY.toFixed(1)}]`, 'sys');
        };
        reader.readAsText(file);
    };

    // Dynamic Speed Execution Loop (Feed Override Enabled)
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

    // Canvas Mouse Drag & Pan Event Handlers
    const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
        setIsDragging(true);
        setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        if (isDragging) {
            setPanOffset({
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y
            });
        }

        // Calculate workspace coordinates under cursor
        const width = canvas.width;
        const height = canvas.height;
        const offsetX = (width / 2) + panOffset.x;
        const offsetY = (height / 2) + panOffset.y;
        const scale = 2.5 * zoomLevel;

        const workX = (mx - offsetX) / scale;
        const workY = (offsetY - my) / scale;
        setMouseCoords({ x: workX, y: workY });
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    // Canvas 2D Toolpath Visualizer Render with High Resolution & Pan Offset
    useEffect(() => {
        if (activeTab !== 'control') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const width = canvas.clientWidth || 800;
        const height = canvas.clientHeight || 450;
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }

        ctx.fillStyle = '#070B12';
        ctx.fillRect(0, 0, width, height);

        // Draw grid
        ctx.strokeStyle = '#141E2E';
        ctx.lineWidth = 1;
        const gridSize = 40 * zoomLevel;
        for (let x = (panOffset.x % gridSize); x < width; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
        }
        for (let y = (panOffset.y % gridSize); y < height; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
        }

        let scale = 2.2 * zoomLevel;
        let offsetX = (width / 2) + panOffset.x;
        let offsetY = (height / 2) + panOffset.y;

        if (gcodeFile && gcodeFile.bounds) {
            const { minX, maxX, minY, maxY } = gcodeFile.bounds;
            const spanX = Math.max(10, maxX - minX);
            const spanY = Math.max(10, maxY - minY);
            
            const fitScaleX = (width * 0.8) / spanX;
            const fitScaleY = (height * 0.8) / spanY;
            scale = Math.min(fitScaleX, fitScaleY) * zoomLevel;

            const centerX = (minX + maxX) / 2;
            const centerY = (minY + maxY) / 2;
            if (panOffset.x === 0 && panOffset.y === 0) {
                offsetX = (width / 2) - (centerX * scale);
                offsetY = (height / 2) + (centerY * scale);
            }
        }

        // Draw Origin (0,0) axes lines
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(offsetX - 35, offsetY); ctx.lineTo(offsetX + 35, offsetY);
        ctx.moveTo(offsetX, offsetY - 35); ctx.lineTo(offsetX, offsetY + 35);
        ctx.stroke();

        ctx.fillStyle = '#94A3B8';
        ctx.font = '11px monospace';
        ctx.fillText('(0,0) WORK ORIGIN', offsetX + 6, offsetY - 6);

        // Render Toolpath Lines if file loaded
        if (gcodeFile && gcodeFile.lines.length > 0) {
            ctx.strokeStyle = '#06B6D4';
            ctx.lineWidth = 2;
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

            // Render current active tool cursor
            const toolCanvasX = offsetX + (coords.workX * scale);
            const toolCanvasY = offsetY - (coords.workY * scale);

            // Active Tool Glow Indicator
            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.arc(toolCanvasX, toolCanvasY, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2.5;
            ctx.stroke();
        } else {
            const toolCanvasX = offsetX + (coords.workX * scale);
            const toolCanvasY = offsetY - (coords.workY * scale);
            ctx.fillStyle = '#06B6D4';
            ctx.beginPath();
            ctx.arc(toolCanvasX, toolCanvasY, 7, 0, Math.PI * 2);
            ctx.fill();
        }
    }, [gcodeFile, coords, activeTab, zoomLevel, panOffset]);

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

    const copyArduinoCode = () => {
        navigator.clipboard.writeText(generatedArduinoCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const downloadInoFile = () => {
        const element = document.createElement('a');
        const file = new Blob([generatedArduinoCode], { type: 'text/plain' });
        element.href = URL.createObjectURL(file);
        element.download = `mgt_cnc_${regForm.deviceId.toLowerCase().replace(/[^a-z0-9]/g, '_')}.ino`;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
    };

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
                        <Compass className="w-4 h-4" /> Control & Visualizer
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

            {/* TAB CONTENT 1: CONTROL & EXPANDED 2D VISUALIZER (Main 8-Col / 4-Col Layout) */}
            {activeTab === 'control' && (
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 overflow-hidden">

                    {/* LEFT PANEL: EXPANDED 2D TOOLPATH VISUALIZER WORKSPACE (8 COLS FOR WIDER CANVAS) */}
                    <div className={`${isCanvasExpanded ? 'fixed inset-0 z-50 p-6 bg-[#070B12] flex flex-col' : 'lg:col-span-8 flex flex-col gap-3 h-full overflow-hidden'}`}>

                        {/* Top Action Bar: Open G-Code File & Execution Buttons */}
                        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 flex flex-wrap justify-between items-center gap-2 shrink-0">
                            <div className="flex items-center gap-2">
                                <label className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-lg cursor-pointer flex items-center gap-2 transition-all shadow-md shadow-cyan-500/20">
                                    <Upload className="w-4 h-4" /> Buka File G-Code
                                    <input type="file" accept=".gcode,.nc,.tap,.txt" onChange={handleFileUpload} className="hidden" />
                                </label>
                                {gcodeFile && (
                                    <span className="text-xs font-mono text-slate-300 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg truncate max-w-[220px]">
                                        {gcodeFile.name}
                                    </span>
                                )}
                            </div>

                            {/* Play / Pause / Stop Controls */}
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
                                        className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs rounded-lg flex items-center gap-1.5 shadow-md shadow-emerald-500/20 uppercase transition-all"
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
                                        className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1.5 uppercase transition-all"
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
                                    className="px-4 py-2 bg-slate-800 hover:bg-rose-950 text-rose-400 disabled:opacity-50 border border-slate-700 hover:border-rose-800 font-bold text-xs rounded-lg flex items-center gap-1.5 uppercase transition-all"
                                >
                                    <Square className="w-4 h-4 fill-rose-400" /> Abort
                                </button>
                            </div>
                        </div>

                        {/* Active Job Progress Banner */}
                        {gcodeFile && (
                            <div className="bg-slate-950 border border-cyan-500/30 rounded-xl p-2.5 px-4 flex items-center justify-between shrink-0">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-lg ${isRunning ? 'bg-indigo-500/20 text-indigo-400 animate-pulse' : 'bg-slate-800 text-slate-400'}`}>
                                        <Activity className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
                                            <span>Progress: <span className="font-mono text-cyan-400">{Math.round((currentLineIndex / gcodeFile.lines.length) * 100)}%</span></span>
                                            <span className="text-slate-500">|</span>
                                            <span className="text-slate-400 font-mono text-[11px]">Baris {currentLineIndex + 1} / {gcodeFile.lines.length}</span>
                                        </div>
                                        <p className="text-[11px] font-mono text-cyan-300/90 truncate max-w-[380px]">
                                            {gcodeFile.lines[currentLineIndex] || 'G-Code Ready'}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-mono font-bold px-3 py-1 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                                        Speed Override: {feedOverride}%
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* HIGH-SPACE 2D TOOLPATH VISUALIZER CANVAS */}
                        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3.5 flex flex-col flex-1 relative overflow-hidden shadow-2xl">
                            
                            {/* Visualizer Canvas Top Header Controls */}
                            <div className="flex justify-between items-center mb-2 shrink-0">
                                <div className="flex items-center gap-3">
                                    <span className="text-xs font-extrabold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                                        <Compass className="w-4 h-4 text-cyan-400" /> 2D Toolpath Visualizer (Space Luas & Expanded View)
                                    </span>
                                    {mouseCoords && (
                                        <span className="text-[11px] font-mono text-slate-400 bg-slate-950 px-2.5 py-0.5 rounded border border-slate-800">
                                            Cursor: X: <strong className="text-cyan-300">{mouseCoords.x.toFixed(1)}</strong> mm | Y: <strong className="text-emerald-300">{mouseCoords.y.toFixed(1)}</strong> mm
                                        </span>
                                    )}
                                </div>

                                <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 p-1 rounded-lg">
                                        <button onClick={() => setZoomLevel(z => Math.max(0.5, z - 0.25))} className="p-1 hover:bg-slate-800 rounded text-slate-300" title="Zoom Out">
                                            <ZoomOut className="w-4 h-4" />
                                        </button>
                                        <span className="text-xs font-mono text-cyan-400 w-12 text-center font-bold">{Math.round(zoomLevel * 100)}%</span>
                                        <button onClick={() => setZoomLevel(z => Math.min(4.0, z + 0.25))} className="p-1 hover:bg-slate-800 rounded text-slate-300" title="Zoom In">
                                            <ZoomIn className="w-4 h-4" />
                                        </button>
                                        <button 
                                            onClick={() => { setZoomLevel(1.0); setPanOffset({ x: 0, y: 0 }); }} 
                                            className="p-1 hover:bg-slate-800 rounded text-cyan-400 ml-1" 
                                            title="Reset Pan & Zoom"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                        </button>
                                    </div>

                                    {/* Dedicated FULLSCREEN / EXPAND SPACE BUTTON */}
                                    <button
                                        onClick={() => setIsCanvasExpanded(!isCanvasExpanded)}
                                        className={`px-3 py-1.5 rounded-lg font-extrabold text-xs flex items-center gap-1.5 transition-all ${isCanvasExpanded ? 'bg-rose-600 text-white' : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20'}`}
                                    >
                                        {isCanvasExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                                        {isCanvasExpanded ? 'Kecilkan View' : '🔍 Perluas Space Canvas'}
                                    </button>
                                </div>
                            </div>

                            {/* Canvas Container: High Height (Min 340px up to 550px) */}
                            <div className="flex-1 w-full relative min-h-[340px] cursor-grab active:cursor-grabbing">
                                <canvas
                                    ref={canvasRef}
                                    onMouseDown={handleMouseDown}
                                    onMouseMove={handleMouseMove}
                                    onMouseUp={handleMouseUp}
                                    onMouseLeave={handleMouseUp}
                                    className="w-full h-full absolute inset-0 rounded-xl bg-[#070B12] border border-slate-900"
                                />

                                {/* Pan Hint Overlay */}
                                <div className="absolute bottom-3 left-3 pointer-events-none bg-slate-950/80 border border-slate-800/80 backdrop-blur px-2.5 py-1 rounded-lg text-[10px] font-mono text-slate-400 flex items-center gap-1.5">
                                    <Move className="w-3 h-3 text-cyan-400" /> Click & Drag mouse untuk Pan pergeseran tampilan
                                </div>
                            </div>

                            {/* Feed Rate Override Controls Bar */}
                            <div className="mt-3 bg-slate-950 p-2.5 rounded-xl border border-slate-800/80 flex flex-wrap justify-between items-center gap-2 shrink-0">
                                <div className="flex items-center gap-2">
                                    <Gauge className="w-4 h-4 text-cyan-400" />
                                    <span className="text-xs font-bold text-slate-300">Feed Rate Speed Override: <span className="font-mono text-cyan-400">{feedOverride}%</span></span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <button
                                        onClick={() => changeFeedOverride(feedOverride - 10)}
                                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold rounded-lg"
                                    >
                                        -10%
                                    </button>
                                    {[50, 100, 150, 200].map(pct => (
                                        <button
                                            key={pct}
                                            onClick={() => changeFeedOverride(pct)}
                                            className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${feedOverride === pct ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                                        >
                                            {pct}%
                                        </button>
                                    ))}
                                    <button
                                        onClick={() => changeFeedOverride(feedOverride + 10)}
                                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold rounded-lg"
                                    >
                                        +10%
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Real-time Serial Terminal / Console */}
                        {!isCanvasExpanded && (
                            <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 flex flex-col h-40 shrink-0">
                                <div className="flex justify-between items-center mb-1 text-xs font-bold text-slate-400 uppercase tracking-wider shrink-0">
                                    <span className="flex items-center gap-1.5"><Terminal className="w-3.5 h-3.5 text-cyan-400" /> Serial Console Output Terminal</span>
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
                        )}
                    </div>

                    {/* RIGHT PANEL: DRO + JOG + MACROS (4 COLS FOR CLEAN SIDE PANEL) */}
                    {!isCanvasExpanded && (
                        <div className="lg:col-span-4 flex flex-col gap-3 h-full overflow-y-auto pr-1">

                            {/* Digital Readout (DRO) */}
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
                                            <div className="text-xl font-extrabold text-slate-100 tracking-tight">{coords.workY.toFixed(3)} <span className="text-xs text-slate-500">mm</span></div>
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

                            {/* Jog Controls */}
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

                            {/* Custom JavaScript Macro Buttons Manager */}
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
                    )}
                </div>
            )}

            {/* TAB CONTENT 2: G-CODE EDITOR & PREVIEW */}
            {activeTab === 'gcode' && (
                <div className="flex-1 p-4 flex flex-col gap-3 overflow-hidden">
                    <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 flex flex-col flex-1 overflow-hidden">
                        <div className="flex justify-between items-center mb-3 shrink-0">
                            <div>
                                <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                                    <FileCode className="w-5 h-5 text-cyan-400" /> G-Code Line Editor & Inspection
                                </h2>
                                <p className="text-xs text-slate-400">Analisis dan periksa setiap instruksi baris G-Code sebelum dieksekusi oleh mesin CNC.</p>
                            </div>
                            <label className="px-3.5 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-lg cursor-pointer flex items-center gap-2">
                                <Upload className="w-4 h-4" /> Load G-Code File
                                <input type="file" accept=".gcode,.nc,.tap,.txt" onChange={handleFileUpload} className="hidden" />
                            </label>
                        </div>

                        {gcodeFile ? (
                            <div className="bg-[#090D16] border border-slate-900 rounded-xl p-3 font-mono text-xs text-cyan-300 flex-1 overflow-y-auto">
                                {gcodeFile.lines.map((line, idx) => (
                                    <div key={idx} className={`py-0.5 px-2 rounded flex gap-4 ${idx === currentLineIndex ? 'bg-cyan-500/20 text-cyan-200 font-bold' : 'hover:bg-slate-900'}`}>
                                        <span className="text-slate-600 w-12 text-right select-none">{idx + 1}</span>
                                        <span>{line}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center flex-1 py-16 text-slate-500 border border-dashed border-slate-800 rounded-xl">
                                <FileCode className="w-10 h-10 mb-2 text-slate-700" />
                                <p className="text-xs font-semibold">Belum ada file G-Code yang dimuat.</p>
                                <p className="text-[11px] text-slate-600 mt-0.5">Klik button "Load G-Code File" di atas untuk membuka file .gcode atau .nc.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TAB CONTENT 3: JAVASCRIPT MACROS MANAGER */}
            {activeTab === 'macros' && (
                <div className="flex-1 p-4 flex flex-col gap-3 overflow-y-auto">
                    <div className="bg-[#121824] border border-slate-800 rounded-xl p-5">
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                                    <Code2 className="w-5 h-5 text-cyan-400" /> Custom JavaScript Macro Library
                                </h2>
                                <p className="text-xs text-slate-400">Buat script otomatisasi kustom berbasis JavaScript untuk menyederhanakan tugas berulang.</p>
                            </div>
                            <button
                                onClick={() => {
                                    setEditingMacro(null);
                                    setNewMacroName('');
                                    setNewMacroCode('// Tulis script macro JavaScript Anda:\nsendGcode("G90 G0 X10 Y10");\nlogMessage("Macro executed successfully!");');
                                    setIsMacroModalOpen(true);
                                }}
                                className="px-3.5 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-2 shadow-md shadow-cyan-500/20"
                            >
                                <Plus className="w-4 h-4" /> Buat Macro Baru
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {macros.map(m => (
                                <div key={m.id} className="bg-[#090D16] border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
                                    <div>
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 className="font-bold text-xs text-slate-100">{m.name}</h3>
                                            <button onClick={() => setMacros(prev => prev.filter(x => x.id !== m.id))} className="text-slate-500 hover:text-rose-400">
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                        <pre className="bg-slate-950 p-2.5 rounded-lg text-[11px] font-mono text-cyan-300 max-h-28 overflow-y-auto whitespace-pre-wrap border border-slate-900">
                                            {m.code}
                                        </pre>
                                    </div>

                                    <button
                                        onClick={() => executeMacro(m)}
                                        className="w-full py-1.5 bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-cyan-300 font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-2 border border-slate-700"
                                    >
                                        <Play className="w-3.5 h-3.5" /> Eksekusi JS Macro
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* TAB CONTENT 4: DEDICATED MACHINE REGISTRATION & AUTO-FIRMWARE GENERATOR WORKSPACE */}
            {activeTab === 'firmware' && (
                <div className="flex-1 p-4 overflow-y-auto">
                    <div className="max-w-7xl mx-auto space-y-4">
                        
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

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                            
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

                                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 mb-3 flex items-center justify-between text-xs font-mono">
                                        <span className="text-slate-400 flex items-center gap-1.5">
                                            <ShieldCheck className="w-4 h-4 text-emerald-400" /> Auth Token:
                                        </span>
                                        <span className="text-emerald-300 font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                                            {deviceToken}
                                        </span>
                                    </div>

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

            {/* Device Register Wizard Modal */}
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
