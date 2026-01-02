import { useState, useEffect } from 'react';
import { supabase } from './supabase';

export type ActiveUserStatus = {
    user_id: string;
    full_name: string;
    initials: string;
    round_number: number;
    expires_at: string;
    status: string;
};

export function useActiveTurn() {
    const [status, setStatus] = useState<ActiveUserStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [seasonId, setSeasonId] = useState<string | null>(null);

    const fetchStatus = async () => {
        try {
            // 1. Get Active Season ID if we don't have it
            let currentSeasonId = seasonId;
            if (!currentSeasonId) {
                const { data: season } = await supabase
                    .from('booking_season')
                    .select('id')
                    .eq('is_active', true)
                    .maybeSingle();

                if (season) {
                    currentSeasonId = season.id;
                    setSeasonId(season.id);
                } else {
                    setLoading(false);
                    return; // No active season
                }
            }

            if (!currentSeasonId) return;

            // 2. Call RPC to get active user
            const { data, error } = await supabase.rpc('get_active_user_for_season', {
                season_uuid: currentSeasonId
            });

            if (error) throw error;

            if (data && data.length > 0) {
                setStatus(data[0]);
            } else {
                setStatus(null);
            }

        } catch (err) {
            console.error("Error fetching active turn:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStatus();
        const interval = setInterval(fetchStatus, 60000); // Poll every minute
        return () => clearInterval(interval);
    }, [seasonId]);

    return { status, loading, seasonId, refresh: fetchStatus };
}
