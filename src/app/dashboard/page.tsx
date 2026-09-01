'use client';

import React, { useState, useEffect } from 'react';
import { Cpu, Activity, AlertTriangle, Play, Pause, CheckCircle2, XCircle, RefreshCw, ShieldCheck } from 'lucide-react';

export default function DashboardPage() {
    const [fleetData, setFleetData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const fetchFleet = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/fleet');
            const data = await res.json();
            if (data.success) {
                setFleetData(data);
            }
        } catch (err) {
            console.error('Failed to fetch fleet:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFleet();
        const interval = setInterval(fetchFleet, 10000); // Auto-refresh every 10s (Real-time-ish)
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="p-8 max-w-7xl mx-auto min-h-screen text-slate-100">
            {/* Top Navigation / Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-100 flex items-center gap-3">
                        <Activity className="w-8 h-8 text-cyan-400" /> Machine Fleet Dashboard
                    </h1>
                    <p className="text-slate-400 text-sm mt-1">
                        Visibilitas real-time operasional armada mesin CNC MGT-CNC terhubung.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <a
                        href="/control"
                        className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-extrabold text-xs rounded-lg shadow-lg shadow-cyan-500/20 flex items-center gap-2 transition-all"
                    >
                        <Cpu className="w-4 h-4" /> 🎮 Buka Segmen A: MGT-CNC CONTROL
                    </a>
                    <button 
                        onClick={fetchFleet} 
                        className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-2 border border-slate-700 transition-all"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
                    </button>
                    <span className="hidden sm:flex items-center gap-2 text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full text-xs font-semibold">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Sync Active
                    </span>
                </div>
            </div>

            {/* Segmen A Quick Switch Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border border-cyan-500/30 p-5 rounded-2xl mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xl">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-cyan-500/20 text-cyan-400 rounded-xl border border-cyan-500/30 font-bold text-2xl">
                        🎮
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="font-extrabold text-lg text-slate-100">Segmen A: MGT-CNC CONTROL ENGINE</h3>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 uppercase">OpenBuilds Adaptation</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                            Aplikasi kontroler CNC industri: Visualizer Toolpath 2D, G-Code Runner, DRO Readout, Jogging Pad, dan JavaScript Macro Sandbox.
                        </p>
                    </div>
                </div>
                <a
                    href="/control"
                    className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg shadow-cyan-500/20 flex items-center gap-2 transition-all shrink-0 uppercase tracking-wider"
                >
                    <Cpu className="w-4 h-4" /> Masuk Ke Segmen A Control Engine &rarr;
                </a>
            </div>

            {/* Metric KPI Cards Banner */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
                    <div className="text-slate-400 text-xs font-mono uppercase mb-1">Total Registered Fleet</div>
                    <div className="text-3xl font-extrabold text-cyan-400">{fleetData?.stats?.totalDevices || 4} <span className="text-sm font-normal text-slate-400">Unit</span></div>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
                    <div className="text-slate-400 text-xs font-mono uppercase mb-1">Online Connection Status</div>
                    <div className="text-3xl font-extrabold text-emerald-400">{fleetData?.stats?.onlineDevices || 3} <span className="text-sm font-normal text-slate-400">Online</span></div>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
                    <div className="text-slate-400 text-xs font-mono uppercase mb-1">Currently Running Jobs</div>
                    <div className="text-3xl font-extrabold text-indigo-400">{fleetData?.stats?.runningDevices || 1} <span className="text-sm font-normal text-slate-400">Active</span></div>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
                    <div className="text-slate-400 text-xs font-mono uppercase mb-1">Critical Alarms & Offline</div>
                    <div className="text-3xl font-extrabold text-rose-400">{fleetData?.stats?.alarmDevices || 2} <span className="text-sm font-normal text-slate-400">Attn Req</span></div>
                </div>
            </div>

            {/* Fleet Machines Overview Grid */}
            <h2 className="text-xl font-bold mb-4 text-slate-200 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-cyan-400" /> Active CNC Machines Overview
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 mb-8">
                {fleetData?.devices?.map((dev: any) => (
                    <div 
                        key={dev.deviceId} 
                        className={`bg-slate-900 border rounded-xl p-6 transition-all relative ${
                            dev.machineState === 'ALARM' || dev.status === 'OFFLINE'
                                ? 'border-rose-500/40 shadow-lg shadow-rose-950/20'
                                : 'border-slate-800 hover:border-slate-700'
                        }`}
                    >
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-lg font-bold text-slate-100">{dev.machineId}</h3>
                                    <span className="text-xs px-2 py-0.5 rounded font-mono bg-slate-800 text-slate-400 border border-slate-700">
                                        {dev.deviceId}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-400 mt-0.5">{dev.profileName}</p>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                                    dev.status === 'ONLINE'
                                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                                }`}>
                                    <span className={`w-2 h-2 rounded-full ${dev.status === 'ONLINE' ? 'bg-emerald-400' : 'bg-rose-400'}`}></span>
                                    {dev.status}
                                </span>
                            </div>
                        </div>

                        {/* State & Progress Section */}
                        <div className="bg-slate-950 p-4 rounded-lg border border-slate-800/80 mb-4 space-y-3">
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-400">Operational State:</span>
                                <span className={`font-bold px-2 py-0.5 rounded ${
                                    dev.machineState === 'RUNNING' ? 'bg-indigo-500/20 text-indigo-300' :
                                    dev.machineState === 'ALARM' ? 'bg-rose-500/20 text-rose-300 animate-pulse' :
                                    dev.machineState === 'IDLE' ? 'bg-slate-800 text-slate-300' : 'bg-slate-800 text-slate-400'
                                }`}>
                                    {dev.machineState}
                                </span>
                            </div>

                            {dev.machineState === 'RUNNING' && (
                                <div>
                                    <div className="flex justify-between text-xs mb-1">
                                        <span className="text-slate-400">Current Job: <strong className="text-slate-200">{dev.currentJob}</strong></span>
                                        <span className="text-cyan-400 font-mono font-bold">{dev.progressPercent}%</span>
                                    </div>
                                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                                        <div className="bg-gradient-to-r from-cyan-500 to-indigo-500 h-full transition-all duration-500" style={{ width: `${dev.progressPercent}%` }}></div>
                                    </div>
                                </div>
                            )}

                            {dev.machineState === 'ALARM' && (
                                <div className="text-xs text-rose-400 bg-rose-950/40 p-2 rounded border border-rose-900 flex items-center gap-2">
                                    <AlertTriangle className="w-4 h-4 shrink-0" />
                                    <span>CRITICAL ALARM: Hard Limit / Emergency Override Active!</span>
                                </div>
                            )}
                        </div>

                        {/* Health & Telemetry Metrics */}
                        <div className="flex justify-between items-center text-xs text-slate-400">
                            <div>
                                Health Score: <strong className={dev.healthScore >= 80 ? 'text-emerald-400' : dev.healthScore >= 50 ? 'text-amber-400' : 'text-rose-400'}>{dev.healthScore}% ({dev.healthCategory})</strong>
                            </div>
                            <div>
                                Uptime: <span className="font-mono text-slate-300">{Math.floor(dev.uptimeSeconds / 3600)}h {Math.floor((dev.uptimeSeconds % 3600) / 60)}m</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
