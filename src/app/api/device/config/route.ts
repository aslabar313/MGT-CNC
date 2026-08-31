import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { deviceId, heartbeatIntervalSec, telemetryEnabled } = body;

        if (!deviceId) {
            return NextResponse.json({ success: false, error: 'Missing deviceId' }, { status: 400 });
        }

        console.log(`[API /device/config] Updated runtime config for ${deviceId}: heartbeat=${heartbeatIntervalSec}s, telemetry=${telemetryEnabled}`);

        return NextResponse.json({
            success: true,
            deviceId,
            updatedConfig: {
                heartbeatIntervalSec: heartbeatIntervalSec || 30,
                telemetryEnabled: telemetryEnabled !== undefined ? telemetryEnabled : true
            },
            message: 'Device runtime configuration synced to cloud'
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
