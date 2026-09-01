import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';

export const metadata: Metadata = {
    title: 'MGT-CNC | Smart CNC Monitoring SaaS Ecosystem',
    description: 'AI Cloud & Monitoring SaaS Platform for ESP32-S3 Smart CNC Controllers'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <head>
                <script src="https://cdn.tailwindcss.com"></script>
            </head>
            <body className="antialiased min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
                {/* Global SaaS Navigation Bar */}
                <header className="border-b border-slate-800 px-6 py-3.5 flex flex-col sm:flex-row justify-between items-center bg-slate-900/90 backdrop-blur sticky top-0 z-40 gap-4">
                    <div className="flex items-center gap-3">
                        <Link href="/control" className="font-extrabold text-xl tracking-wider text-cyan-400 flex items-center gap-2">
                            MGT-CNC <span className="text-xs px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono">SaaS Ecosystem</span>
                        </Link>
                    </div>

                    <nav className="flex flex-wrap gap-2 items-center text-xs font-bold">
                        {/* SEGMEN A DEDICATED BUTTON - Prominent High-Visibility Button */}
                        <Link 
                            href="/control" 
                            className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 via-sky-400 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-extrabold shadow-lg shadow-cyan-500/25 flex items-center gap-2 transition-all border border-cyan-300/40 transform hover:scale-105"
                        >
                            <span className="text-sm">🎮</span> SEGMEN A: MGT-CNC CONTROL
                        </Link>

                        <div className="h-5 w-px bg-slate-800 mx-1 hidden md:block"></div>

                        {/* SEGMEN B NAVIGATION LINKS */}
                        <span className="text-slate-500 text-[11px] font-mono uppercase tracking-wider hidden lg:inline-block">Segmen B:</span>
                        <Link href="/dashboard" className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-slate-800 transition-all">
                            Fleet Dashboard
                        </Link>
                        <Link href="/health" className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-slate-800 transition-all">
                            Machine Health
                        </Link>
                        <Link href="/alerts" className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-slate-800 transition-all">
                            Alert Center
                        </Link>
                        <Link href="/maintenance" className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-slate-800 transition-all">
                            Maintenance Log
                        </Link>
                        <Link href="/devices" className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-slate-800 transition-all">
                            Device Mgmt
                        </Link>
                    </nav>
                </header>

                <main className="flex-1">{children}</main>

                <footer className="border-t border-slate-800 py-6 text-center text-slate-500 text-xs font-mono">
                    © 2026 MGT-CNC SaaS Cloud Ecosystem — Milestone 4 CNC Monitoring SaaS
                </footer>
            </body>
        </html>
    );
}
