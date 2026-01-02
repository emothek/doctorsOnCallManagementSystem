import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Clock, User as UserIcon, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '../../lib/utils';

type ActiveUserStatus = {
    user_id: string;
    full_name: string;
    initials: string;
    round_number: number;
    expires_at: string;
    status: string;
};

export function ActiveSeasonStatus() {
    const [status, setStatus] = useState<ActiveUserStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [seasonId, setSeasonId] = useState<string | null>(null);
    const [timeRemaining, setTimeRemaining] = useState<string>('');

    const fetchStatus = async () => {
        try {
            // 1. Get Active Season ID
            if (!seasonId) {
                const { data: season } = await supabase
                    .from('booking_season')
                    .select('id')
                    .eq('is_active', true)
                    .maybeSingle();

                if (season) setSeasonId(season.id);
                else {
                    setLoading(false);
                    return;
                }
            }

            if (!seasonId) return;

            // 2. Call RPC to get active user
            const { data, error } = await supabase.rpc('get_active_user_for_season', {
                season_uuid: seasonId
            });

            if (error) throw error;

            // RPC returns an array (table), take first
            if (data && data.length > 0) {
                setStatus(data[0]);
            } else {
                setStatus(null); // No active user? Check if finished
            }

        } catch (err) {
            console.error("Error fetching status:", err);
        } finally {
            setLoading(false);
        }
    };

    // Initial Load & Polling
    useEffect(() => {
        fetchStatus();
        const interval = setInterval(fetchStatus, 60000); // Check every minute
        return () => clearInterval(interval);
    }, [seasonId]);

    // Countdown Timer
    useEffect(() => {
        if (!status?.expires_at) return;

        const timer = setInterval(() => {
            const now = new Date().getTime();
            const end = new Date(status.expires_at).getTime();
            const diff = end - now;

            if (diff <= 0) {
                setTimeRemaining("Expired");
                // Optionally trigger refresh here
            } else {
                const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                setTimeRemaining(`${hours}h ${minutes}m`);
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [status]);

    if (loading) return <div className="animate-pulse h-24 bg-slate-100 rounded-xl" />;

    if (!seasonId) return (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-center gap-3 text-yellow-800">
            <AlertCircle className="w-5 h-5" />
            <span className="font-medium text-sm">No Active Season Found. Please Start a Season.</span>
        </div>
    );

    if (!status) return (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3 text-green-800">
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-medium text-sm">Season Complete or No Pending Users.</span>
        </div>
    );

    return (
        <div className="bg-white border rounded-xl shadow-sm p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
                <Clock className="w-24 h-24" />
            </div>

            <div className="relative z-10">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                    Current Active Turn
                </h3>

                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-md">
                            {status.initials}
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-800 leading-none">
                                {status.full_name}
                            </h2>
                            <p className="text-sm text-slate-500 mt-1">
                                Tour {status.round_number}
                            </p>
                        </div>
                    </div>

                    <div className="text-right">
                        <div className={cn(
                            "text-2xl font-mono font-bold",
                            timeRemaining === "Expired" ? "text-red-500" : "text-blue-600"
                        )}>
                            {timeRemaining}
                        </div>
                        <p className="text-xs text-slate-400 font-medium">Time Remaining</p>
                    </div>
                </div>

                <div className="mt-4 pt-3 border-t flex gap-4 text-xs text-slate-500">
                    <div className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        Status: Active
                    </div>
                    <div>
                        Expires: {new Date(status.expires_at).toLocaleTimeString()}
                    </div>
                </div>
            </div>
        </div>
    );
}
