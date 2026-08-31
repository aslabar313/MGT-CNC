'use client';

import React, { useState, useEffect } from 'react';
import { Wrench, Plus, Calendar, User, FileText, CheckCircle2 } from 'lucide-react';

export default function MaintenancePage() {
    const [logs, setLogs] = useState<any[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({
        machineId: 'MGT-CNC-001',
        technicianName: '',
        actionTaken: '',
        notes: ''
    });

    const fetchLogs = async () => {
        try {
            const res = await fetch('/api/maintenance');
            const data = await res.json();
            if (data.success) setLogs(data.logs);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/maintenance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            const data = await res.json();
            if (data.success) {
                setShowModal(false);
                setForm({ machineId: 'MGT-CNC-001', technicianName: '', actionTaken: '', notes: '' });
                fetchLogs();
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
                        <Wrench className="w-8 h-8 text-cyan-400" /> Maintenance & Service Log
                    </h1>
                    <p className="text-slate-400 text-sm mt-1">
                        Pencatatan riwayat pemeliharaan & tindakan teknisi terpusat per mesin.
                    </p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-2 transition-all shadow-lg shadow-cyan-500/20"
                >
                    <Plus className="w-4 h-4" /> Tambah Record Maintenance
                </button>
            </div>

            {/* Maintenance History Timeline */}
            <div className="space-y-4">
                {logs.map((log) => (
                    <div key={log.id} className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-all">
                        <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-3">
                                <span className="px-3 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 text-xs font-bold font-mono rounded-lg">
                                    {log.machineId}
                                </span>
                                <h3 className="text-lg font-bold text-slate-100">{log.actionTaken}</h3>
                            </div>
                            <span className="text-xs text-slate-400 font-mono flex items-center gap-1.5 bg-slate-950 px-3 py-1 rounded border border-slate-800">
                                <Calendar className="w-3.5 h-3.5 text-cyan-400" /> {new Date(log.maintenanceDate).toLocaleDateString()}
                            </span>
                        </div>

                        <p className="text-slate-300 text-xs mb-4 leading-relaxed">{log.notes}</p>

                        <div className="flex items-center justify-between text-xs text-slate-400 font-mono border-t border-slate-800/80 pt-3">
                            <span className="flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5 text-slate-400" /> Teknisi Penanggung Jawab: <strong className="text-slate-200">{log.technicianName}</strong>
                            </span>
                            <span className="text-emerald-400 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Service Record Verified
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Add Record Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl max-w-lg w-full">
                        <h2 className="text-xl font-bold mb-4 text-slate-100 flex items-center gap-2">
                            <Wrench className="w-5 h-5 text-cyan-400" /> Catat Maintenance Baru
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                            <div>
                                <label className="block text-slate-400 mb-1 font-semibold">Pilih Mesin:</label>
                                <select 
                                    value={form.machineId}
                                    onChange={(e) => setForm({ ...form, machineId: e.target.value })}
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded p-2.5 outline-none focus:border-cyan-500 font-mono"
                                >
                                    <option value="MGT-CNC-001">MGT-CNC-001 (Router Mill Standard)</option>
                                    <option value="MGT-CNC-002">MGT-CNC-002 (Heavy Plasma Cutter)</option>
                                    <option value="MGT-CNC-003">MGT-CNC-003 (Mini Precision Engraver)</option>
                                    <option value="MGT-CNC-004">MGT-CNC-004 (Laser Cutter Pro 80W)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-slate-400 mb-1 font-semibold">Nama Teknisi:</label>
                                <input 
                                    type="text" 
                                    required 
                                    placeholder="Contoh: Budi Santoso"
                                    value={form.technicianName}
                                    onChange={(e) => setForm({ ...form, technicianName: e.target.value })}
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded p-2.5 outline-none focus:border-cyan-500"
                                />
                            </div>
                            <div>
                                <label className="block text-slate-400 mb-1 font-semibold">Tindakan / Pemeliharaan:</label>
                                <input 
                                    type="text" 
                                    required 
                                    placeholder="Contoh: Ganti Bearing Spindle & Lubrikasi Lead Screw"
                                    value={form.actionTaken}
                                    onChange={(e) => setForm({ ...form, actionTaken: e.target.value })}
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded p-2.5 outline-none focus:border-cyan-500"
                                />
                            </div>
                            <div>
                                <label className="block text-slate-400 mb-1 font-semibold">Catatan / Detail Tambahan:</label>
                                <textarea 
                                    rows={3} 
                                    placeholder="Detail hasil pemeriksaan atau part yang diganti..."
                                    value={form.notes}
                                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded p-2.5 outline-none focus:border-cyan-500"
                                />
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button 
                                    type="button" 
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-lg transition-all"
                                >
                                    Batal
                                </button>
                                <button 
                                    type="submit" 
                                    className="flex-1 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg transition-all"
                                >
                                    Simpan Record
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
