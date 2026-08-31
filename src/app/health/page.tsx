'use client';

import React, { useState, useEffect } from 'react';
import { HeartPulse, ShieldCheck, AlertOctagon, Activity, CheckCircle, TrendingUp, Cpu } from 'lucide-react';

export default function HealthPage() {
    const [devices, setDevices] = useState<any[]>([]);

    useEffect(() => {
        fetch('/api/fleet')
            .then(res => res.json())
            .then(data => {
                if (data.success) setDevices(data.devices);
            })
            .catch(console.error);
    }, []);

    return (
        <div className="p-8 max-w-7xl mx-auto min-h-screen text-slate-100">
            <div className="mb-8">
                <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-3 text-slate-100">
                    <HeartPulse className="w-8 h-8 text-emerald-400" /> Machine Health Monitoring
                </h1>
                <p className="text-slate-400 text-sm mt-1">
                    Indikator kesehatan visual per mesin CNC berbasis telemetri controller & histori alarm.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {devices.map((dev) => (
                    <div key={dev.deviceId} className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="text-xl font-bold text-slate-100">{dev.machineId}</h3>
                                <p className="text-xs text-slate-400 font-mono">{dev.deviceId} • {dev.profileName}</p>
                            </div>
                            <div className="text-right">
                                <div className={`text-4xl font-extrabold font-mono ${
                                    dev.healthScore >= 80 ? 'text-emerald-400' :
                                    dev.healthScore >= 50 ? 'text-amber-400' : 'text-rose-400'
                                }`}>
                                    {dev.healthScore}<span className="text-lg font-normal">%</span>
                                </div>
                                <span className={`text-xs px-2.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                                    dev.healthCategory === 'GOOD' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' :
                                    dev.healthCategory === 'WARNING' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' :
                                    'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                                }`}>
                                    {dev.healthCategory}
                                </span>
                            </div>
                        </div>

                        {/* Health Score Breakdown Factors */}
                        <div className="space-y-3 bg-slate-950 p-4 rounded-lg border border-slate-800 text-xs mb-6">
                            <div>
                                <div className="flex justify-between text-slate-400 mb-1">
                                    <span>Availability & Heartbeat Uptime (40%)</span>
                                    <span className="text-slate-200 font-bold">{dev.status === 'ONLINE' ? '100%' : '0%'}</span>
                                </div>
                                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                    <div className={`h-full ${dev.status === 'ONLINE' ? 'bg-emerald-400' : 'bg-rose-500'}`} style={{ width: dev.status === 'ONLINE' ? '100%' : '0%' }}></div>
                                </div>
                            </div>

                            <div>
                                <div className="flex justify-between text-slate-400 mb-1">
                                    <span>Controller Safety & Alarm Record (40%)</span>
                                    <span className="text-slate-200 font-bold">{dev.machineState === 'ALARM' ? '25%' : '100%'}</span>
                                </div>
                                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                    <div className={`h-full ${dev.machineState === 'ALARM' ? 'bg-rose-500' : 'bg-emerald-400'}`} style={{ width: dev.machineState === 'ALARM' ? '25%' : '100%' }}></div>
                                </div>
                            </div>

                            <div>
                                <div className="flex justify-between text-slate-400 mb-1">
                                    <span>Connection Stability Rate (20%)</span>
                                    <span className="text-slate-200 font-bold">95%</span>
                                </div>
                                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                    <div className="bg-cyan-400 h-full" style={{ width: '95%' }}></div>
                                </div>
                            </div>
                        </div>

                        {/* Recent Event Log */}
                        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <Activity className="w-4 h-4 text-cyan-400" /> Recent Event Trend
                        </h4>
                        <div className="space-y-2 text-xs font-mono">
                            {dev.recentEvents?.map((evt: any, i: number) => (
                                <div key={i} className="flex gap-2 text-slate-400 bg-slate-950/60 p-2 rounded border border-slate-800/60">
                                    <span className="text-cyan-400 font-bold">[{evt.timestamp}]</span>
                                    <span>{evt.event}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
