'use client';

import React, { useState, useEffect } from 'react';
import { Bell, AlertTriangle, Info, CheckCircle2, Filter, ShieldAlert } from 'lucide-react';

export default function AlertsPage() {
    const [alerts, setAlerts] = useState<any[]>([]);
    const [filterSeverity, setFilterSeverity] = useState('ALL');

    const fetchAlerts = async () => {
        try {
            const res = await fetch('/api/alerts');
            const data = await res.json();
            if (data.success) setAlerts(data.alerts);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchAlerts();
    }, []);

    const handleAction = async (alertId: string, action: 'ACKNOWLEDGE' | 'RESOLVE') => {
        try {
            const res = await fetch('/api/alerts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ alertId, action, user: 'Admin User' })
            });
            const data = await res.json();
            if (data.success) {
                fetchAlerts();
            }
        } catch (err) {
            console.error(err);
        }
    };

    const filteredAlerts = alerts.filter(a => {
        if (filterSeverity !== 'ALL' && a.severity !== filterSeverity) return false;
        return true;
    });

    return (
        <div className="p-8 max-w-7xl mx-auto min-h-screen text-slate-100">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-3 text-slate-100">
                        <Bell className="w-8 h-8 text-amber-400" /> Alert & Notification Center
                    </h1>
                    <p className="text-slate-400 text-sm mt-1">
                        Notifikasi proaktif insiden mesin (alarm aktif & koneksi terputus).
                    </p>
                </div>

                {/* Severity Filter Dropdown */}
                <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-lg border border-slate-800">
                    <Filter className="w-4 h-4 text-slate-400" />
                    <span className="text-xs text-slate-400">Severity Filter:</span>
                    <select 
                        value={filterSeverity} 
                        onChange={(e) => setFilterSeverity(e.target.value)}
                        className="bg-slate-950 text-xs font-semibold text-slate-200 border border-slate-700 rounded px-2 py-1 outline-none focus:border-cyan-500"
                    >
                        <option value="ALL">All Severities</option>
                        <option value="CRITICAL">Critical Alarms</option>
                        <option value="WARNING">Warnings (Offline)</option>
                        <option value="INFO">Info / Advisories</option>
                    </select>
                </div>
            </div>

            {/* Alert Items List */}
            <div className="space-y-4">
                {filteredAlerts.length === 0 ? (
                    <div className="bg-slate-900 border border-slate-800 p-12 text-center rounded-xl text-slate-400">
                        <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                        <h3 className="text-lg font-bold text-slate-200">No Active Alerts</h3>
                        <p className="text-sm">Seluruh armada mesin beroperasi normal tanpa insiden terdeteksi.</p>
                    </div>
                ) : (
                    filteredAlerts.map((alt) => (
                        <div 
                            key={alt.id}
                            className={`p-6 rounded-xl border transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${
                                alt.severity === 'CRITICAL' ? 'bg-rose-950/20 border-rose-900/60' :
                                alt.severity === 'WARNING' ? 'bg-amber-950/20 border-amber-900/60' :
                                'bg-slate-900 border-slate-800'
                            }`}
                        >
                            <div className="flex items-start gap-4">
                                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 shrink-0 mt-0.5">
                                    {alt.severity === 'CRITICAL' ? <AlertTriangle className="w-6 h-6 text-rose-400" /> :
                                     alt.severity === 'WARNING' ? <ShieldAlert className="w-6 h-6 text-amber-400" /> :
                                     <Info className="w-6 h-6 text-cyan-400" />}
                                </div>
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className={`text-xs font-extrabold px-2 py-0.5 rounded ${
                                            alt.severity === 'CRITICAL' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                                            alt.severity === 'WARNING' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                                            'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                                        }`}>
                                            {alt.severity}
                                        </span>
                                        <h3 className="text-base font-bold text-slate-100">{alt.title}</h3>
                                    </div>
                                    <p className="text-xs text-slate-300 mb-2">{alt.message}</p>
                                    <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
                                        <span>Machine: <strong className="text-slate-200">{alt.machineId}</strong></span>
                                        <span>Time: {new Date(alt.createdAt).toLocaleTimeString()}</span>
                                        {alt.acknowledgedBy && <span>Acked by: <strong className="text-cyan-400">{alt.acknowledgedBy}</strong></span>}
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-2 w-full md:w-auto shrink-0">
                                {alt.status === 'ACTIVE' && (
                                    <button 
                                        onClick={() => handleAction(alt.id, 'ACKNOWLEDGE')}
                                        className="flex-1 md:flex-initial px-4 py-2 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold rounded-lg text-xs transition-all"
                                    >
                                        Acknowledge
                                    </button>
                                )}
                                {alt.status !== 'RESOLVED' && (
                                    <button 
                                        onClick={() => handleAction(alt.id, 'RESOLVE')}
                                        className="flex-1 md:flex-initial px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition-all"
                                    >
                                        Resolve Alert
                                    </button>
                                )}
                                {alt.status === 'RESOLVED' && (
                                    <span className="px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold rounded">
                                        RESOLVED
                                    </span>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
