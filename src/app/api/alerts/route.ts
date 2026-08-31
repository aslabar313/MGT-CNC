import { NextResponse } from 'next/server';

let mockAlerts = [
    {
        id: 'alt-001',
        deviceId: 'DEV-MGT-ESP32-003',
        machineId: 'MGT-CNC-003',
        severity: 'CRITICAL',
        title: 'Hard Limit Switch Triggered',
        message: 'X-Axis limit switch hit during execution of logo_engrave.gcode at line 142.',
        status: 'ACTIVE',
        createdAt: new Date(Date.now() - 600000).toISOString()
    },
    {
        id: 'alt-002',
        deviceId: 'DEV-MGT-ESP32-004',
        machineId: 'MGT-CNC-004',
        severity: 'WARNING',
        title: 'Device Heartbeat Timeout (Offline)',
        message: 'No heartbeat received for over 90 seconds. Controller marked offline.',
        status: 'ACTIVE',
        createdAt: new Date(Date.now() - 3600000).toISOString()
    },
    {
        id: 'alt-003',
        deviceId: 'DEV-MGT-ESP32-001',
        machineId: 'MGT-CNC-001',
        severity: 'INFO',
        title: 'Routine Spindle Maintenance Advisory',
        message: 'Spindle operating hours reached 500 hours. Recommended bearing check.',
        status: 'ACKNOWLEDGED',
        acknowledgedBy: 'Teknisi Budi',
        createdAt: new Date(Date.now() - 86400000).toISOString()
    }
];

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const machineId = searchParams.get('machineId');
    const severity = searchParams.get('severity');

    let filtered = mockAlerts;
    if (machineId) {
        filtered = filtered.filter(a => a.machineId === machineId);
    }
    if (severity) {
        filtered = filtered.filter(a => a.severity === severity);
    }

    return NextResponse.json({ success: true, alerts: filtered });
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { alertId, action, user } = body; // action: 'ACKNOWLEDGE' or 'RESOLVE'

        const alertIndex = mockAlerts.findIndex(a => a.id === alertId);
        if (alertIndex === -1) {
            return NextResponse.json({ success: false, error: 'Alert not found' }, { status: 404 });
        }

        if (action === 'ACKNOWLEDGE') {
            mockAlerts[alertIndex].status = 'ACKNOWLEDGED';
            mockAlerts[alertIndex].acknowledgedBy = user || 'Admin User';
        } else if (action === 'RESOLVE') {
            mockAlerts[alertIndex].status = 'RESOLVED';
        }

        return NextResponse.json({
            success: true,
            alert: mockAlerts[alertIndex],
            message: `Alert ${alertId} status updated to ${mockAlerts[alertIndex].status}`
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
