'use client';

import React, { useState, useEffect } from 'react';
import { Cpu, Plus, Settings, RefreshCw, Key, ShieldCheck, CheckCircle, Wifi } from 'lucide-react';

export default function DevicesPage() {
    const [devices, setDevices] = useState<any[]>([]);
    const [showRegisterModal, setShowRegisterModal] = useState(false);
    const [regForm, setRegForm] = useState({
        deviceId: `DEV-MGT-ESP32-00${Math.floor(Math.random() * 90 + 10)}`,
        machineId: 'MGT-CNC-005',
        profileName: 'Router Mill Custom',
        deviceToken: 'token_sec_' + Math.random().toString(36).substring(7)
    });

    const fetchDevices = async () => {
        try {
            const res = await fetch('/api/fleet');
            const data = await res.json();
            if (data.success) setDevices(data.devices);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchDevices();
    }, []);

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/device/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...regForm, firmwareVersion: '0.1.0-m4' })
            });
            const data = await res.json();
            if (data.success) {
                setShowRegisterModal(false);
                fetchDevices();
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="p-8 max-w-7xl mx-auto min-h-screen text-slate-100">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-3 text-slate-100">
                        <Cpu className="w-8 h-8 text-cyan-400" /> Device & Inventory Management
                    </h1>
                    <p className="text-slate-400 text-sm mt-1">
                        Pendaftaran controller baru, verifikasi identitas, dan status firmware unit.
                    </p>
                </div>
                <button 
                    onClick={() => setShowRegisterModal(true)}
                    className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-2 transition-all shadow-lg shadow-cyan-500/20"
                >
                    <Plus className="w-4 h-4" /> Registrasi Device Baru
                </button>
            </div>

            {/* Device Inventory List */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden mb-8">
                <div className="p-4 bg-slate-950 border-b border-slate-800 font-bold text-xs text-slate-300 flex justify-between items-center">
                    <span>REGISTERED CONTROLLERS FLEET INVENTORY</span>
                    <span className="text-slate-500 font-mono">Total Unit: {devices.length}</span>
                </div>
                <div className="divide-y divide-slate-800 text-xs">
                    {devices.map((dev) => (
                        <div key={dev.deviceId} className="p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-slate-800/40 transition-all">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                                    <Cpu className="w-6 h-6 text-cyan-400" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <h3 className="font-bold text-slate-100 text-sm">{dev.machineId}</h3>
                                        <span className="font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                                            {dev.deviceId}
                                        </span>
                                    </div>
                                    <p className="text-slate-400 text-xs">{dev.profileName}</p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-6 text-slate-400 font-mono">
                                <div>
                                    Firmware: <strong className="text-slate-200">{dev.firmwareVersion}</strong>
                                </div>
                                <div>
                                    Heartbeat Interval: <strong className="text-cyan-400">30s</strong>
                                </div>
                                <div>
                                    Status: <span className={`font-bold px-2 py-0.5 rounded ${
                                        dev.status === 'ONLINE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                                    }`}>{dev.status}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Register Device Modal */}
            {showRegisterModal && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl max-w-lg w-full">
                        <h2 className="text-xl font-bold mb-4 text-slate-100 flex items-center gap-2">
                            <Key className="w-5 h-5 text-cyan-400" /> Commissioning / Registrasi Device Baru
                        </h2>
                        <form onSubmit={handleRegister} className="space-y-4 text-xs">
                            <div>
                                <label className="block text-slate-400 mb-1 font-semibold">Device ID (Unik):</label>
                                <input 
                                    type="text" 
                                    required 
                                    value={regForm.deviceId}
                                    onChange={(e) => setRegForm({ ...regForm, deviceId: e.target.value })}
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 font-mono rounded p-2.5 outline-none focus:border-cyan-500"
                                />
                            </div>
                            <div>
                                <label className="block text-slate-400 mb-1 font-semibold">Machine ID Name:</label>
                                <input 
                                    type="text" 
                                    required 
                                    value={regForm.machineId}
                                    onChange={(e) => setRegForm({ ...regForm, machineId: e.target.value })}
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 font-mono rounded p-2.5 outline-none focus:border-cyan-500"
                                />
                            </div>
                            <div>
                                <label className="block text-slate-400 mb-1 font-semibold">Profil Mesin / Kategori:</label>
                                <input 
                                    type="text" 
                                    required 
                                    value={regForm.profileName}
                                    onChange={(e) => setRegForm({ ...regForm, profileName: e.target.value })}
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded p-2.5 outline-none focus:border-cyan-500"
                                />
                            </div>
                            <div>
                                <label className="block text-slate-400 mb-1 font-semibold">Kredensial Security Token:</label>
                                <input 
                                    type="text" 
                                    required 
                                    readOnly
                                    value={regForm.deviceToken}
                                    className="w-full bg-slate-950 border border-slate-700 text-cyan-400 font-mono rounded p-2.5 outline-none"
                                />
                                <p className="text-[10px] text-slate-500 mt-1">Token ini dimasukkan ke file config.json per-device sesuai ADR-005.</p>
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button 
                                    type="button" 
                                    onClick={() => setShowRegisterModal(false)}
                                    className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-lg transition-all"
                                >
                                    Batal
                                </button>
                                <button 
                                    type="submit" 
                                    className="flex-1 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg transition-all"
                                >
                                    Register Unit
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
