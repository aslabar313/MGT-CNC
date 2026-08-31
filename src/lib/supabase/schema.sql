-- MGT-CNC — Complete Database Schema (Milestone 3 IoT + Milestone 4 SaaS)

-- 1. Devices Table
CREATE TABLE IF NOT EXISTS public.devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(64) UNIQUE NOT NULL,
    machine_id VARCHAR(64) NOT NULL,
    profile_name VARCHAR(128) DEFAULT 'Router Mill Standard',
    token_hash VARCHAR(256) NOT NULL,
    firmware_version VARCHAR(32) DEFAULT '0.1.0-m4',
    status VARCHAR(32) DEFAULT 'OFFLINE', -- 'ONLINE', 'OFFLINE', 'UNREGISTERED'
    last_heartbeat TIMESTAMPTZ,
    heartbeat_interval_sec INT DEFAULT 30,
    telemetry_enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Heartbeats Table
CREATE TABLE IF NOT EXISTS public.heartbeats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(64) REFERENCES public.devices(device_id) ON DELETE CASCADE,
    uptime_seconds BIGINT NOT NULL DEFAULT 0,
    heap_free_bytes INT NOT NULL DEFAULT 0,
    rssi_dbm INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Telemetry Logs Table
CREATE TABLE IF NOT EXISTS public.telemetry_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(64) REFERENCES public.devices(device_id) ON DELETE CASCADE,
    event_type VARCHAR(32) NOT NULL, -- 'STATE_CHANGE', 'ALARM', 'JOB_PROGRESS'
    machine_state VARCHAR(32) NOT NULL, -- 'IDLE', 'RUNNING', 'PAUSED', 'ALARM', etc.
    job_name VARCHAR(128),
    progress_percent REAL DEFAULT 0.0,
    alarm_code INT DEFAULT 0,
    message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Alerts & Notifications Table (Milestone 4 Feature 7.3)
CREATE TABLE IF NOT EXISTS public.alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(64) REFERENCES public.devices(device_id) ON DELETE CASCADE,
    severity VARCHAR(16) NOT NULL DEFAULT 'WARNING', -- 'CRITICAL', 'WARNING', 'INFO'
    title VARCHAR(128) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'ACKNOWLEDGED', 'RESOLVED'
    acknowledged_by VARCHAR(64),
    acknowledged_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Maintenance Logs Table (Milestone 4 Feature 7.4)
CREATE TABLE IF NOT EXISTS public.maintenance_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(64) REFERENCES public.devices(device_id) ON DELETE CASCADE,
    technician_name VARCHAR(64) NOT NULL,
    action_taken VARCHAR(128) NOT NULL,
    notes TEXT,
    maintenance_date TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_devices_device_id ON public.devices(device_id);
CREATE INDEX IF NOT EXISTS idx_heartbeats_device_id_created ON public.heartbeats(device_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_telemetry_device_id_created ON public.telemetry_logs(device_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_device_id_status ON public.alerts(device_id, status);
CREATE INDEX IF NOT EXISTS idx_maintenance_device_id ON public.maintenance_logs(device_id);
