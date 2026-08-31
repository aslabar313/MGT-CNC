import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { deviceId, eventType, machineState, jobName, progressPercent, alarmCode, message, events } = body;

        if (!deviceId) {
            return NextResponse.json({ success: false, error: 'Missing deviceId' }, { status: 400 });
        }

        // Support both single telemetry event and batched events (offline buffer sync)
        if (Array.isArray(events)) {
            console.log(`[API /device/telemetry] Batched telemetry received from ${deviceId}: ${events.length} event(s)`);
        } else {
            console.log(`[API /device/telemetry] Telemetry event [${eventType}] state=${machineState} job=${jobName} progress=${progressPercent}% alarm=${alarmCode}`);
        }

        return NextResponse.json({
            success: true,
            syncedCount: Array.isArray(events) ? events.length : 1,
            timestamp: new Date().toISOString()
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
