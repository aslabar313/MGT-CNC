'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
    Play, Pause, Square, RotateCcw, Home, Lock, Unlock, Settings, Sliders, 
    LayoutDashboard, FileCode, Terminal, Cpu, Zap, AlertTriangle, CheckCircle2, 
    RefreshCw, Wrench, ShieldAlert, History, Smartphone, Monitor, Info, 
    Plus, Trash2, Copy, Check, Download, FolderOpen, Eye, Activity, Gauge, Server, ChevronRight
} from 'lucide-react';
import DeviceRegisterWizard from './DeviceRegisterWizard';

// State Machine Types
type JobState = 'READY' | 'LOADED' | 'RUNNING' | 'PAUSED' | 'COMPLETED' | 'ERROR' | 'ALARM';
type ViewMode = 'web' | 'tft35'; // Desktop Web view vs 3.5" TFT 480x320 Touch Screen simulator
type PageTab = 'home' | 'files' | 'running' | 'macro' | 'tech';

interface GCodeFile {
    id: string;
    name: string;
    size: string;
    lines: number;
    estimatedTime: string;
    material: string;
    tool: string;
    lastRun?: string;
    runCount: number;
}

interface MacroItem {
    id: string;
    name: string;
    command: string;
    color: string;
    icon: string;
    description: string;
}

interface JobHistoryItem {
    id: string;
    fileName: string;
    runDate: string;
    duration: string;
    status: 'COMPLETED' | 'ABORTED' | 'ERROR';
    operator: string;
}

