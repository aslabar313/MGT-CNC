import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { deviceId, deviceToken, uptimeSeconds, heapFreeBytes, rssiDbm } = body;

        if (!deviceId) {
            return NextResponse.json({ success: false, error: 'Missing deviceId' }, { status: 400 });
        }

        console.log(`[API /device/heartbeat] Heartbeat received from ${deviceId}: uptime=${uptimeSeconds}s, heapFree=${heapFreeBytes}B, rssi=${rssiDbm}dBm`);

        return NextResponse.json({
            success: true,
            status: 'ONLINE',
            timestamp: new Date().toISOString()
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
