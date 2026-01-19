import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ShiftMatrix } from '../components/ShiftMatrix';
import { Button } from '../components/UI';
import { Loader2, RefreshCw } from 'lucide-react';

export function Dashboard() {
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState<any>(null);
    const [season, setSeason] = useState<any>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            // 1. Get User
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // 2. Get Active Season
            const { data: activeSeason } = await supabase
                .from('booking_season')
                .select('*')
                .eq('is_active', true)
                .maybeSingle();

            setSeason(activeSeason);

            if (activeSeason) {
                // 3. Attempt to fetch Queue Status
                // We assume a table 'season_queues' or 'access_queue' exists. 
                // Based on typical Supabase patterns and the RPC 'generate_season_queue', we'll try 'season_queues'.
                // If this fails, we catch the error.
                const { data: queueData, error } = await supabase
                    .from('season_queues')
                    .select('*')
                    .eq('season_id', activeSeason.id)
                    .eq('user_id', user.id)
                    .maybeSingle();

                if (error) {
                    console.warn("Could not fetch from 'season_queues', trying 'access_queue' as fallback...");
                    // Fallback attempt if table name is different
                    const { data: queueData2 } = await supabase
                        .from('access_queue')
                        .select('*')
                        .eq('season_id', activeSeason.id)
                        .eq('user_id', user.id)
                        .maybeSingle();

                    if (queueData2) setStatus(queueData2);
                } else {
                    setStatus(queueData);
                }
            }
        } catch (err) {
            console.error("Error fetching dashboard data:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    return (
        <div className="p-4 md:p-6 max-w-[1600px] mx-auto space-y-8">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Quarterly Planning</h1>
                    <p className="text-slate-500">Click on an empty slot to book your shift.</p>
                </div>
                {/* Legend */}
                <div className="flex gap-4 text-xs font-medium text-slate-600 hidden lg:flex">
                    <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-orange-400"></span> Regulation</div>
                    <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-yellow-400"></span> Golfs</div>
                    <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-green-400"></span> Urgences</div>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
                {/* Main Matrix Area */}
                <div className="min-w-0">
                    <ShiftMatrix />
                </div>

                {/* Sidebar: Queue Status */}
                <div className="space-y-6">
                    <div className="rounded-xl border bg-white p-6 shadow-sm sticky top-24">
                        <h3 className="font-semibold text-lg mb-4">Your Status</h3>

                        {loading ? (
                            <div className="flex justify-center py-4"><Loader2 className="animate-spin text-blue-600" /></div>
                        ) : !season ? (
                            <div className="text-sm text-slate-500 italic text-center py-4">No active season.</div>
                        ) : status ? (
                            <div className="space-y-4">
                                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg border border-blue-100">
                                    <span className="text-blue-900 font-medium">Position</span>
                                    <span className="bg-blue-600 text-white text-sm font-bold px-2 py-1 rounded">
                                        {status.position_in_round || status.position || '#?'}
                                    </span>
                                </div>
                                <div className="text-sm text-slate-500">
                                    You are currently number <b>{status.position_in_round || status.position || '?'}</b> in the queue for <b>Tour {status.round_number || status.tour_number || '?'}</b>.
                                </div>

                                <div className="pt-4 border-t space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500">Round</span>
                                        <span className="font-medium">{status.round_number || '?'} / {season.config_total_rounds || '?'}</span>
                                    </div>
                                    {/* Wait time is complex to calculate without global queue state, omitting for now or using placeholder */}
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500">Est. Wait</span>
                                        <span className="font-medium">--</span>
                                    </div>
                                </div>

                                <Button className="w-full" onClick={fetchData}>
                                    <RefreshCw className="mr-2 h-4 w-4" /> Refresh
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="p-4 bg-yellow-50 text-yellow-800 text-sm rounded-lg border border-yellow-100">
                                    You are not in the active queue for <b>{season.name}</b>.
                                </div>
                                <Button className="w-full" onClick={fetchData}>
                                    <RefreshCw className="mr-2 h-4 w-4" /> Refresh
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* Rules Card */}
                    <div className="rounded-xl border bg-white p-6 shadow-sm">
                        <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
                            Tour Rules
                        </h3>
                        <div className="space-y-3 text-sm">
                            <p className="text-slate-500">Current restrictions:</p>
                            <ul className="space-y-2">
                                <li className="flex gap-2 items-start">
                                    <div className="mt-1 min-w-[4px] min-h-[4px] rounded-full bg-slate-400"></div>
                                    <span className="text-slate-700">Doctors can take <b>max 2 shifts</b> in this round.</span>
                                </li>
                                <li className="flex gap-2 items-start">
                                    <div className="mt-1 min-w-[4px] min-h-[4px] rounded-full bg-slate-400"></div>
                                    <span className="text-slate-700">Only <b>Regulation (R1, R2)</b> are open.</span>
                                </li>
                                <li className="flex gap-2 items-start">
                                    <div className="mt-1 min-w-[4px] min-h-[4px] rounded-full bg-slate-400"></div>
                                    <span className="text-slate-700">Weekend shifts are <b>locked</b> until Tour 2.</span>
                                </li>
                            </ul>
                            <div className="pt-2">
                                <span className="text-xs text-slate-400 italic">Rules are set by Admin.</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