export default function OpenBuildsControlUI() {
    // ------------------------------------------------------------------
    // NAVIGATION & VIEW MODE STATES
    // ------------------------------------------------------------------
    const [viewMode, setViewMode] = useState<ViewMode>('web');
    const [activePage, setActivePage] = useState<PageTab>('home');
    const [wizardOpen, setWizardOpen] = useState<boolean>(false);
    const [showArchDocModal, setShowArchDocModal] = useState<boolean>(false);

    // ------------------------------------------------------------------
    // TECH MODE HOLD LOGIC (3 Seconds Hold Security)
    // ------------------------------------------------------------------
    const [techHoldTimer, setTechHoldTimer] = useState<number | null>(null);
    const [techHoldProgress, setTechHoldProgress] = useState<number>(0);
    const [techUnlocked, setTechUnlocked] = useState<boolean>(false);

    // ------------------------------------------------------------------
    // MACHINE & JOB STATE MACHINE
    // ------------------------------------------------------------------
    const [jobState, setJobState] = useState<JobState>('READY');
    const [currentFile, setCurrentFile] = useState<GCodeFile>({
        id: '1',
        name: 'Cabinet.nc',
        size: '1.4 MB',
        lines: 14250,
        estimatedTime: '15:30',
        material: 'Wood / MDF 18mm',
        tool: '6mm 2-Flute Downcut',
        runCount: 25
    });

    const [jobProgress, setJobProgress] = useState<number>(0);
    const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
    const totalSeconds = 930; // 15m 30s
    const [alarmReason, setAlarmReason] = useState<string>('Limit switch X- triggered or E-Stop pressed');

    // ------------------------------------------------------------------
    // SAFETY UX MODALS
    // ------------------------------------------------------------------
    const [showStartConfirmation, setShowStartConfirmation] = useState<boolean>(false);
    const [showErrorModal, setShowErrorModal] = useState<boolean>(false);
    const [safetyChecklist, setSafetyChecklist] = useState({
        clamping: true,
        dustExtractor: true,
        goggles: true
    });

    // ------------------------------------------------------------------
    // SAMPLE G-CODE FILES DATABASE
    // ------------------------------------------------------------------
    const [gcodeFiles, setGcodeFiles] = useState<GCodeFile[]>([
        { id: '1', name: 'Cabinet.nc', size: '1.4 MB', lines: 14250, estimatedTime: '15:30', material: 'Wood / MDF 18mm', tool: '6mm 2-Flute Downcut', runCount: 25, lastRun: 'Today, 14:20' },
        { id: '2', name: 'Table_Leg_3D.nc', size: '4.8 MB', lines: 48900, estimatedTime: '45:10', material: 'Teak Wood', tool: '3.175mm Ballnose', runCount: 8, lastRun: 'Yesterday' },
        { id: '3', name: 'Logo_Signboard.gcode', size: '850 KB', lines: 8400, estimatedTime: '08:45', material: 'Acrylic 5mm', tool: '4mm Single Flute', runCount: 14, lastRun: '05 Sep 2026' },
        { id: '4', name: 'Aluminum_Bracket.nc', size: '2.1 MB', lines: 21000, estimatedTime: '22:00', material: 'Aluminum 6061', tool: '4mm Single Flute ALU', runCount: 3, lastRun: '01 Sep 2026' },
        { id: '5', name: 'MDF_Door_Pattern.nc', size: '3.2 MB', lines: 31200, estimatedTime: '32:15', material: 'MDF 15mm', tool: '8mm Compression', runCount: 42, lastRun: '28 Aug 2026' }
    ]);

    // ------------------------------------------------------------------
    // MACRO ENGINE STATES
    // ------------------------------------------------------------------
    const [macros, setMacros] = useState<MacroItem[]>([
        { id: 'm1', name: 'HOME MACHINE', command: '$H', color: 'bg-emerald-600 hover:bg-emerald-500', icon: '🏠', description: 'Run $H homing cycle on all axes' },
        { id: 'm2', name: 'SAFE Z POSITION', command: 'G0 Z50', color: 'bg-sky-600 hover:bg-sky-500', icon: '🛡️', description: 'Retract Z spindle to 50mm clearance' },
        { id: 'm3', name: 'ZERO WORKPIECE', command: 'G10 L20 P1 X0 Y0 Z0', color: 'bg-indigo-600 hover:bg-indigo-500', icon: '🎯', description: 'Set current position as WCS G54 (X0 Y0 Z0)' },
        { id: 'm4', name: 'TOOL CHANGE', command: 'G0 Z50\nG0 X0 Y0\nM6', color: 'bg-amber-600 hover:bg-amber-500', icon: '🔧', description: 'Move to front tool change position' },
        { id: 'm5', name: 'SPINDLE TEST 12K', command: 'M3 S12000', color: 'bg-purple-600 hover:bg-purple-500', icon: '🌀', description: 'Start spindle forward at 12,000 RPM' },
        { id: 'm6', name: 'DUST EXTRACTOR', command: 'M8', color: 'bg-teal-600 hover:bg-teal-500', icon: '🧹', description: 'Turn Coolant/Dust Vacuum Relay ON' }
    ]);
    const [newMacroName, setNewMacroName] = useState('');
    const [newMacroCmd, setNewMacroCmd] = useState('');
    const [macroNotice, setMacroNotice] = useState<string | null>(null);

    // ------------------------------------------------------------------
    // JOB HISTORY DATABASE
    // ------------------------------------------------------------------
    const [jobHistory, setJobHistory] = useState<JobHistoryItem[]>([
        { id: 'h1', fileName: 'Cabinet.nc', runDate: '2026-09-07 14:20', duration: '15m 28s', status: 'COMPLETED', operator: 'Operator Budi' },
        { id: 'h2', fileName: 'Cabinet.nc', runDate: '2026-09-07 11:05', duration: '15m 31s', status: 'COMPLETED', operator: 'Operator Budi' },
        { id: 'h3', fileName: 'Table_Leg_3D.nc', runDate: '2026-09-06 16:40', duration: '45m 12s', status: 'COMPLETED', operator: 'Teknisi Andi' },
        { id: 'h4', fileName: 'Aluminum_Bracket.nc', runDate: '2026-09-05 09:15', duration: '08m 10s', status: 'ABORTED', operator: 'Operator Budi' }
    ]);

    // ------------------------------------------------------------------
    // MAINTENANCE TRACKER
    // ------------------------------------------------------------------
    const [spindleHours, setSpindleHours] = useState<number>(42.5); // Max 50
    const [leadScrewHours, setLeadScrewHours] = useState<number>(85.0); // Max 100

    // ------------------------------------------------------------------
    // JOGGING & TECH TELEMETRY
    // ------------------------------------------------------------------
    const [position, setPosition] = useState({ x: 0.000, y: 0.000, z: 50.000 });
    const [jogStep, setJogStep] = useState<number>(10.0);
    const [feedRate, setFeedRate] = useState<number>(1000);
    const [spindleRpm, setSpindleRpm] = useState<number>(12000);
    const [spindleOn, setSpindleOn] = useState<boolean>(false);
    const [uartLogs, setUartLogs] = useState<string[]>([
        '[MGT-CNC] ESP32-S3 FreeRTOS Core 0 initialized.',
        '[MGT-CNC] TFT_eSPI 480x320 Display driver loaded.',
        '[GRBL] Grbl 1.1h [\'$\' for help]',
        '[SD] SD Card mounted successfully. 16GB Free.',
        '[MGT-CNC] Ready for operator commands.'
    ]);
    const [customGCodeCmd, setCustomGCodeCmd] = useState('');

    // ------------------------------------------------------------------
    // SIMULATED JOB TIMER RUNNER
    // ------------------------------------------------------------------
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (jobState === 'RUNNING') {
            interval = setInterval(() => {
                setElapsedSeconds((prev) => {
                    const next = prev + 1;
                    const pct = Math.min(100, Math.round((next / totalSeconds) * 100));
                    setJobProgress(pct);
                    if (next >= totalSeconds) {
                        setJobState('COMPLETED');
                        setJobHistory(h => [
                            {
                                id: 'h_' + Date.now(),
                                fileName: currentFile.name,
                                runDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
                                duration: formatTime(next),
                                status: 'COMPLETED',
                                operator: 'Operator 01'
                            },
                            ...h
                        ]);
                        return totalSeconds;
                    }
                    return next;
                });
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [jobState, totalSeconds, currentFile.name]);

    // ------------------------------------------------------------------
    // HELPER FUNCTIONS
    // ------------------------------------------------------------------
    const formatTime = (secs: number) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const handleExecuteMacro = (macro: MacroItem) => {
        const timestamp = new Date().toLocaleTimeString();
        setUartLogs(prev => [...prev.slice(-40), `[${timestamp}] EXEC MACRO: ${macro.name} (${macro.command.replace(/\n/g, ' | ')})`, `[GRBL] ok`]);
        setMacroNotice(`Executing: ${macro.name}`);
        setTimeout(() => setMacroNotice(null), 2500);
    };

    const handleStartClick = () => {
        if (jobState === 'ALARM' || jobState === 'ERROR') {
            setShowErrorModal(true);
            return;
        }
        setShowStartConfirmation(true);
    };

    const confirmAndStartJob = () => {
        setShowStartConfirmation(false);
        setJobState('RUNNING');
        if (elapsedSeconds >= totalSeconds || jobState === 'COMPLETED') {
            setElapsedSeconds(0);
            setJobProgress(0);
        }
        setActivePage('running');
        setUartLogs(prev => [...prev.slice(-40), `[MGT-CNC] START JOB: ${currentFile.name}`, `[GRBL] M3 S${spindleRpm}`, `[GRBL] G0 X0 Y0 Z5`, `[GRBL] ok`]);
    };

    const handlePauseJob = () => {
        if (jobState === 'RUNNING') {
            setJobState('PAUSED');
            setUartLogs(prev => [...prev.slice(-40), '[MGT-CNC] PAUSE command sent (!)', '[GRBL] <Hold:0|MPos:120.4,85.2,12.0>']);
        } else if (jobState === 'PAUSED') {
            setJobState('RUNNING');
            setUartLogs(prev => [...prev.slice(-40), '[MGT-CNC] RESUME command sent (~)', '[GRBL] ok']);
        }
    };

    const handleStopJob = () => {
        setJobState('READY');
        setElapsedSeconds(0);
        setJobProgress(0);
        setUartLogs(prev => [...prev.slice(-40), '[MGT-CNC] STOP / ABORT command sent (0x18)', '[GRBL] Grbl 1.1h [\'$\' for help]']);
        setActivePage('home');
    };

    const handleTriggerAlarmSim = () => {
        setJobState('ERROR');
        setAlarmReason('Limit switch X-Axis triggered during cutting operation!');
        setShowErrorModal(true);
        setUartLogs(prev => [...prev.slice(-40), 'ALARM:1 Hard limit reached. Pn:X', '[GRBL] Machine locked']);
    };

    const handleResetAlarm = () => {
        setJobState('READY');
        setShowErrorModal(false);
        setUartLogs(prev => [...prev.slice(-40), '[MGT-CNC] Alarm Reset ($X)', '[GRBL] [Caution: Unlocked]']);
    };

    const handleJog = (axis: 'X' | 'Y' | 'Z', direction: number) => {
        setPosition(prev => {
            const val = prev[axis.toLowerCase() as keyof typeof prev] + (jogStep * direction);
            return { ...prev, [axis.toLowerCase()]: parseFloat(val.toFixed(3)) };
        });
        setUartLogs(prev => [...prev.slice(-40), `[JOG] $J=G91 G21 ${axis}${jogStep * direction} F${feedRate}`, `[GRBL] ok`]);
    };

    const handleAddMacro = () => {
        if (!newMacroName || !newMacroCmd) return;
        const newObj: MacroItem = {
            id: 'm_' + Date.now(),
            name: newMacroName.toUpperCase(),
            command: newMacroCmd,
            color: 'bg-slate-700 hover:bg-slate-600',
            icon: '⚡',
            description: 'Custom macro command'
        };
        setMacros([...macros, newObj]);
        setNewMacroName('');
        setNewMacroCmd('');
    };

    // Tech Mode Press & Hold Simulator
    const startTechHold = () => {
        if (techUnlocked) {
            setActivePage('tech');
            return;
        }
        let count = 0;
        const timer = window.setInterval(() => {
            count += 10;
            setTechHoldProgress(count);
            if (count >= 100) {
                clearInterval(timer);
                setTechUnlocked(true);
                setActivePage('tech');
                setTechHoldProgress(0);
            }
        }, 300);
        setTechHoldTimer(timer);
    };

    const cancelTechHold = () => {
        if (techHoldTimer) {
            clearInterval(techHoldTimer);
            setTechHoldTimer(null);
        }
        setTechHoldProgress(0);
    };

    // ------------------------------------------------------------------
    // RENDER STATUS BADGE COMPONENT
    // ------------------------------------------------------------------
    const renderMachineStatusBadge = () => {
        switch (jobState) {
            case 'RUNNING':
                return (
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 animate-pulse">
                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span> 🟢 CUTTING IN PROGRESS ({jobProgress}%)
                    </span>
                );
            case 'PAUSED':
                return (
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black bg-amber-500/20 text-amber-400 border border-amber-500/40">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> 🟡 MACHINE PAUSED
                    </span>
                );
            case 'COMPLETED':
                return (
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span> ✅ JOB COMPLETED SUCCESSFULLY
                    </span>
                );
            case 'ERROR':
                return (
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-bounce">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> ⚠️ MACHINE ALARM / STOPPED
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span> 🟢 MACHINE READY
                    </span>
                );
        }
    };

    // ------------------------------------------------------------------
    // MAIN COMPONENT JSX RETURN
    // ------------------------------------------------------------------
    return (
        <div className="w-full min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none">

            {/* TOP BAR / SAAS HEADER & VIEW TOGGLER */}
            <div className="bg-slate-900/90 border-b border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30 shadow-lg">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-700 flex items-center justify-center shadow-md shadow-cyan-500/20 font-black text-slate-950 text-lg">
                        M
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="font-extrabold text-base tracking-wider text-slate-100">MGT-CNC</h1>
                            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30">
                                Smart Controller v3
                            </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-mono flex items-center gap-2">
                            <span>Router 1325 (ESP32-S3)</span>
                            <span className="text-slate-600">•</span>
                            <span className="text-emerald-400">GRBL 1.1h</span>
                        </p>
                    </div>
                </div>

                {/* VIEW MODE TOGGLER (3.5" TFT Simulator vs Web Industrial) */}
                <div className="flex items-center gap-2">
                    <div className="bg-slate-950 p-1 rounded-lg border border-slate-800 flex items-center gap-1 text-xs">
                        <button
                            onClick={() => setViewMode('web')}
                            className={`px-3 py-1.5 rounded-md font-bold flex items-center gap-1.5 transition-all ${
                                viewMode === 'web' 
                                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20' 
                                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                            }`}
                        >
                            <Monitor className="w-3.5 h-3.5" />
                            <span>Web View</span>
                        </button>
                        <button
                            onClick={() => setViewMode('tft35')}
                            className={`px-3 py-1.5 rounded-md font-bold flex items-center gap-1.5 transition-all ${
                                viewMode === 'tft35' 
                                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20' 
                                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                            }`}
                        >
                            <Smartphone className="w-3.5 h-3.5" />
                            <span>TFT 3.5" Touch (480x320)</span>
                        </button>
                    </div>

                    <button
                        onClick={() => setShowArchDocModal(true)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 text-xs font-bold flex items-center gap-1.5 transition-all"
                    >
                        <FileCode className="w-3.5 h-3.5" />
                        <span>Architecture & Specs</span>
                    </button>

                    <button
                        onClick={() => setWizardOpen(true)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all"
                    >
                        <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Firmware Wizard</span>
                    </button>

                    {/* HARDWARE E-STOP BUTTON */}
                    <button
                        onClick={handleTriggerAlarmSim}
                        className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex items-center gap-1.5 shadow-lg shadow-rose-600/30 border border-rose-400 transition-all active:scale-95"
                    >
                        <ShieldAlert className="w-4 h-4 animate-pulse" />
                        <span>E-STOP</span>
                    </button>
                </div>
            </div>

            {/* MAIN CONTENT BODY (Rendered based on ViewMode) */}
            <div className="flex-1 flex flex-col items-center justify-start p-2 sm:p-6 bg-slate-950">

                {/* ---------------------------------------------------------------- */}
                {/* 3.5 INCH TFT TOUCHSCREEN SIMULATION FRAME (480 x 320 PIXEL MODE) */}
                {/* ---------------------------------------------------------------- */}
                {viewMode === 'tft35' ? (
                    <div className="flex flex-col items-center my-4">
                        <div className="text-center mb-3">
                            <span className="text-xs font-mono font-semibold text-cyan-400 bg-cyan-950/80 px-3 py-1 rounded-full border border-cyan-800">
                                🖥️ Hardware Touchscreen Simulator: ESP32-S3 + TFT_eSPI (480 x 320 Landscape)
                            </span>
                        </div>

                        {/* Physical Hardware TFT Bezel */}
                        <div className="w-[520px] p-4 rounded-3xl bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border-4 border-slate-700 shadow-2xl shadow-cyan-950/50 flex flex-col items-center">
                            {/* Screen Glass Frame with exact 480x320 container */}
                            <div className="w-[480px] h-[320px] bg-slate-950 rounded-xl border-2 border-slate-800 overflow-hidden flex flex-col relative shadow-inner select-none font-sans">

                                {/* TFT Header Bar (Height 36px) */}
                                <div className="h-9 bg-slate-900 border-b border-slate-800 px-3 flex items-center justify-between text-xs">
                                    <div className="font-black text-cyan-400 tracking-wider flex items-center gap-1">
                                        <span>MGT-CNC</span>
                                    </div>
                                    <div className="text-[11px]">
                                        {renderMachineStatusBadge()}
                                    </div>
                                </div>

                                {/* TFT Content Viewport (Height 234px) */}
                                <div className="flex-1 p-2 bg-slate-950 overflow-y-auto">
                                    {/* PAGE 1: HOME DASHBOARD (TFT) */}
                                    {activePage === 'home' && (
                                        <div className="h-full flex flex-col justify-between p-1">
                                            <div className="bg-slate-900/90 rounded-lg p-2.5 border border-slate-800 flex items-center justify-between">
                                                <div>
                                                    <div className="text-[10px] uppercase font-mono text-slate-400">Machine</div>
                                                    <div className="text-sm font-extrabold text-white">Router 1325</div>
                                                    <div className="text-[10px] text-slate-400 mt-1">Last Job: <span className="text-cyan-300 font-mono font-bold">{currentFile.name}</span></div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-[10px] uppercase font-mono text-slate-400">Estimated</div>
                                                    <div className="text-base font-mono font-extrabold text-amber-400">{currentFile.estimatedTime}</div>
                                                    <div className="text-[10px] text-slate-400 mt-1">{currentFile.lines.toLocaleString()} lines</div>
                                                </div>
                                            </div>

                                            {/* Primary Action Touch Buttons (Min 60px Height) */}
                                            <div className="grid grid-cols-2 gap-2 my-2">
                                                <button
                                                    onClick={handleStartClick}
                                                    className="h-16 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-base shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 active:scale-95 transition-all"
                                                >
                                                    <Play className="w-6 h-6 fill-slate-950" />
                                                    <span>START JOB</span>
                                                </button>

                                                <button
                                                    onClick={() => setActivePage('macro')}
                                                    className="h-16 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 font-black text-sm flex items-center justify-center gap-2 active:scale-95 transition-all"
                                                >
                                                    <Zap className="w-5 h-5 text-cyan-400" />
                                                    <span>MACROS</span>
                                                </button>
                                            </div>

                                            <div className="flex items-center justify-between px-1 text-[11px] text-slate-400 font-mono">
                                                <span>SD: READY</span>
                                                <span>WIFI: 92%</span>
                                                <span>SPINDLE: READY</span>
                                            </div>
                                        </div>
                                    )}

                                    {/* PAGE 2: FILE MANAGER (TFT) */}
                                    {activePage === 'files' && (
                                        <div className="h-full flex flex-col gap-1.5">
                                            <div className="text-[11px] font-bold text-slate-400 flex items-center justify-between px-1">
                                                <span>SD CARD G-CODE FILES</span>
                                                <span>{gcodeFiles.length} FILES</span>
                                            </div>
                                            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                                                {gcodeFiles.map(file => (
                                                    <div 
                                                        key={file.id}
                                                        onClick={() => { setCurrentFile(file); }}
                                                        className={`p-2 rounded-lg border text-xs flex items-center justify-between cursor-pointer transition-all ${
                                                            currentFile.id === file.id
                                                                ? 'bg-cyan-950/60 border-cyan-500 text-white'
                                                                : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            <FileCode className={`w-4 h-4 ${currentFile.id === file.id ? 'text-cyan-400' : 'text-slate-400'}`} />
                                                            <div>
                                                                <div className="font-bold">{file.name}</div>
                                                                <div className="text-[10px] text-slate-400 font-mono">{file.size} • {file.estimatedTime}</div>
                                                            </div>
                                                        </div>
                                                        <button 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setCurrentFile(file);
                                                                handleStartClick();
                                                            }}
                                                            className="px-2.5 py-1 rounded-md bg-emerald-600 text-slate-950 font-black text-[10px]"
                                                        >
                                                            SELECT
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* PAGE 3: RUNNING JOB (TFT) */}
                                    {activePage === 'running' && (
                                        <div className="h-full flex flex-col justify-between p-1">
                                            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 flex items-center justify-between">
                                                <div>
                                                    <div className="text-[10px] text-slate-400 font-mono">FILE:</div>
                                                    <div className="font-black text-sm text-cyan-300 truncate max-w-[200px]">{currentFile.name}</div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-[10px] text-slate-400 font-mono">REMAINING:</div>
                                                    <div className="font-mono font-bold text-amber-400 text-sm">
                                                        {formatTime(totalSeconds - elapsedSeconds)}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Progress Display */}
                                            <div className="my-2">
                                                <div className="flex justify-between items-center text-xs font-mono font-bold mb-1">
                                                    <span className="text-slate-300">PROGRESS</span>
                                                    <span className="text-cyan-400 text-base">{jobProgress}%</span>
                                                </div>
                                                <div className="w-full bg-slate-900 rounded-full h-5 border border-slate-800 p-0.5 overflow-hidden">
                                                    <div 
                                                        className="bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 h-full rounded-full transition-all duration-300 shadow-md shadow-cyan-500/50"
                                                        style={{ width: `${jobProgress}%` }}
                                                    ></div>
                                                </div>
                                            </div>

                                            {/* Large Touch Control Buttons (60px height) */}
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    onClick={handlePauseJob}
                                                    className={`h-14 rounded-xl font-black text-sm flex items-center justify-center gap-1.5 transition-all shadow-md ${
                                                        jobState === 'PAUSED'
                                                            ? 'bg-emerald-500 text-slate-950'
                                                            : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                                                    }`}
                                                >
                                                    {jobState === 'PAUSED' ? <Play className="w-5 h-5 fill-slate-950" /> : <Pause className="w-5 h-5 fill-slate-950" />}
                                                    <span>{jobState === 'PAUSED' ? 'RESUME' : 'PAUSE'}</span>
                                                </button>

                                                <button
                                                    onClick={handleStopJob}
                                                    className="h-14 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
                                                >
                                                    <Square className="w-5 h-5 fill-white" />
                                                    <span>STOP</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* PAGE 4: MACRO PANEL (TFT) */}
                                    {activePage === 'macro' && (
                                        <div className="h-full flex flex-col justify-between">
                                            <div className="text-[10px] font-bold text-slate-400 uppercase font-mono px-1">QUICK PRODUCTION MACROS</div>
                                            <div className="grid grid-cols-2 gap-1.5 my-1">
                                                {macros.slice(0, 4).map(m => (
                                                    <button
                                                        key={m.id}
                                                        onClick={() => handleExecuteMacro(m)}
                                                        className={`h-14 rounded-lg text-slate-950 font-black text-xs flex flex-col items-center justify-center shadow transition-all active:scale-95 ${m.color}`}
                                                    >
                                                        <span className="text-base">{m.icon}</span>
                                                        <span className="text-[11px] font-bold">{m.name}</span>
                                                    </button>
                                                ))}
                                            </div>
                                            {macroNotice && (
                                                <div className="text-[10px] font-mono text-center text-cyan-300 bg-cyan-950/80 rounded py-1 border border-cyan-800">
                                                    {macroNotice}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* PAGE 5: TECH MODE (TFT) */}
                                    {activePage === 'tech' && (
                                        <div className="h-full flex flex-col justify-between text-xs">
                                            <div className="bg-slate-900 p-2 rounded border border-slate-800 flex justify-between items-center">
                                                <span className="font-bold text-amber-400">TECHNICIAN MENU</span>
                                                <span className="text-[10px] font-mono text-slate-400">ESP32-S3 FreeRTOS</span>
                                            </div>

                                            {/* Jog Controls */}
                                            <div className="grid grid-cols-3 gap-1 my-1">
                                                <button onClick={() => handleJog('Y', 1)} className="p-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded font-bold text-center">Y+</button>
                                                <button onClick={() => handleJog('Z', 1)} className="p-2 bg-slate-800 hover:bg-slate-700 text-emerald-300 rounded font-bold text-center">Z+</button>
                                                <button onClick={() => handleJog('X', -1)} className="p-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded font-bold text-center">X-</button>
                                                <button onClick={() => handleJog('Y', -1)} className="p-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded font-bold text-center">Y-</button>
                                                <button onClick={() => handleJog('Z', -1)} className="p-2 bg-slate-800 hover:bg-slate-700 text-emerald-300 rounded font-bold text-center">Z-</button>
                                                <button onClick={() => handleJog('X', 1)} className="p-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded font-bold text-center">X+</button>
                                            </div>

                                            <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
                                                <span>X:{position.x}</span>
                                                <span>Y:{position.y}</span>
                                                <span>Z:{position.z}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* TFT Bottom Navigation Bar (Height 50px - One Screen One Decision) */}
                                <div className="h-12 bg-slate-900 border-t border-slate-800 grid grid-cols-5 gap-0.5 p-1 text-[10px] font-bold">
                                    <button
                                        onClick={() => setActivePage('home')}
                                        className={`flex flex-col items-center justify-center rounded transition-all ${
                                            activePage === 'home' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40' : 'text-slate-400 hover:text-slate-200'
                                        }`}
                                    >
                                        <Home className="w-4 h-4" />
                                        <span>HOME</span>
                                    </button>

                                    <button
                                        onClick={() => setActivePage('files')}
                                        className={`flex flex-col items-center justify-center rounded transition-all ${
                                            activePage === 'files' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40' : 'text-slate-400 hover:text-slate-200'
                                        }`}
                                    >
                                        <FolderOpen className="w-4 h-4" />
                                        <span>FILES</span>
                                    </button>

                                    <button
                                        onClick={() => setActivePage('running')}
                                        className={`flex flex-col items-center justify-center rounded transition-all ${
                                            activePage === 'running' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40' : 'text-slate-400 hover:text-slate-200'
                                        }`}
                                    >
                                        <Play className="w-4 h-4" />
                                        <span>RUN</span>
                                    </button>

                                    <button
                                        onClick={() => setActivePage('macro')}
                                        className={`flex flex-col items-center justify-center rounded transition-all ${
                                            activePage === 'macro' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40' : 'text-slate-400 hover:text-slate-200'
                                        }`}
                                    >
                                        <Zap className="w-4 h-4" />
                                        <span>MACRO</span>
                                    </button>

                                    {/* Tech Mode Hold Button */}
                                    <button
                                        onMouseDown={startTechHold}
                                        onMouseUp={cancelTechHold}
                                        onMouseLeave={cancelTechHold}
                                        onTouchStart={startTechHold}
                                        onTouchEnd={cancelTechHold}
                                        className={`flex flex-col items-center justify-center rounded relative overflow-hidden transition-all ${
                                            activePage === 'tech' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' : 'text-slate-400 hover:text-slate-200'
                                        }`}
                                    >
                                        {techHoldProgress > 0 && (
                                            <div 
                                                className="absolute bottom-0 left-0 bg-amber-500 h-1 transition-all" 
                                                style={{ width: `${techHoldProgress}%` }}
                                            ></div>
                                        )}
                                        <Wrench className="w-4 h-4" />
                                        <span>TECH</span>
                                    </button>
                                </div>
                            </div>
                            <div className="mt-2 text-[10px] text-slate-400 font-mono text-center">
                                Tip: Hold <b>TECH</b> button for 3s to unlock Technician Mode
                            </div>
                        </div>
                    </div>
                ) : (

                    /* ---------------------------------------------------------------- */
                    /* WEB INDUSTRIAL VIEW (FULL RESPONSIVE DASHBOARD MODE)             */
                    /* ---------------------------------------------------------------- */
                    <div className="w-full max-w-7xl space-y-6 my-2">

                        {/* NAV TAB BAR FOR WEB VIEW */}
                        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 p-2 rounded-2xl border border-slate-800 shadow-lg">
                            <div className="flex flex-wrap gap-2">
                                <button
                                    onClick={() => setActivePage('home')}
                                    className={`px-5 py-2.5 rounded-xl font-extrabold text-sm flex items-center gap-2 transition-all ${
                                        activePage === 'home' 
                                            ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20' 
                                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                                    }`}
                                >
                                    <Home className="w-4 h-4" />
                                    <span>HOME DASHBOARD</span>
                                </button>

                                <button
                                    onClick={() => setActivePage('files')}
                                    className={`px-5 py-2.5 rounded-xl font-extrabold text-sm flex items-center gap-2 transition-all ${
                                        activePage === 'files' 
                                            ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20' 
                                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                                    }`}
                                >
                                    <FolderOpen className="w-4 h-4" />
                                    <span>FILE MANAGER</span>
                                </button>

                                <button
                                    onClick={() => setActivePage('running')}
                                    className={`px-5 py-2.5 rounded-xl font-extrabold text-sm flex items-center gap-2 transition-all ${
                                        activePage === 'running' 
                                            ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20' 
                                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                                    }`}
                                >
                                    <Play className="w-4 h-4" />
                                    <span>RUNNING JOB</span>
                                </button>

                                <button
                                    onClick={() => setActivePage('macro')}
                                    className={`px-5 py-2.5 rounded-xl font-extrabold text-sm flex items-center gap-2 transition-all ${
                                        activePage === 'macro' 
                                            ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20' 
                                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                                    }`}
                                >
                                    <Zap className="w-4 h-4" />
                                    <span>MACRO PANEL</span>
                                </button>

                                <button
                                    onMouseDown={startTechHold}
                                    onMouseUp={cancelTechHold}
                                    onMouseLeave={cancelTechHold}
                                    onTouchStart={startTechHold}
                                    onTouchEnd={cancelTechHold}
                                    className={`px-5 py-2.5 rounded-xl font-extrabold text-sm flex items-center gap-2 relative overflow-hidden transition-all ${
                                        activePage === 'tech' 
                                            ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20' 
                                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                                    }`}
                                >
                                    {techHoldProgress > 0 && (
                                        <div 
                                            className="absolute bottom-0 left-0 bg-amber-400 h-1 transition-all" 
                                            style={{ width: `${techHoldProgress}%` }}
                                        ></div>
                                    )}
                                    <Wrench className="w-4 h-4" />
                                    <span>TECH MODE {techUnlocked ? '(UNLOCKED)' : '(HOLD 3S)'}</span>
                                </button>
                            </div>

                            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-400">
                                {renderMachineStatusBadge()}
                            </div>
                        </div>

                        {/* PAGE 1: HOME DASHBOARD (WEB VIEW) */}
                        {activePage === 'home' && (
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                                {/* LEFT MAIN CARD: MACHINE READY & PRIMARY ACTION */}
                                <div className="lg:col-span-2 bg-slate-900/90 rounded-3xl p-6 border border-slate-800 shadow-xl flex flex-col justify-between gap-6">
                                    <div>
                                        <div className="flex items-center justify-between mb-4">
                                            <span className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest bg-cyan-950/80 px-3 py-1 rounded-full border border-cyan-800">
                                                PHILOSOPHY: ONE SCREEN ONE DECISION
                                            </span>
                                            <span className="text-xs font-mono text-slate-400">Target Display: 3.5" TFT LVGL</span>
                                        </div>

                                        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-wide">
                                            MGT-CNC SMART CONTROLLER
                                        </h2>
                                        <p className="text-sm text-slate-400 mt-1">
                                            "CNC yang mudah digunakan seperti printer. Bebas laptop & terminal rumit."
                                        </p>
                                    </div>

                                    {/* LAST JOB HIGHLIGHT CARD */}
                                    <div className="bg-slate-950/80 rounded-2xl p-5 border border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
                                        <div className="flex items-center gap-4">
                                            <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                                                <FileCode className="w-8 h-8" />
                                            </div>
                                            <div>
                                                <div className="text-xs font-mono text-slate-400 uppercase">Selected Job</div>
                                                <div className="text-xl font-extrabold text-white">{currentFile.name}</div>
                                                <div className="text-xs text-slate-400 mt-0.5">
                                                    Material: <span className="text-slate-200">{currentFile.material}</span> • Tool: <span className="text-slate-200">{currentFile.tool}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="text-right sm:border-l sm:border-slate-800 sm:pl-6">
                                            <div className="text-xs font-mono text-slate-400 uppercase">Estimated Runtime</div>
                                            <div className="text-2xl font-black font-mono text-amber-400">{currentFile.estimatedTime}</div>
                                            <div className="text-xs text-slate-500 mt-0.5">{currentFile.lines.toLocaleString()} G-code lines</div>
                                        </div>
                                    </div>

                                    {/* BIG PRIMARY TOUCH BUTTONS (Min 60px height touch targets) */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <button
                                            onClick={handleStartClick}
                                            className="h-20 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xl shadow-xl shadow-emerald-500/25 flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02] active:scale-95 border border-emerald-300/40"
                                        >
                                            <Play className="w-8 h-8 fill-slate-950" />
                                            <span>START JOB NOW</span>
                                        </button>

                                        <button
                                            onClick={() => setActivePage('macro')}
                                            className="h-20 rounded-2xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 font-black text-lg shadow-lg flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02] active:scale-95"
                                        >
                                            <Zap className="w-7 h-7 text-cyan-400" />
                                            <span>MACRO SHORTCUTS</span>
                                        </button>
                                    </div>

                                    {/* CLEAN DESIGN RULE BANNER */}
                                    <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/60 text-xs text-slate-400 flex items-center gap-3">
                                        <Info className="w-5 h-5 text-cyan-400 shrink-0" />
                                        <span>
                                            <b>Operator Clean Design:</b> Parameter teknis rumit (UART log, Baudrate, Feedrate override, Raw G-code stream) disembunyikan dari layar Home ini agar operator bisa memproses kerjaan kurang dari 5 menit.
                                        </span>
                                    </div>
                                </div>

                                {/* RIGHT SIDEBAR: COMMERCIAL PRODUCT HIGHLIGHTS & MAINTENANCE */}
                                <div className="space-y-6">

                                    {/* MACHINE IDENTITY CARD */}
                                    <div className="bg-slate-900/90 rounded-3xl p-5 border border-slate-800 shadow-xl space-y-4">
                                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                                            <h3 className="font-extrabold text-sm text-slate-200 flex items-center gap-2">
                                                <Cpu className="w-4 h-4 text-cyan-400" />
                                                <span>MACHINE IDENTITY</span>
                                            </h3>
                                            <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/30">
                                                Industrial Cert
                                            </span>
                                        </div>

                                        <div className="space-y-2.5 text-xs font-mono">
                                            <div className="flex justify-between">
                                                <span className="text-slate-400">Model:</span>
                                                <span className="font-bold text-white">MGT Router 1325</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-400">Serial No:</span>
                                                <span className="font-bold text-cyan-300">MGT-1325-PRO-9842</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-400">Firmware:</span>
                                                <span className="font-bold text-amber-400">v3.0.0-LVGL (FreeRTOS)</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-400">Controller:</span>
                                                <span className="font-bold text-emerald-400">ESP32-S3 N16R8</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* MAINTENANCE REMINDER CARD */}
                                    <div className="bg-slate-900/90 rounded-3xl p-5 border border-slate-800 shadow-xl space-y-4">
                                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                                            <h3 className="font-extrabold text-sm text-slate-200 flex items-center gap-2">
                                                <Wrench className="w-4 h-4 text-amber-400" />
                                                <span>MAINTENANCE REMINDERS</span>
                                            </h3>
                                            <span className="text-[10px] font-mono text-amber-400">Due Soon</span>
                                        </div>

                                        {/* Spindle Cleaning */}
                                        <div className="space-y-1.5">
                                            <div className="flex justify-between text-xs">
                                                <span className="text-slate-300 font-bold">Spindle Cleaning & Collet</span>
                                                <span className="font-mono text-amber-400">{spindleHours} / 50 hrs</span>
                                            </div>
                                            <div className="w-full bg-slate-950 rounded-full h-2 border border-slate-800 overflow-hidden">
                                                <div className="bg-amber-400 h-full rounded-full" style={{ width: `${(spindleHours / 50) * 100}%` }}></div>
                                            </div>
                                        </div>

                                        {/* Axis Lubrication */}
                                        <div className="space-y-1.5">
                                            <div className="flex justify-between text-xs">
                                                <span className="text-slate-300 font-bold">Linear Rail Lubrication</span>
                                                <span className="font-mono text-emerald-400">{leadScrewHours} / 100 hrs</span>
                                            </div>
                                            <div className="w-full bg-slate-950 rounded-full h-2 border border-slate-800 overflow-hidden">
                                                <div className="bg-emerald-400 h-full rounded-full" style={{ width: `${(leadScrewHours / 100) * 100}%` }}></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* PAGE 2: FILE MANAGER (WEB VIEW) */}
                        {activePage === 'files' && (
                            <div className="bg-slate-900/90 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-6">
                                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                                    <div>
                                        <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                                            <FolderOpen className="w-6 h-6 text-cyan-400" />
                                            <span>SD CARD G-CODE FILE MANAGER</span>
                                        </h2>
                                        <p className="text-xs text-slate-400 mt-1">
                                            Pilih file yang ingin dieksekusi oleh mesin. Setiap file dilengkapi estimasi waktu & spesifikasi tool.
                                        </p>
                                    </div>
                                    <button 
                                        onClick={() => setUartLogs(prev => [...prev, '[SD] Uploading file from Web Dashboard...'])}
                                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 rounded-xl font-bold text-xs flex items-center gap-2"
                                    >
                                        <Download className="w-4 h-4" />
                                        <span>UPLOAD NEW G-CODE</span>
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {gcodeFiles.map(file => (
                                        <div
                                            key={file.id}
                                            className={`p-5 rounded-2xl border transition-all flex flex-col justify-between gap-4 ${
                                                currentFile.id === file.id
                                                    ? 'bg-slate-950 border-cyan-500 shadow-lg shadow-cyan-500/10'
                                                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold">
                                                        NC
                                                    </div>
                                                    <div>
                                                        <h4 className="font-extrabold text-base text-white">{file.name}</h4>
                                                        <span className="text-xs font-mono text-slate-400">{file.size} • {file.lines.toLocaleString()} lines</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800 text-xs space-y-1 font-mono">
                                                <div className="flex justify-between">
                                                    <span className="text-slate-400">Est. Time:</span>
                                                    <span className="text-amber-400 font-bold">{file.estimatedTime}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-slate-400">Material:</span>
                                                    <span className="text-slate-200">{file.material}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-slate-400">Recommended Tool:</span>
                                                    <span className="text-cyan-300">{file.tool}</span>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between gap-2 pt-2">
                                                <button
                                                    onClick={() => {
                                                        setCurrentFile(file);
                                                        handleStartClick();
                                                    }}
                                                    className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm shadow-md flex items-center justify-center gap-2"
                                                >
                                                    <Play className="w-4 h-4 fill-slate-950" />
                                                    <span>SELECT & START</span>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* PAGE 3: RUNNING JOB (WEB VIEW) */}
                        {activePage === 'running' && (
                            <div className="bg-slate-900/90 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-6">
                                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                                    <div>
                                        <div className="text-xs font-mono text-slate-400 uppercase">ACTIVE JOB MONITOR</div>
                                        <h2 className="text-2xl font-black text-white flex items-center gap-3 mt-1">
                                            <span>{currentFile.name}</span>
                                            {renderMachineStatusBadge()}
                                        </h2>
                                    </div>

                                    <div className="text-right font-mono">
                                        <div className="text-xs text-slate-400">ELAPSED / TOTAL</div>
                                        <div className="text-xl font-bold text-amber-400">
                                            {formatTime(elapsedSeconds)} / {currentFile.estimatedTime}
                                        </div>
                                    </div>
                                </div>

                                {/* PROGRESS BAR DISPLAY */}
                                <div className="space-y-3 bg-slate-950 p-6 rounded-2xl border border-slate-800">
                                    <div className="flex justify-between items-center text-sm font-mono font-bold">
                                        <span className="text-slate-300">CUTTING PROGRESS</span>
                                        <span className="text-cyan-400 text-2xl font-black">{jobProgress}%</span>
                                    </div>
                                    <div className="w-full bg-slate-900 rounded-full h-8 border border-slate-800 p-1 overflow-hidden shadow-inner">
                                        <div 
                                            className="bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 h-full rounded-full transition-all duration-300 shadow-lg shadow-cyan-500/40 flex items-center justify-end pr-3 text-[10px] font-mono font-black text-slate-950"
                                            style={{ width: `${jobProgress}%` }}
                                        >
                                            {jobProgress > 10 && `${jobProgress}%`}
                                        </div>
                                    </div>
                                </div>

                                {/* LARGE TOUCH CONTROL BUTTONS */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <button
                                        onClick={handlePauseJob}
                                        className={`h-20 rounded-2xl font-black text-xl flex items-center justify-center gap-3 transition-all shadow-xl active:scale-95 ${
                                            jobState === 'PAUSED'
                                                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                                                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                        }`}
                                    >
                                        {jobState === 'PAUSED' ? <Play className="w-8 h-8 fill-slate-950" /> : <Pause className="w-8 h-8 fill-slate-950" />}
                                        <span>{jobState === 'PAUSED' ? 'RESUME JOB' : 'PAUSE JOB'}</span>
                                    </button>

                                    <button
                                        onClick={handleStopJob}
                                        className="h-20 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xl flex items-center justify-center gap-3 shadow-xl active:scale-95 transition-all"
                                    >
                                        <Square className="w-8 h-8 fill-white" />
                                        <span>ABORT & STOP</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* PAGE 4: MACRO PANEL (WEB VIEW) */}
                        {activePage === 'macro' && (
                            <div className="bg-slate-900/90 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-6">
                                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                                    <div>
                                        <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                                            <Zap className="w-6 h-6 text-cyan-400" />
                                            <span>PRODUCTION MACRO SHORTCUTS</span>
                                        </h2>
                                        <p className="text-xs text-slate-400 mt-1">
                                            Tombol otomatisasi sekali tekan untuk mempercepat operasional workshop.
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {macros.map(m => (
                                        <button
                                            key={m.id}
                                            onClick={() => handleExecuteMacro(m)}
                                            className={`p-5 rounded-2xl text-slate-950 font-black flex flex-col justify-between gap-3 shadow-lg transition-all transform hover:scale-[1.02] active:scale-95 ${m.color}`}
                                        >
                                            <div className="flex items-center justify-between w-full">
                                                <span className="text-3xl">{m.icon}</span>
                                                <span className="text-[10px] font-mono px-2 py-0.5 bg-black/30 text-white rounded">
                                                    G-CODE
                                                </span>
                                            </div>
                                            <div className="text-left">
                                                <div className="text-lg font-black tracking-wide text-white">{m.name}</div>
                                                <div className="text-xs text-white/80 font-mono mt-0.5">{m.command}</div>
                                            </div>
                                        </button>
                                    ))}
                                </div>

                                {/* DESKTOP MACRO CREATOR */}
                                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
                                    <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                                        <Plus className="w-4 h-4 text-cyan-400" />
                                        <span>CREATE CUSTOM MACRO (WEB CONFIGURATOR)</span>
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <input 
                                            type="text" 
                                            placeholder="Macro Name (e.g. DUST ON)" 
                                            value={newMacroName} 
                                            onChange={e => setNewMacroName(e.target.value)} 
                                            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white font-bold"
                                        />
                                        <input 
                                            type="text" 
                                            placeholder="G-Code Command (e.g. M8)" 
                                            value={newMacroCmd} 
                                            onChange={e => setNewMacroCmd(e.target.value)} 
                                            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white font-mono"
                                        />
                                        <button 
                                            onClick={handleAddMacro}
                                            className="py-2 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs"
                                        >
                                            SAVE MACRO
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* PAGE 5: TECH MODE (WEB VIEW) */}
                        {activePage === 'tech' && (
                            <div className="bg-slate-900/90 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-6">
                                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                                    <div>
                                        <div className="text-xs font-mono text-amber-400 uppercase font-bold">HIDDEN TECHNICIAN MENU</div>
                                        <h2 className="text-2xl font-black text-white flex items-center gap-2 mt-0.5">
                                            <Wrench className="w-6 h-6 text-amber-400" />
                                            <span>TECH MODE & CALIBRATION</span>
                                        </h2>
                                    </div>
                                    <span className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full font-mono text-xs font-bold border border-amber-500/40">
                                        🔒 HOLD 3S UNLOCKED
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                                    {/* JOGGING & ZEROING CONTROLLER */}
                                    <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
                                        <h3 className="text-sm font-extrabold text-slate-200">MANUAL JOGGING CONTROLLER</h3>
                                        <div className="grid grid-cols-3 gap-2">
                                            <div></div>
                                            <button onClick={() => handleJog('Y', 1)} className="py-3 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-extrabold rounded-xl text-sm">Y+</button>
                                            <div></div>
                                            <button onClick={() => handleJog('X', -1)} className="py-3 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-extrabold rounded-xl text-sm">X-</button>
                                            <button onClick={() => handleJog('Y', -1)} className="py-3 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-extrabold rounded-xl text-sm">Y-</button>
                                            <button onClick={() => handleJog('X', 1)} className="py-3 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-extrabold rounded-xl text-sm">X+</button>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 pt-2">
                                            <button onClick={() => handleJog('Z', 1)} className="py-2.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 font-extrabold rounded-xl text-xs">Z+ (RAISE)</button>
                                            <button onClick={() => handleJog('Z', -1)} className="py-2.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 font-extrabold rounded-xl text-xs">Z- (LOWER)</button>
                                        </div>
                                    </div>

                                    {/* LIVE UART CONSOLE */}
                                    <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 flex flex-col justify-between gap-3">
                                        <h3 className="text-sm font-extrabold text-slate-200 flex items-center gap-2">
                                            <Terminal className="w-4 h-4 text-emerald-400" />
                                            <span>LIVE UART & GRBL LOG STREAM</span>
                                        </h3>

                                        <div className="bg-black p-3 rounded-xl border border-slate-800 font-mono text-[11px] text-emerald-400 h-40 overflow-y-auto space-y-1">
                                            {uartLogs.map((log, idx) => (
                                                <div key={idx}>{log}</div>
                                            ))}
                                        </div>

                                        <div className="flex gap-2">
                                            <input 
                                                type="text" 
                                                placeholder="Send raw G-code / command (e.g. $$ or $X)..." 
                                                value={customGCodeCmd} 
                                                onChange={e => setCustomGCodeCmd(e.target.value)} 
                                                onKeyDown={e => {
                                                    if (e.key === 'Enter' && customGCodeCmd) {
                                                        setUartLogs(prev => [...prev, `> ${customGCodeCmd}`, '[GRBL] ok']);
                                                        setCustomGCodeCmd('');
                                                    }
                                                }}
                                                className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white font-mono"
                                            />
                                            <button 
                                                onClick={() => {
                                                    if (customGCodeCmd) {
                                                        setUartLogs(prev => [...prev, `> ${customGCodeCmd}`, '[GRBL] ok']);
                                                        setCustomGCodeCmd('');
                                                    }
                                                }}
                                                className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl"
                                            >
                                                SEND
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* ------------------------------------------------------------------ */}
            {/* SAFETY UX MODAL: START CONFIRMATION                                */}
            {/* ------------------------------------------------------------------ */}
            {showStartConfirmation && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-slate-900 border-2 border-emerald-500 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center gap-3 text-emerald-400 border-b border-slate-800 pb-3">
                            <CheckCircle2 className="w-8 h-8" />
                            <div>
                                <h3 className="text-xl font-black text-white">READY TO CUT?</h3>
                                <p className="text-xs text-slate-400">Konfirmasi keselamatan sebelum menyalakan spindle.</p>
                            </div>
                        </div>

                        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs font-mono">
                            <div className="flex justify-between"><span className="text-slate-400">File Name:</span><span className="font-bold text-white">{currentFile.name}</span></div>
                            <div className="flex justify-between"><span className="text-slate-400">Material:</span><span className="text-cyan-300 font-bold">{currentFile.material}</span></div>
                            <div className="flex justify-between"><span className="text-slate-400">Tool Needed:</span><span className="text-amber-300 font-bold">{currentFile.tool}</span></div>
                            <div className="flex justify-between"><span className="text-slate-400">Est. Time:</span><span className="text-emerald-400 font-bold">{currentFile.estimatedTime}</span></div>
                        </div>

                        <div className="space-y-2 text-xs">
                            <div className="font-bold text-slate-200">Safety Checklist:</div>
                            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                                <input type="checkbox" checked={safetyChecklist.clamping} onChange={e => setSafetyChecklist({...safetyChecklist, clamping: e.target.checked})} className="rounded text-cyan-500" />
                                <span>Benda kerja sudah dijepit kencang (Workpiece clamped securely)</span>
                            </label>
                            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                                <input type="checkbox" checked={safetyChecklist.dustExtractor} onChange={e => setSafetyChecklist({...safetyChecklist, dustExtractor: e.target.checked})} className="rounded text-cyan-500" />
                                <span>Dust Extractor / Kaca mata keselamatan siap</span>
                            </label>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2">
                            <button
                                onClick={() => setShowStartConfirmation(false)}
                                className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-extrabold text-sm"
                            >
                                CANCEL
                            </button>
                            <button
                                onClick={confirmAndStartJob}
                                className="py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
                            >
                                <Play className="w-5 h-5 fill-slate-950" />
                                <span>START CUTTING</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ------------------------------------------------------------------ */}
            {/* SAFETY UX MODAL: ERROR / ALARM MANAGEMENT                        */}
            {/* ------------------------------------------------------------------ */}
            {showErrorModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-slate-900 border-2 border-rose-500 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
                        <div className="flex items-center gap-3 text-rose-500 border-b border-slate-800 pb-3">
                            <AlertTriangle className="w-8 h-8 animate-bounce" />
                            <div>
                                <h3 className="text-xl font-black text-white">⚠️ MACHINE STOPPED</h3>
                                <p className="text-xs text-rose-400 font-mono">Alarm Status Activated</p>
                            </div>
                        </div>

                        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs">
                            <div className="font-bold text-rose-300">Possible Causes:</div>
                            <ul className="list-disc list-inside text-slate-300 space-y-1">
                                <li>Limit switch triggered on X/Y/Z axis</li>
                                <li>Emergency stop hardware button pressed</li>
                                <li>Serial communication dropped</li>
                            </ul>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2">
                            <button
                                onClick={() => setShowErrorModal(false)}
                                className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-extrabold text-sm"
                            >
                                CLOSE
                            </button>
                            <button
                                onClick={handleResetAlarm}
                                className="py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2"
                            >
                                <Unlock className="w-4 h-4" />
                                <span>RESET ALARM ($X)</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ------------------------------------------------------------------ */}
            {/* ARCHITECTURE & SPECS SPECIFICATION MODAL                           */}
            {/* ------------------------------------------------------------------ */}
            {showArchDocModal && (
                <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
                    <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-4xl w-full p-6 space-y-6 shadow-2xl my-8">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                            <div>
                                <h2 className="text-xl font-black text-white flex items-center gap-2">
                                    <FileCode className="w-6 h-6 text-cyan-400" />
                                    <span>MGT-CNC MASTER ARCHITECTURE & LVGL SPECS</span>
                                </h2>
                                <p className="text-xs text-slate-400 mt-1">Dokumentasi lengkap LVGL, ESP32-S3 FreeRTOS, G-Code & Macro Engine</p>
                            </div>
                            <button 
                                onClick={() => setShowArchDocModal(false)}
                                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl"
                            >
                                CLOSE
                            </button>
                        </div>

                        <div className="space-y-6 text-xs text-slate-300 max-h-[70vh] overflow-y-auto pr-2">
                            {/* LVGL IMPLEMENTATION PLAN */}
                            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
                                <h3 className="text-sm font-extrabold text-cyan-400">1. LVGL 8.x C++ Implementation Code (ESP32-S3 + TFT_eSPI)</h3>
                                <pre className="bg-slate-900 p-4 rounded-xl text-[11px] font-mono text-emerald-400 overflow-x-auto border border-slate-800">
{`// LVGL 8.3 UI Code Snippet for MGT-CNC 3.5" (480x320)
#include <lvgl.h>
#include <TFT_eSPI.h>

void create_home_screen() {
    lv_obj_t * scr = lv_obj_create(NULL);
    lv_scr_load(scr);

    // Title Badge
    lv_obj_t * label_status = lv_label_create(scr);
    lv_label_set_text(label_status, "MGT-CNC  🟢 MACHINE READY");
    lv_obj_align(label_status, LV_ALIGN_TOP_LEFT, 15, 10);

    // Big Start Button (Minimum 60px height touch target)
    lv_obj_t * btn_start = lv_btn_create(scr);
    lv_obj_set_size(btn_start, 210, 75);
    lv_obj_align(btn_start, LV_ALIGN_CENTER, -110, 20);
    lv_obj_set_style_bg_color(btn_start, lv_palette_main(LV_PALETTE_GREEN), 0);

    lv_obj_t * lbl_start = lv_label_create(btn_start);
    lv_label_set_text(lbl_start, "🚀 START JOB");
    lv_obj_center(lbl_start);
}`}
                                </pre>
                            </div>

                            {/* G-CODE & MACRO ENGINE */}
                            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
                                <h3 className="text-sm font-extrabold text-cyan-400">2. G-Code & Macro Engine Architecture</h3>
                                <p>ESP32-S3 bertindak sebagai Smart Sender dengan antrean FreeRTOS queue:</p>
                                <div className="p-3 bg-slate-900 rounded-xl font-mono text-[11px] text-amber-300">
                                    SD Card (/GCODE/file.nc) ➔ Line Buffer (256B) ➔ Command Queue (16 Tasks) ➔ UART (43/44) ➔ GRBL Motion Controller
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* DEVICE REGISTER WIZARD MODAL */}
            <DeviceRegisterWizard isOpen={wizardOpen} onClose={() => setWizardOpen(false)} />
        </div>
    );
}
