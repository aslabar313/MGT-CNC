import { NextResponse } from 'next/server';

// Mock fleet data store providing real-time-ish data for SaaS Dashboard
export const mockDevices = [
    {
        deviceId: 'DEV-MGT-ESP32-001',
        machineId: 'MGT-CNC-001',
        profileName: 'Router Mill Standard',
        status: 'ONLINE',
        machineState: 'RUNNING',
        currentJob: 'bracket_v2.gcode',
        progressPercent: 68.5,
        uptimeSeconds: 14200,
        firmwareVersion: '0.1.0-m4',
        lastHeartbeat: new Date().toISOString(),
        healthScore: 92, // Good
        healthCategory: 'GOOD',
        activeAlertsCount: 0,
        recentEvents: [
            { timestamp: '10:14:02', event: 'Job Execution Started (bracket_v2.gcode)' },
            { timestamp: '10:10:00', event: 'Device Heartbeat Received (Online)' }
        ]
    },
    {
        deviceId: 'DEV-MGT-ESP32-002',
        machineId: 'MGT-CNC-002',
        profileName: 'Heavy Plasma Cutter',
        status: 'ONLINE',
        machineState: 'IDLE',
        currentJob: '-',
        progressPercent: 0,
        uptimeSeconds: 84000,
        firmwareVersion: '0.1.0-m4',
        lastHeartbeat: new Date().toISOString(),
        healthScore: 85, // Good
        healthCategory: 'GOOD',
        activeAlertsCount: 0,
        recentEvents: [
            { timestamp: '09:45:12', event: 'Job Completed (sheet_plate_v1.gcode)' }
        ]
    },
    {
        deviceId: 'DEV-MGT-ESP32-003',
        machineId: 'MGT-CNC-003',
        profileName: 'Mini Precision Engraver',
        status: 'ONLINE',
        machineState: 'ALARM',
        currentJob: 'logo_engrave.gcode',
        progressPercent: 24.1,
        uptimeSeconds: 3200,
        firmwareVersion: '0.1.0-m4',
        lastHeartbeat: new Date().toISOString(),
        healthScore: 45, // Critical
        healthCategory: 'CRITICAL',
        activeAlertsCount: 1,
        recentEvents: [
            { timestamp: '10:18:22', event: 'ALARM CODE 3: Hard limit triggered on X-Axis' }
        ]
    },
    {
        deviceId: 'DEV-MGT-ESP32-004',
        machineId: 'MGT-CNC-004',
        profileName: 'Laser Cutter Pro 80W',
        status: 'OFFLINE',
        machineState: 'DISCONNECTED',
        currentJob: '-',
        progressPercent: 0,
        uptimeSeconds: 0,
        firmwareVersion: '0.0.9-legacy',
        lastHeartbeat: new Date(Date.now() - 3600000).toISOString(),
        healthScore: 60, // Warning
        healthCategory: 'WARNING',
        activeAlertsCount: 1,
        recentEvents: [
            { timestamp: '09:12:00', event: 'Heartbeat Timeout - Marked OFFLINE by SaaS' }
        ]
    }
];

export async function GET() {
    const totalCount = mockDevices.length;
    const onlineCount = mockDevices.filter(d => d.status === 'ONLINE').length;
    const runningCount = mockDevices.filter(d => d.machineState === 'RUNNING').length;
    const alarmCount = mockDevices.filter(d => d.machineState === 'ALARM' || d.activeAlertsCount > 0).length;

    return NextResponse.json({
        success: true,
        stats: {
            totalDevices: totalCount,
            onlineDevices: onlineCount,
            runningDevices: runningCount,
            alarmDevices: alarmCount
        },
        devices: mockDevices
    });
}
