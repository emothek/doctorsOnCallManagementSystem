import React, { useState, useMemo } from 'react';
import {
    format,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    eachDayOfInterval,
    addMonths,
    subMonths,
    isSameMonth,
    isSameDay
} from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Filter } from 'lucide-react';
import { cn } from '../lib/utils';

type ShiftType = 'DAY' | 'NIGHT' | 'WEEKEND' | 'HOLIDAY';

// Mock Shift Data
const MOCK_SHIFTS: Record<string, { type: ShiftType, status: 'OPEN' | 'BOOKED' | 'LOCKED' }> = {
    '2024-02-15': { type: 'DAY', status: 'OPEN' },
    '2024-02-16': { type: 'NIGHT', status: 'BOOKED' },
    '2024-02-17': { type: 'WEEKEND', status: 'OPEN' },
};

function CalendarShift({ date }: { date: Date }) {
    const dateKey = format(date, 'yyyy-MM-dd');
    const shift = MOCK_SHIFTS[dateKey];

    if (!shift) return null;

    const colorMap = {
        DAY: 'bg-blue-100 text-blue-700 border-blue-200',
        NIGHT: 'bg-indigo-100 text-indigo-700 border-indigo-200',
        WEEKEND: 'bg-purple-100 text-purple-700 border-purple-200',
        HOLIDAY: 'bg-rose-100 text-rose-700 border-rose-200',
    };

    return (
        <div className={cn("mt-1 text-xs rounded border px-1 py-0.5 font-medium truncate", colorMap[shift.type])}>
            {shift.type} ({shift.status})
        </div>
    );
}

export function BookingCalendar() {
    // State: Selection Context
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedQuarter, setSelectedQuarter] = useState<1 | 2 | 3 | 4>(1); // Q1, Q2, Q3, Q4

    // State: Viewing Context
    // Default to the first month of the selected Quarter
    const [currentMonth, setCurrentMonth] = useState(new Date(selectedYear, (selectedQuarter - 1) * 3, 1));

    // Sync currentMonth when Year/Quarter changes
    React.useEffect(() => {
        setCurrentMonth(new Date(selectedYear, (selectedQuarter - 1) * 3, 1));
    }, [selectedYear, selectedQuarter]);

    // Generate Calendar Grid
    const calendarDays = useMemo(() => {
        const start = startOfWeek(startOfMonth(currentMonth));
        const end = endOfWeek(endOfMonth(currentMonth));
        return eachDayOfInterval({ start, end });
    }, [currentMonth]);

    const handlePrevMonth = () => {
        const newMonth = subMonths(currentMonth, 1);
        // Boundary Check (Stay within Quarter?) - User said "move between quarters; months within current quarter"
        // Let's allow free movement for now, or restrict. 
        // Implementing strict Quarter constraint:
        const startOfQ = new Date(selectedYear, (selectedQuarter - 1) * 3, 1);
        if (newMonth >= startOfQ) setCurrentMonth(newMonth);
    };

    const handleNextMonth = () => {
        const newMonth = addMonths(currentMonth, 1);
        const endOfQ = new Date(selectedYear, (selectedQuarter - 1) * 3 + 2, 1);
        if (newMonth <= endOfQ) setCurrentMonth(newMonth);
    };

    return (
        <div className="space-y-6">
            {/* 1. Header: Controls (Year / Quarter) */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-xl shadow-sm border">

                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-500">Year</span>
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(Number(e.target.value))}
                            className="block w-24 rounded-md border-slate-300 py-1.5 text-base leading-6 focus:ring-2 focus:ring-blue-500"
                        >
                            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-500">Quarter</span>
                        <div className="flex rounded-md shadow-sm">
                            {[1, 2, 3, 4].map((q) => (
                                <button
                                    key={q}
                                    onClick={() => setSelectedQuarter(q as 1 | 2 | 3 | 4)}
                                    className={cn(
                                        "px-3 py-1.5 text-sm font-medium border first:rounded-l-md last:rounded-r-md focus:z-10 focus:ring-1 focus:ring-blue-500",
                                        selectedQuarter === q
                                            ? "bg-blue-600 text-white border-blue-600"
                                            : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                                    )}
                                >
                                    Q{q}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Month Navigation within Quarter */}
                <div className="flex items-center gap-2 bg-slate-100 rounded-lg p-1">
                    <button onClick={handlePrevMonth} className="p-1 rounded-md hover:bg-white hover:shadow-sm transition-all text-slate-600">
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                    <span className="w-32 text-center font-semibold text-slate-800">
                        {format(currentMonth, 'MMMM yyyy')}
                    </span>
                    <button onClick={handleNextMonth} className="p-1 rounded-md hover:bg-white hover:shadow-sm transition-all text-slate-600">
                        <ChevronRight className="h-5 w-5" />
                    </button>
                </div>
            </div>

            {/* 2. Calendar Grid */}
            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                {/* Days Header */}
                <div className="grid grid-cols-7 border-b bg-slate-50">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                        <div key={day} className="py-2 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            {day}
                        </div>
                    ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 auto-rows-fr">
                    {calendarDays.map((day, dayIdx) => (
                        <div
                            key={day.toString()}
                            className={cn(
                                "min-h-[120px] p-2 border-b border-r last:border-r-0 relative transition-colors hover:bg-slate-50/50",
                                !isSameMonth(day, currentMonth) && "bg-slate-50/50 text-slate-400"
                            )}
                        >
                            <div className="flex justify-between items-start">
                                <span className={cn(
                                    "text-sm font-medium h-7 w-7 flex items-center justify-center rounded-full",
                                    isSameDay(day, new Date()) ? "bg-blue-600 text-white" : "text-slate-700"
                                )}>
                                    {format(day, 'd')}
                                </span>

                                {/* Plus Icon for Admin or Action */}
                                <div className="opacity-0 hover:opacity-100 cursor-pointer text-slate-400 hover:text-blue-600">
                                    <span className="text-lg leading-none">+</span>
                                </div>
                            </div>

                            {/* Shifts Content */}
                            <div className="mt-2 space-y-1">
                                <CalendarShift date={day} />
                            </div>

                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
