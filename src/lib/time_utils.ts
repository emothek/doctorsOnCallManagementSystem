
export type TimeInterval = { start: number; end: number }; // Minutes from 00:00

// Parse "08h-14h", "08h30-16h30" into ranges
export function parseTimeRange(timeStr: string): TimeInterval[] {
    if (!timeStr || timeStr === '-') return [];

    // Remove whitespace and split
    const [startStr, endStr] = timeStr.replace(/\s/g, '').split('-');
    if (!startStr || !endStr) return [];

    const parseMinutes = (t: string) => {
        const [h, m] = t.split('h');
        return parseInt(h) * 60 + (m ? parseInt(m) : 0);
    };

    const start = parseMinutes(startStr);
    const end = parseMinutes(endStr);

    if (end < start) {
        // Overnight shift: 20h-08h => [1200, 1440] AND [0, 480]
        return [
            { start: start, end: 1440 }, // Until midnight
            { start: 0, end: end }       // From midnight
        ];
    }

    return [{ start, end }];
}

export function rangeOverlaps(a: TimeInterval, b: TimeInterval): boolean {
    return a.start < b.end && a.end > b.start;
}

export function hasOverlap(timeA: string, timeB: string): boolean {
    const rangesA = parseTimeRange(timeA);
    const rangesB = parseTimeRange(timeB);

    for (const rA of rangesA) {
        for (const rB of rangesB) {
            if (rangeOverlaps(rA, rB)) return true;
        }
    }
    return false;
}
