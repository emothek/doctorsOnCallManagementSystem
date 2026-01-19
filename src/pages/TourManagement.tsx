import React, { useState, useEffect } from 'react';
import { ActiveSeasonStatus } from '../components/admin/ActiveSeasonStatus';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragOverlay,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { SortableUserItem } from '../components/admin/UserSorter';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import { Loader2, Save, Play, RefreshCw, Settings, Info } from 'lucide-react';

type User = {
    id: string;
    name: string;
    initials: string;
    isSkipped?: boolean;
};

type Tour = {
    roundNumber: number;
    order: User[];
};

export function TourManagement() {
    // State
    // State
    const [users, setUsers] = useState<User[]>([]);
    const [tours, setTours] = useState<Tour[]>([]);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentSeasonId, setCurrentSeasonId] = useState<string | null>(null);
    const [isSeasonActive, setIsSeasonActive] = useState(false);

    // Missing States
    const [totalRounds, setTotalRounds] = useState(4);
    const [offset, setOffset] = useState(0);
    const [timeWindowMinutes, setTimeWindowMinutes] = useState(24 * 60); // 24 hours
    const [roundExceptions, setRoundExceptions] = useState<Record<number, string[]>>({});
    const [rotationMethod, setRotationMethod] = useState("standard");
    const [isSaving, setIsSaving] = useState(false);
    const [contextMenu, setContextMenu] = useState<{ x: number, y: number, user: User, roundNumber: number } | null>(null);

    // Dnd Sensors
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // Handlers
    function handleDragStart(event: any) {
        setActiveId(event.active.id);
    }

    function handleDragEnd(event: any) {
        const { active, over } = event;
        if (active.id !== over.id) {
            setUsers((items) => {
                const oldIndex = items.findIndex((i) => i.id === active.id);
                const newIndex = items.findIndex((i) => i.id === over.id);
                return arrayMove(items, oldIndex, newIndex);
            });
        }
        setActiveId(null);
    }

    const toggleSkip = (userId: string) => {
        setUsers(users.map(u => u.id === userId ? { ...u, isSkipped: !u.isSkipped } : u));
    };

    const toggleRoundException = (roundNumber: number, userId: string) => {
        setRoundExceptions(prev => {
            const current = prev[roundNumber] || [];
            if (current.includes(userId)) {
                return { ...prev, [roundNumber]: current.filter(id => id !== userId) };
            } else {
                return { ...prev, [roundNumber]: [...current, userId] };
            }
        });
    };

    const generatePreview = () => {
        // Simple simulation logic
        const activeUsers = users.filter(u => !u.isSkipped);
        if (activeUsers.length === 0) return;

        const newTours: Tour[] = [];
        let rotation = [...activeUsers];

        // Apply Offset
        for (let i = 0; i < offset; i++) {
            rotation.push(rotation.shift()!);
        }

        for (let r = 1; r <= totalRounds; r++) {
            // Apply Round Exceptions
            const effectiveOrder = [...rotation]; // Copy
            // (Note: In a real simulation we might remove skipped users from THIS round, 
            // but usually valid rotation keeps the order and just skips the turn)

            newTours.push({
                roundNumber: r,
                order: effectiveOrder // snapshot
            });

            // Rotate for next round
            if (rotationMethod === 'standard') {
                // Standard: Shift right (last becomes first? or first becomes last?)
                // 'Standard' usually means +1 shift. Let's assume [0] goes to end.
                rotation.push(rotation.shift()!);
            } else {
                // Simple logic
                rotation.push(rotation.shift()!);
            }
        }
        setTours(newTours);
    };

    // 1. Fetch Users & Config
    useEffect(() => {
        const loadUsers = async () => {
            // ... (existing user fetch)
            const { data } = await supabase
                .from('users')
                .select('id, full_name, initials')
                .order('initials');

            if (data) {
                const mapped = data.map(u => ({
                    id: u.id,
                    name: u.full_name || 'Unknown',
                    initials: u.initials || '??',
                    isSkipped: false
                }));
                setUsers(mapped);
            }

            // Fetch existing config
            // We remove 'is_active' filter to find ANY season (so we can resume or stop)
            const { data: season } = await supabase
                .from('booking_season')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (season) {
                setCurrentSeasonId(season.id);
                setIsSeasonActive(season.is_active);

                if (season.config_total_rounds) setTotalRounds(season.config_total_rounds);
                if (season.config_offset) setOffset(season.config_offset);
                if (season.config_time_window_minutes) setTimeWindowMinutes(season.config_time_window_minutes);
                if (season.config_round_exceptions) setRoundExceptions(season.config_round_exceptions);
            }
            setLoading(false);
        };
        loadUsers();
    }, []);

    // ...

    // 4. Save Config
    const saveConfig = async (activate = false) => {
        setIsSaving(true);
        try {
            // Upsert Season if not exists
            let sid = currentSeasonId;

            if (!sid) {
                const { data: newSeason, error: createError } = await supabase
                    .from('booking_season')
                    .insert({ name: `Season ${new Date().getFullYear()}`, is_active: false })
                    .select()
                    .single();
                if (createError) throw createError;
                sid = newSeason.id;
                setCurrentSeasonId(sid);
            }

            // 2. Prepare Data
            const configPayload = {
                config_doctor_order: users.map(u => u.id),
                config_skipped_users: users.filter(u => u.isSkipped).map(u => u.id),
                config_total_rounds: totalRounds,
                config_offset: offset,
                config_time_window_minutes: timeWindowMinutes,
                config_round_exceptions: roundExceptions
            };

            // 3. Update DB
            const { error } = await supabase
                .from('booking_season')
                .update(configPayload)
                .eq('id', sid);

            if (error) throw error;

            if (activate) {
                // Call RPC to generate queue
                const { error: rpcError } = await supabase.rpc('generate_season_queue', {
                    season_uuid: sid
                });
                if (rpcError) throw rpcError;
                setIsSeasonActive(true);
                alert("Season Started! Queue has been generated.");
            } else {
                alert("Configuration saved successfully!");
            }

        } catch (err: any) {
            console.error(err);
            alert("Error: " + err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const stopSeason = async () => {
        if (!currentSeasonId) return;
        if (!confirm("⚠️ EMERGENCY STOP ⚠️\n\nThis will PAUSE the system:\n- No new emails will be sent.\n- Queue will freeze.\n- Users cannot book.\n\nAre you sure?")) return;

        setIsSaving(true);
        try {
            const { error } = await supabase
                .from('booking_season')
                .update({ is_active: false })
                .eq('id', currentSeasonId);

            if (error) throw error;
            setIsSeasonActive(false);
            alert("System has been STOPPED.");
        } catch (err: any) {
            alert("Error stopping: " + err.message);
        } finally {
            setIsSaving(false);
        }
    };

    // ... (Context menu handlers unchanged)

    // ... (UI Rendering)
    // Buttons Section Update


    // 5. Context Menu Handlers
    const handleCellClick = (e: React.MouseEvent, user: User, roundNumber: number) => {
        e.preventDefault();
        setContextMenu({
            x: e.clientX,
            y: e.clientY,
            user,
            roundNumber
        });
    };

    const handleSkipFromMenu = () => {
        if (contextMenu?.user) {
            toggleSkip(contextMenu.user.id);
            setContextMenu(null);
            setTours([]); // Clear preview to force regeneration
        }
    };

    const handleRoundSkipFromMenu = () => {
        if (contextMenu?.user) {
            toggleRoundException(contextMenu.roundNumber, contextMenu.user.id);
            setContextMenu(null);
            // No need to clear tours, state update triggers re-render handled by UI check
        }
    };

    // Close menu on click outside
    useEffect(() => {
        const handleClick = () => setContextMenu(null);
        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, []);


    if (loading) return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin text-blue-600" /></div>;

    const activeCount = users.filter(u => !u.isSkipped).length;

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-6" onClick={() => setContextMenu(null)}>

            <ActiveSeasonStatus />

            {/* Top Control Bar (Legacy Style) */}
            <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex flex-wrap justify-between items-center gap-4">
                {/* Same Header */}
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Tour Administration</h1>
                    <p className="text-sm text-slate-600">Configure round generation for the upcoming season</p>
                </div>
                <div className="flex gap-2">
                    <div className="bg-white px-3 py-1 rounded border text-xs font-mono">
                        Active Docs: <span className="font-bold text-green-600">{activeCount}</span>
                    </div>
                    <div className="bg-white px-3 py-1 rounded border text-xs font-mono">
                        Skipped: <span className="font-bold text-red-500">{users.length - activeCount}</span>
                    </div>
                </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">

                {/* Left: Configuration & Users */}
                <div className="lg:col-span-4 space-y-6">
                    {/* Same Config */}
                    <div className="bg-white rounded-xl shadow-sm border p-5 space-y-4">
                        <div className="flex items-center gap-2 border-b pb-2 mb-2">
                            <Settings className="w-5 h-5 text-slate-400" />
                            <h3 className="font-bold text-slate-800">Parameters</h3>
                        </div>

                        <div className="space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Total Rounds (Tours)</label>
                                <input
                                    type="number"
                                    value={totalRounds}
                                    onChange={(e) => setTotalRounds(parseInt(e.target.value))}
                                    className="w-full border rounded-lg px-3 py-2 text-sm font-mono text-slate-900 bg-white"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Offset (Décalage)</label>
                                <input
                                    type="number"
                                    value={offset}
                                    onChange={(e) => setOffset(parseInt(e.target.value))}
                                    className="w-full border rounded-lg px-3 py-2 text-sm font-mono text-slate-900 bg-white"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Wait Time</label>
                                <div className="flex gap-2">
                                    <div className="flex-1">
                                        <input
                                            type="number"
                                            min="0"
                                            value={Math.floor(timeWindowMinutes / 60)}
                                            onChange={(e) => {
                                                const h = parseInt(e.target.value) || 0;
                                                const m = timeWindowMinutes % 60;
                                                setTimeWindowMinutes(h * 60 + m);
                                            }}
                                            className="w-full border rounded-lg px-3 py-2 text-sm font-mono text-slate-900 bg-white"
                                            placeholder="HH"
                                        />
                                        <span className="text-[10px] text-slate-400">Hours</span>
                                    </div>
                                    <div className="flex-1">
                                        <input
                                            type="number"
                                            min="0"
                                            max="59"
                                            value={timeWindowMinutes % 60}
                                            onChange={(e) => {
                                                const m = parseInt(e.target.value) || 0;
                                                const h = Math.floor(timeWindowMinutes / 60);
                                                setTimeWindowMinutes(h * 60 + m);
                                            }}
                                            className="w-full border rounded-lg px-3 py-2 text-sm font-mono text-slate-900 bg-white"
                                            placeholder="MM"
                                        />
                                        <span className="text-[10px] text-slate-400">Minutes</span>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Rotation Logic</label>
                                <select
                                    className="w-full border rounded-lg px-3 py-2 text-sm bg-white text-slate-900"
                                    value={rotationMethod}
                                    onChange={(e: any) => setRotationMethod(e.target.value)}
                                >
                                    <option value="standard">Standard (+1 Shift Right)</option>
                                    <option value="simple">Simple (First becomes Last)</option>
                                </select>
                            </div>
                        </div>

                        <div className="pt-2 flex gap-2">
                            <button
                                onClick={generatePreview}
                                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-medium flex justify-center items-center gap-2"
                            >
                                <Play className="w-4 h-4" /> Generate
                            </button>
                            <button
                                onClick={() => saveConfig(false)}
                                disabled={isSaving}
                                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-sm font-medium flex justify-center items-center gap-2 disabled:opacity-50"
                            >
                                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                Save
                            </button>
                        </div>
                        {isSeasonActive ? (
                            <button
                                onClick={stopSeason}
                                disabled={isSaving}
                                className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg text-sm font-bold flex justify-center items-center gap-2 disabled:opacity-50 shadow-sm"
                            >
                                <div className="w-3 h-3 bg-white rounded-xs" /> STOP SYSTEM (Emergency Pause)
                            </button>
                        ) : (
                            <button
                                onClick={() => {
                                    if (confirm("This will overwrite the current queue with the new configuration. Are you sure?")) {
                                        saveConfig(true);
                                    }
                                }}
                                disabled={isSaving}
                                className="w-full bg-slate-800 hover:bg-slate-900 text-white py-3 rounded-lg text-sm font-bold flex justify-center items-center gap-2 disabled:opacity-50 shadow-sm"
                            >
                                <Play className="w-4 h-4" /> Start Season (Generate Queue)
                            </button>
                        )}
                    </div>

                    {/* Draggable List Same */}
                    <div className="bg-white rounded-xl shadow-sm border p-5">
                        <div className="flex items-center justify-between border-b pb-2 mb-4">
                            <h3 className="font-bold text-slate-800">Doctor Priority</h3>
                            <span className="text-xs text-slate-400">Drag to reorder</span>
                        </div>

                        <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragStart={handleDragStart}
                            onDragEnd={handleDragEnd}
                        >
                            <SortableContext
                                items={users.map(u => u.id)}
                                strategy={verticalListSortingStrategy}
                            >
                                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                                    {users.map((user) => (
                                        <SortableUserItem
                                            key={user.id}
                                            user={user}
                                            onToggleSkip={toggleSkip}
                                        />
                                    ))}
                                </div>
                            </SortableContext>

                            <DragOverlay>
                                {activeId ? (
                                    <div className="bg-white p-3 rounded-lg border shadow-xl opacity-90">
                                        Writing...
                                    </div>
                                ) : null}
                            </DragOverlay>
                        </DndContext>
                    </div>

                </div>

                {/* Right: The Matrix Preview */}
                <div className="lg:col-span-8 relative">
                    <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                        <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
                            <h3 className="font-bold text-slate-800 flex items-center gap-2">
                                <RefreshCw className="w-4 h-4 text-slate-400" />
                                Season Preview
                            </h3>
                            {tours.length > 0 && (
                                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                                    Previewing {tours.length} rounds
                                </span>
                            )}
                        </div>

                        {tours.length === 0 ? (
                            <div className="p-12 text-center text-slate-400">
                                <Info className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                <p>Set parameters and click "Generate" to see the rotation matrix.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-slate-100 text-left border-b">
                                            <th className="p-3 font-semibold text-slate-600 w-24 sticky left-0 bg-slate-100 border-r">Round</th>
                                            {tours[0].order.map((_, idx) => (
                                                <th key={idx} className="p-2 text-center font-mono text-xs text-slate-500 min-w-[40px] border-r">
                                                    P{idx + 1}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tours.map((tour, idx) => (
                                            <tr key={idx} className="border-b hover:bg-slate-50">
                                                <td className="p-3 font-bold text-slate-700 bg-white sticky left-0 border-r">
                                                    Tour {tour.roundNumber}
                                                </td>
                                                {tour.order.map((u, oIdx) => {
                                                    const isRoundSkipped = roundExceptions[tour.roundNumber]?.includes(u.id);

                                                    return (
                                                        <td
                                                            key={oIdx}
                                                            className="p-2 text-center border-r hover:bg-blue-50 cursor-pointer transition-colors relative"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleCellClick(e, u, tour.roundNumber);
                                                            }}
                                                        >
                                                            <div className={cn(
                                                                "w-8 h-8 mx-auto rounded-full flex items-center justify-center text-xs font-bold shadow-sm relative",
                                                                oIdx === 0 ? "bg-green-600 ring-2 ring-green-100 text-white" : "bg-slate-500 text-white",
                                                                isRoundSkipped && "bg-slate-200 text-slate-400 ring-0 opacity-50"
                                                            )}>
                                                                {u.initials}
                                                                {isRoundSkipped && (
                                                                    <div className="absolute inset-0 flex items-center justify-center text-red-500">
                                                                        <div className="w-[120%] h-[2px] bg-red-500 rotate-45 absolute" />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>
                                                    )
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <div className="mt-4 bg-yellow-50 text-yellow-800 p-4 rounded-lg text-sm border border-yellow-100">
                        <strong>Simulation Note:</strong> This is a client-side preview. Clicking "Save" will store the <em>Configuration</em> only.
                        The backend worker will generate the actual queue (real-time permissions) based on this config when the season starts.
                    </div>

                    {/* Context Menu */}
                    {contextMenu && (
                        <div
                            className="fixed bg-white rounded-lg shadow-xl border border-slate-200 py-1 z-50 w-56 animate-in fade-in zoom-in-95 duration-100"
                            style={{ top: contextMenu.y, left: contextMenu.x }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="px-3 py-2 border-b text-xs font-semibold text-slate-500 bg-slate-50">
                                {contextMenu.user?.name} (Tour {contextMenu.roundNumber})
                            </div>

                            {/* Option 1: Global Skip */}
                            <button
                                onClick={handleSkipFromMenu}
                                className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 group"
                            >
                                <div className="w-4 h-4 rounded-full border border-slate-300 flex items-center justify-center text-[10px] group-hover:border-red-500 group-hover:text-red-500">✕</div>
                                Skip Entire Season
                            </button>

                            {/* Option 2: Round Skip */}
                            <button
                                onClick={handleRoundSkipFromMenu}
                                className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 group"
                            >
                                <div className="w-4 h-4 rounded-full border border-slate-300 flex items-center justify-center text-[10px] group-hover:border-orange-500 group-hover:text-orange-500">⊘</div>
                                {roundExceptions[contextMenu.roundNumber]?.includes(contextMenu.user.id) ? "Unskip" : "Skip"} THIS Tour Only
                            </button>

                            <div className="border-t my-1"></div>

                            <button
                                onClick={() => setContextMenu(null)}
                                className="w-full text-left px-3 py-2 text-sm text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                            >
                                Cancel
                            </button>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}
