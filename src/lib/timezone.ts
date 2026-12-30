export const DEFAULT_TIMEZONE = "UTC";

const FALLBACK_TIMEZONES = [
    "UTC",
    "Asia/Karachi",
    "Asia/Dubai",
    "Asia/Kolkata",
    "Asia/Dhaka",
    "Asia/Riyadh",
    "Asia/Singapore",
    "Asia/Tokyo",
    "Asia/Shanghai",
    "Asia/Manila",
    "Asia/Jakarta",
    "Europe/London",
    "Europe/Paris",
    "Europe/Berlin",
    "Europe/Amsterdam",
    "Europe/Istanbul",
    "Europe/Moscow",
    "America/New_York",
    "America/Chicago",
    "America/Denver",
    "America/Los_Angeles",
    "America/Toronto",
    "America/Sao_Paulo",
    "Africa/Cairo",
    "Africa/Lagos",
    "Africa/Johannesburg",
    "Australia/Sydney",
    "Pacific/Auckland",
];

const TZ_STORAGE_KEY = "cortex_preferred_timezone";

export function isValidTimeZone(timeZone?: string | null): boolean {
    if (!timeZone || typeof timeZone !== "string" || !timeZone.trim()) return false;
    try {
        new Intl.DateTimeFormat("en-US", { timeZone: timeZone.trim() }).format(new Date(0));
        return true;
    } catch {
        return false;
    }
}

export function detectBrowserTimeZone(): string {
    try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (isValidTimeZone(tz)) return tz;
    } catch {
        // fallback below
    }
    return DEFAULT_TIMEZONE;
}

export function getSupportedTimeZones(): string[] {
    try {
        const intlWithValues = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] };
        if (typeof intlWithValues.supportedValuesOf === "function") {
            const list = intlWithValues.supportedValuesOf("timeZone");
            if (Array.isArray(list) && list.length > 0) {
                return list.includes("UTC") ? list : ["UTC", ...list];
            }
        }
    } catch {
        // fallback list
    }
    return FALLBACK_TIMEZONES;
}

export function getStoredPreferredTimeZone(): string {
    try {
        const cached = localStorage.getItem(TZ_STORAGE_KEY);
        if (isValidTimeZone(cached)) return cached!;
    } catch {
        // ignore storage restrictions
    }
    return detectBrowserTimeZone();
}

export function setStoredPreferredTimeZone(tz: string): void {
    if (!isValidTimeZone(tz)) return;
    try {
        localStorage.setItem(TZ_STORAGE_KEY, tz.trim());
    } catch {
        // ignore storage restrictions
    }
}

export function getLocalParts(dateInput: Date | string, timeZone: string) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(date.getTime())) return null;
    const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
    }).formatToParts(date);

    const pick = (t: string) => parts.find((p) => p.type === t)?.value || "";
    const rawHour = Number(pick("hour"));
    const hour = rawHour === 24 ? 0 : rawHour;
    return {
        year: Number(pick("year")),
        month: Number(pick("month")),
        day: Number(pick("day")),
        hour,
        minute: Number(pick("minute")),
        second: Number(pick("second")),
        timeZone: tz,
    };
}

export function getTimeZoneOffsetMs(dateInput: Date | string, timeZone: string): number {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const parts = getLocalParts(date, timeZone);
    if (!parts) return 0;
    const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    const rounded = Math.floor(date.getTime() / 1000) * 1000;
    return asUtc - rounded;
}

export function getUtcOffsetLabel(timeZone: string, dateInput: Date | string = new Date()): string {
    const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
    const offsetMin = Math.round(getTimeZoneOffsetMs(dateInput, tz) / 60_000);
    const sign = offsetMin >= 0 ? "+" : "-";
    const abs = Math.abs(offsetMin);
    return `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

export function formatInTimeZone(
    dateInput: Date | string | null | undefined,
    timeZone: string,
    options?: Intl.DateTimeFormatOptions
): string {
    if (!dateInput) return "";
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(date.getTime())) return "";
    const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
    return new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        ...options,
    }).format(date);
}

/**
 * Formats a UTC Date or ISO string into `YYYY-MM-DDTHH:mm` in the target IANA timezone
 * for direct binding to `<input type="datetime-local">`.
 */
export function formatDateTimeLocalInZone(dateInput: Date | string, timeZone: string): string {
    const parts = getLocalParts(dateInput, timeZone);
    if (!parts) return "";
    return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}T${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
}

/**
 * Converts a naive `YYYY-MM-DDTHH:mm` local value in `timeZone` into an exact UTC ISO string.
 * Uses two-pass offset convergence for DST transitions.
 */
export function zonedLocalToUtcIso(localValue: string, timeZone: string): string | null {
    const raw = (localValue || "").trim();
    if (!raw) return null;
    if (/(Z|[+-]\d{2}:?\d{2})$/i.test(raw)) {
        const parsed = new Date(raw);
        return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
    }
    const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (!match) {
        const fallback = new Date(raw);
        return Number.isNaN(fallback.getTime()) ? null : fallback.toISOString();
    }
    const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = Number(match[6] || 0);

    const wallMs = Date.UTC(year, month - 1, day, hour, minute, second);
    const offset1 = getTimeZoneOffsetMs(new Date(wallMs), tz);
    let candidateMs = wallMs - offset1;
    const offset2 = getTimeZoneOffsetMs(new Date(candidateMs), tz);
    if (offset2 !== offset1) {
        candidateMs = wallMs - offset2;
    }
    return new Date(candidateMs).toISOString();
}

export function formatTimeZoneOptionLabel(tz: string): string {
    return `${tz.replace(/_/g, " ")} (${getUtcOffsetLabel(tz)})`;
}

export function getDateKeyInTimeZone(dateInput: Date | string, timeZone: string): string {
    const parts = getLocalParts(dateInput, timeZone);
    if (!parts) return "";
    return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}
