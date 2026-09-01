'use client';

import React, { useState } from 'react';
import { Cpu, Download, Copy, Check, ShieldCheck, Sparkles, X, Terminal, Settings } from 'lucide-react';

interface DeviceRegisterWizardProps {
    isOpen: boolean;
    onClose: () => void;
    onDeviceRegistered?: (deviceData: any) => void;
}

export default function DeviceRegisterWizard({ isOpen, onClose, onDeviceRegistered }: DeviceRegisterWizardProps) {
    const [step, setStep] = useState<1 | 2>(1);
    const [formData, setFormData] = useState({
        deviceId: `MGT-CNC-${Math.floor(1000 + Math.random() * 9000)}`,
        machineName: 'Mill-Master Pro 3040',
        machineProfile: '3-Axis CNC Router',
        category: 'Woodworking',
        controllerType: 'GRBL 1.1h',
        baudRate: 115200,
        stepX: 400,
        stepY: 400,
        stepZ: 800,
        wifiSsid: 'MGT_FACTORY_WIFI',
        wifiPassword: 'Password123'
    });

    const [loading, setLoading] = useState(false);
    const [generatedCode, setGeneratedCode] = useState<string>('');
    const [downloadFileName, setDownloadFileName] = useState<string>('mgt_firmware.ino');
    const [deviceToken, setDeviceToken] = useState<string>('');
    const [copied, setCopied] = useState(false);

    if (!isOpen) return null;

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch('/api/device/firmware-gen', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            const data = await res.json();
            if (data.success) {
                setGeneratedCode(data.code);
                setDownloadFileName(data.filename);
                setDeviceToken(data.deviceToken);
                setStep(2);
                if (onDeviceRegistered) {
                    onDeviceRegistered({
                        deviceId: formData.deviceId,
                        machineName: formData.machineName,
                        machineProfile: formData.machineProfile,
                        category: formData.category,
                        deviceToken: data.deviceToken
                    });
                }
            }
        } catch (err) {
            console.error('Failed to generate firmware:', err);
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(generatedCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const downloadInoFile = () => {
        const element = document.createElement('a');
        const file = new Blob([generatedCode], { type: 'text/plain' });
        element.href = URL.createObjectURL(file);
        element.download = downloadFileName;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden text-slate-100 my-8">
                {/* Modal Header */}
                <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                            <Cpu className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                                Machine Onboarding & Auto-Firmware Generator
                            </h2>
                            <p className="text-xs text-slate-400">
                                {step === 1 ? 'Langkah 1: Registrasi Spesifikasi Mesin Unique' : 'Langkah 2: Download Code Arduino IDE Ready'}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Modal Body */}
                <div className="p-6">
                    {step === 1 ? (
                        <form onSubmit={handleGenerate} className="space-y-5">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">Device ID (Unique ID)</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.deviceId}
                                        onChange={(e) => setFormData({ ...formData, deviceId: e.target.value })}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
                                    />
                                    <p className="text-[10px] text-slate-500 mt-1">ID identifikasi unik hardware controller ESP32.</p>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">Nama Mesin</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.machineName}
                                        onChange={(e) => setFormData({ ...formData, machineName: e.target.value })}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">Profil Mesin</label>
                                    <select
                                        value={formData.machineProfile}
                                        onChange={(e) => setFormData({ ...formData, machineProfile: e.target.value })}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
                                    >
                                        <option value="3-Axis CNC Router">3-Axis CNC Router</option>
                                        <option value="Laser Engraver 40W">Laser Engraver 40W</option>
                                        <option value="Plasma Cutter CNC">Plasma Cutter CNC</option>
                                        <option value="PCB Precision Milling">PCB Precision Milling</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">Kategori Workload</label>
                                    <select
                                        value={formData.category}
                                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
                                    >
                                        <option value="Woodworking">Woodworking & MDF</option>
                                        <option value="PCB Milling">PCB Electronics</option>
                                        <option value="Metalwork">Metalworking (Aluminum/Steel)</option>
                                        <option value="Prototyping">Prototyping & Acrylic</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">Baud Rate & Controller</label>
                                    <div className="flex gap-2">
                                        <select
                                            value={formData.baudRate}
                                            onChange={(e) => setFormData({ ...formData, baudRate: Number(e.target.value) })}
                                            className="w-1/2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
                                        >
                                            <option value={115200}>115200 Baud</option>
                                            <option value={250000}>250000 Baud</option>
                                            <option value={57600}>57600 Baud</option>
                                        </select>
                                        <select
                                            value={formData.controllerType}
                                            onChange={(e) => setFormData({ ...formData, controllerType: e.target.value })}
                                            className="w-1/2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
                                        >
                                            <option value="GRBL 1.1h">GRBL 1.1h</option>
                                            <option value="GrblHAL">GrblHAL (32-bit)</option>
                                            <option value="FluidNC">FluidNC</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">WiFi Credentials</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <input
                                            type="text"
                                            placeholder="SSID"
                                            value={formData.wifiSsid}
                                            onChange={(e) => setFormData({ ...formData, wifiSsid: e.target.value })}
                                            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                                        />
                                        <input
                                            type="password"
                                            placeholder="Password"
                                            value={formData.wifiPassword}
                                            onChange={(e) => setFormData({ ...formData, wifiPassword: e.target.value })}
                                            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Stepper Calibration Inputs */}
                            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                                <div className="text-xs font-bold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
                                    <Settings className="w-3.5 h-3.5 text-cyan-400" /> Resolution Settings (Steps / mm)
                                </div>
                                <div className="grid grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-[11px] text-slate-400 mb-1">Axis X (Steps/mm)</label>
                                        <input
                                            type="number"
                                            value={formData.stepX}
                                            onChange={(e) => setFormData({ ...formData, stepX: Number(e.target.value) })}
                                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100 font-mono"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] text-slate-400 mb-1">Axis Y (Steps/mm)</label>
                                        <input
                                            type="number"
                                            value={formData.stepY}
                                            onChange={(e) => setFormData({ ...formData, stepY: Number(e.target.value) })}
                                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100 font-mono"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] text-slate-400 mb-1">Axis Z (Steps/mm)</label>
                                        <input
                                            type="number"
                                            value={formData.stepZ}
                                            onChange={(e) => setFormData({ ...formData, stepZ: Number(e.target.value) })}
                                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100 font-mono"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="px-4 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-all"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="px-5 py-2 text-xs font-bold bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 rounded-lg shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-2"
                                >
                                    <Sparkles className="w-4 h-4" /> {loading ? 'Memproses Firmware...' : 'Generate Firmware .INO'}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-4">
                            <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl flex items-center justify-between text-emerald-400 text-xs">
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="w-5 h-5 shrink-0" />
                                    <span>Kode firmware berhasil di-generate secara unik untuk <strong>{formData.deviceId}</strong>! Token Auth: <code className="bg-slate-900 px-2 py-0.5 rounded font-mono text-emerald-300">{deviceToken}</code></span>
                                </div>
                            </div>

                            <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 max-h-72 overflow-y-auto">
                                <pre className="whitespace-pre-wrap">{generatedCode}</pre>
                            </div>

                            <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
                                <button
                                    onClick={() => setStep(1)}
                                    className="px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-all"
                                >
                                    &larr; Edit Input Specs
                                </button>
                                <div className="flex gap-2">
                                    <button
                                        onClick={copyToClipboard}
                                        className="px-4 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition-all flex items-center gap-1.5"
                                    >
                                        {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                                        {copied ? 'Terkopi!' : 'Salin Kode'}
                                    </button>
                                    <button
                                        onClick={downloadInoFile}
                                        className="px-5 py-2 text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-1.5"
                                    >
                                        <Download className="w-4 h-4" /> Download ({downloadFileName})
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
