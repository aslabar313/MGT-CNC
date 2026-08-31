import { NextResponse } from 'next/server';

let mockMaintenanceLogs = [
    {
        id: 'mnt-101',
        deviceId: 'DEV-MGT-ESP32-001',
        machineId: 'MGT-CNC-001',
        technicianName: 'Budi Santoso',
        actionTaken: 'Kalibrasi Axis X/Y/Z & Pembersihan Lead Screw',
        notes: 'Semua axis bergerak lancar, backlash diatur ke <0.02mm.',
        maintenanceDate: new Date(Date.now() - 172800000).toISOString()
    },
    {
        id: 'mnt-102',
        deviceId: 'DEV-MGT-ESP32-002',
        machineId: 'MGT-CNC-002',
        technicianName: 'Agus Wijaya',
        actionTaken: 'Ganti Nozzle & Check Grounding Plasma',
        notes: 'Pemasangan grounding baru untuk mencegah interference pada ESP32-S3.',
        maintenanceDate: new Date(Date.now() - 604800000).toISOString()
    }
];

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const machineId = searchParams.get('machineId');

    let filtered = mockMaintenanceLogs;
    if (machineId) {
        filtered = filtered.filter(m => m.machineId === machineId);
    }

    return NextResponse.json({ success: true, logs: filtered });
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { machineId, deviceId, technicianName, actionTaken, notes } = body;

        if (!machineId || !technicianName || !actionTaken) {
            return NextResponse.json(
                { success: false, error: 'Missing required fields: machineId, technicianName, actionTaken' },
                { status: 400 }
            );
        }

        const newRecord = {
            id: `mnt-${Date.now()}`,
            deviceId: deviceId || 'DEV-MGT-ESP32-001',
            machineId,
            technicianName,
            actionTaken,
            notes: notes || '',
            maintenanceDate: new Date().toISOString()
        };

        mockMaintenanceLogs.unshift(newRecord);

        return NextResponse.json({
            success: true,
            log: newRecord,
            message: 'Maintenance record created successfully'
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
