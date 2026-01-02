import React, { useState, useMemo, useEffect } from 'react';
import {
    format,
    startOfMonth,
    endOfMonth,
    eachDayOfInterval,
    addMonths,
    subMonths,
    isWeekend
} from 'date-fns';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { fr } from 'date-fns/locale';
import { HEADER_CONFIG, getShiftTime, type ShiftDefinition } from '../lib/header_config';
import { supabase } from '../lib/supabase';
import { hasOverlap } from '../lib/time_utils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

type BookedSlot = {
    shift_name: string;
    date: string;
    initials: string;
    tour_number: number;
    user_id: string;
};

export function ShiftMatrix() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedSlot, setSelectedSlot] = useState<{ date: string, shift: ShiftDefinition, time: string } | null>(null);
    const [currentUser, setCurrentUser] = useState<any>(null);
    const queryClient = useQueryClient();

    // Load User
    useEffect(() => {
        supabase.auth.getUser().then(({ data }) => setCurrentUser(data.user));
    }, []);

    // 1. Fetch Header Config (Cached)
    const { data: headerConfig = [] } = useQuery({
        queryKey: ['headerConfig'],
        queryFn: async () => {
            const { data: season } = await supabase
                .from('booking_season')
                .select('header_config')
                .eq('is_active', true)
                .maybeSingle();

            if (season?.header_config?.shifts) {
                const flatShifts = season.header_config.shifts;
                const groups: Record<string, any> = {};
                const ORDER = ['REGULATION', 'GOLFS', 'DRANCY', 'MMG_DRANCY', 'EPINAY', 'OTHER'];

                flatShifts.forEach((s: any) => {
                    if (!groups[s.type]) {
                        groups[s.type] = {
                            elem: s.label || s.type,
                            type: s.type,
                            properties: { stack: [] }
                        };
                    }
                    groups[s.type].properties.stack.push({
                        name: s.name,
                        elem: s.type,
                        parameter: {
                            semaine: s.time,
                            samedi: s.time,
                            dimanche_ferie: s.time,
                            bgcolor: getColorForType(s.type)
                        }
                    });
                });

                return ORDER
                    .filter(key => groups[key])
                    .map(key => ({
                        elem: key,
                        properties: groups[key].properties
                    }));
            }
            return HEADER_CONFIG;
        },
        staleTime: 1000 * 60 * 60 * 24, // 24h
    });

    const allShifts = useMemo(() => {
        return headerConfig.flatMap((group: any) => group.properties.stack);
    }, [headerConfig]);

    // 2. Fetch Bookings (Fresh)
    const startOfCurrentMonth = format(startOfMonth(currentDate), 'yyyy-MM-dd');
    const endOfCurrentMonth = format(endOfMonth(currentDate), 'yyyy-MM-dd');

    const { data: bookings = {}, isLoading: loadingMap } = useQuery({
        queryKey: ['shifts', startOfCurrentMonth],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('shifts')
                .select(`
                shift_name,
                date,
                tour_number,
                user_id,
                users ( initials )
            `)
                .gte('date', startOfCurrentMonth)
                .lte('date', endOfCurrentMonth);

            if (error) throw error;

            const map: Record<string, BookedSlot> = {};
            data?.forEach((row: any) => {
                const key = `${row.date}_${row.shift_name}`;
                map[key] = {
                    shift_name: row.shift_name,
                    date: row.date,
                    initials: row.users?.initials || '??',
                    tour_number: row.tour_number,
                    user_id: row.user_id
                };
            });
            return map;
        },
        staleTime: 0
    });

    // 3. Mutation
    const bookingMutation = useMutation({
        mutationFn: async (vars: any) => {
            const { error } = await supabase
                .from('shifts')
                .upsert(vars, { onConflict: 'date, shift_name' });
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['shifts'] });
            setSelectedSlot(null);
        },
        onError: (err: any) => {
            alert("Booking failed: " + err.message);
        }
    });

    // Helpers
    const daysInMonth = useMemo(() => {
        return eachDayOfInterval({
            start: startOfMonth(currentDate),
            end: endOfMonth(currentDate)
        });
    }, [currentDate]);

    const getColorForType = (type: string) => {
        switch (type) {
            case 'REGULATION': return 'rgb(239, 158, 66)';
            case 'GOLFS': return 'rgb(244, 4, 93)';
            case 'DRANCY': return 'rgb(178, 167, 167)';
            case 'MMG_DRANCY': return 'rgb(19, 244, 19)';
            case 'EPINAY': return 'rgb(178, 167, 167)';
            default: return '#ccc';
        }
    };

    const validateBooking = (date: string, shift: ShiftDefinition, time: string) => {
        if (!currentUser) return "Please log in.";
        const userBookings = Object.values(bookings).filter((b: any) => b.user_id === currentUser.id);

        if (shift.name.startsWith('R')) {
            const rCount = userBookings.filter((b: any) => b.shift_name.startsWith('R')).length;
            if (rCount >= 2) return "Limit reached: Max 2 Regulation shifts per round.";
        }

        if (shift.name.startsWith('G')) {
            const gCount = userBookings.filter((b: any) => b.shift_name.startsWith('G')).length;
            if (gCount >= 3) return "Limit reached: Max 3 Golf shifts per round.";
        }

        const sameDayBookings = userBookings.filter((b: any) => b.date === date);
        for (const booked of sameDayBookings) {
            const bookedShiftDef = allShifts.find((s: ShiftDefinition) => s.name === booked.shift_name);
            if (bookedShiftDef) {
                const bookedTime = getShiftTime(bookedShiftDef, new Date(date));
                if (hasOverlap(time, bookedTime)) {
                    return `Overlap! You already have ${booked.shift_name} (${bookedTime}) on this day.`;
                }
            }
        }
        return null;
    };

    const handleSlotClick = (date: Date, shift: ShiftDefinition) => {
        const dateStr = format(date, 'yyyy-MM-dd');
        const key = `${dateStr}_${shift.name}`;
        if (bookings[key]) return;

        const time = getShiftTime(shift, date);
        if (!time || time === '-') return;

        const error = validateBooking(dateStr, shift, time);
        if (error) {
            alert(error);
            return;
        }

        setSelectedSlot({ date: dateStr, shift, time });
    };

    const confirmBooking = async () => {
        if (!selectedSlot || !currentUser) return;
        bookingMutation.mutate({
            date: selectedSlot.date,
            shift_name: selectedSlot.shift.name,
            user_id: currentUser.id,
            type: 'day',
            status: 'booked',
            tour_number: 1
        });
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center bg-white p-4 rounded-xl border shadow-sm">
                <div className="flex items-center gap-4">
                    <button onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="p-2 hover:bg-slate-100 rounded-lg">
                        <ChevronLeft className="h-5 w-5 text-slate-600" />
                    </button>
                    <h2 className="text-xl font-bold capitalize w-48 text-center text-slate-900">
                        {format(currentDate, 'MMMM yyyy', { locale: fr })}
                    </h2>
                    <button onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="p-2 hover:bg-slate-100 rounded-lg">
                        <ChevronRight className="h-5 w-5 text-slate-600" />
                    </button>
                </div>
                {(loadingMap || bookingMutation.isPending) && <Loader2 className="animate-spin text-blue-600 w-5 h-5" />}
            </div>

            <div className="bg-white rounded-xl border shadow-sm overflow-x-auto max-h-[80vh]">
                <table className="w-full text-sm border-collapse relative">
                    <thead className="sticky top-0 z-20 shadow-sm">
                        <tr className="bg-slate-50 border-b">
                            <th className="p-3 text-left font-bold text-slate-700 w-48 sticky left-0 bg-slate-50 z-30 border-r min-w-[150px] border-b">Date</th>
                            {headerConfig.map((group: any, idx: number) => (
                                <th
                                    key={idx}
                                    colSpan={group.properties.stack.length}
                                    className="p-2 border-r text-center font-bold text-slate-800 uppercase tracking-wider text-xs bg-slate-100 border-b"
                                >
                                    {group.elem}
                                </th>
                            ))}
                        </tr>
                        <tr className="bg-white border-b">
                            <th className="p-2 sticky left-0 bg-white z-30 border-r border-b"></th>
                            {allShifts.map((shift: ShiftDefinition, idx: number) => (
                                <th
                                    key={idx}
                                    className="p-2 text-center border-r font-bold text-slate-900 min-w-[60px] border-b"
                                    style={{ borderTop: `4px solid ${shift.parameter.bgcolor}` }}
                                >
                                    {shift.name}
                                </th>
                            ))}
                        </tr>
                        <tr className="bg-slate-50 border-b shadow-sm">
                            <th className="p-1 sticky left-0 bg-slate-50 z-30 border-r text-xs text-slate-400 font-normal border-b">Hours</th>
                            {allShifts.map((shift: ShiftDefinition, idx: number) => (
                                <th
                                    key={idx}
                                    className="p-1 text-center border-r text-[10px] text-slate-500 font-mono bg-slate-50/80 border-b whitespace-nowrap"
                                >
                                    {shift.parameter.semaine || shift.parameter.samedi || shift.parameter.dimanche_ferie}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {daysInMonth.map(day => {
                            const dateKey = format(day, 'yyyy-MM-dd');
                            const isWknd = isWeekend(day);

                            return (
                                <tr key={dateKey} className={cn("hover:bg-slate-50", isWknd ? "bg-slate-50/50" : "bg-white")}>
                                    <td className={cn(
                                        "p-3 border-b border-r sticky left-0 z-10 font-medium text-sm whitespace-nowrap",
                                        isWknd ? "text-red-600 bg-red-50/10" : "text-slate-700 bg-white"
                                    )}>
                                        {format(day, 'EEE d MMM', { locale: fr })}
                                    </td>

                                    {allShifts.map((shift: ShiftDefinition, idx: number) => {
                                        const bookingKey = `${dateKey}_${shift.name}`;
                                        const booking = (bookings as Record<string, BookedSlot>)[bookingKey];
                                        const time = getShiftTime(shift, day);
                                        const isAvailable = time && time !== '-';

                                        return (
                                            <td
                                                key={idx}
                                                className={cn(
                                                    "p-1 border-b border-r text-center h-12 relative transition-colors",
                                                    !isAvailable && "bg-slate-100/50"
                                                )}
                                                onClick={() => isAvailable && handleSlotClick(day, shift)}
                                            >
                                                {booking ? (
                                                    <div className="w-full h-full flex items-center justify-center bg-blue-100/80 text-blue-900 font-bold text-xs rounded-sm mx-auto max-w-[90%] border border-blue-200 shadow-sm cursor-not-allowed">
                                                        {booking.initials} <span className="text-[9px] ml-1 bg-white/50 px-1 rounded-full text-blue-800">{booking.tour_number}</span>
                                                    </div>
                                                ) : isAvailable ? (
                                                    <div className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-blue-50 group">
                                                        <span className="text-[10px] text-slate-400 group-hover:text-blue-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                                                            {time}
                                                        </span>
                                                    </div>
                                                ) : null}
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {selectedSlot && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-xl p-6 shadow-xl w-full max-w-md animate-in fade-in zoom-in duration-200">
                        <h3 className="text-xl font-bold mb-2 text-slate-900">Confirm Booking</h3>
                        <p className="text-slate-600 mb-6">
                            Take the <b>{selectedSlot.shift.name}</b> shift ({selectedSlot.time}) on <b>{format(new Date(selectedSlot.date), 'eeee d MMMM', { locale: fr })}</b>?
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setSelectedSlot(null)}
                                disabled={bookingMutation.isPending}
                                className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-medium disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmBooking}
                                disabled={bookingMutation.isPending}
                                className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 font-medium disabled:opacity-50 flex items-center gap-2"
                            >
                                {bookingMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
