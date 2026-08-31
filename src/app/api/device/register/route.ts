import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { deviceId, machineId, deviceToken, firmwareVersion } = body;

        if (!deviceId || !machineId || !deviceToken) {
            return NextResponse.json(
                { success: false, error: 'Missing required fields: deviceId, machineId, deviceToken' },
                { status: 400 }
            );
        }

        // In a real environment, this validates against Supabase DB or token hash
        console.log(`[API /device/register] Registering device: ${deviceId} (${machineId}) fw: ${firmwareVersion}`);

        return NextResponse.json({
            success: true,
            status: 'REGISTERED',
            deviceId,
            machineId,
            sessionToken: `session-${Date.now()}-${deviceId}`,
            heartbeatIntervalSec: 30,
            message: 'Device successfully authenticated & registered'
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
