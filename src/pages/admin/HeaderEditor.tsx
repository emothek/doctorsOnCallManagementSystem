import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Save, Plus, Trash2, ArrowLeft, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../../lib/utils';

type ShiftConfig = {
    name: string;   // e.g. "R1"
    label: string;  // e.g. "R1"
    type: 'REGULATION' | 'GOLFS' | 'DRANCY' | 'MMG_DRANCY' | 'EPINAY' | 'OTHER';
    time: string;   // e.g. "08h-14h"
    color?: string; // e.g. "bg-orange-500"
};

type HeaderConfig = {
    shifts: ShiftConfig[];
};

export function HeaderEditor() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [seasonId, setSeasonId] = useState<string | null>(null);
    const [config, setConfig] = useState<HeaderConfig>({ shifts: [] });
    const [year, setYear] = useState(new Date().getFullYear());
    const [quarter, setQuarter] = useState(Math.ceil((new Date().getMonth() + 1) / 3));
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    // Default template from legacy screenshot
    const DEFAULT_SHIFTS: ShiftConfig[] = [
        // REGULATION
        { name: 'R1', label: 'R1', type: 'REGULATION', time: '08h-14h' },
        { name: 'R2', label: 'R2', type: 'REGULATION', time: '14h-20h' },
        // GOLFS
        { name: 'G1', label: 'G1', type: 'GOLFS', time: '20h-07h' },
        { name: 'G2', label: 'G2', type: 'GOLFS', time: '07h-16h' },
        { name: 'G3', label: 'G3', type: 'GOLFS', time: '20h-07h' },
        { name: 'G4', label: 'G4', type: 'GOLFS', time: '07h-15h' },
        { name: 'G5', label: 'G5', type: 'GOLFS', time: '08h30-16h30' },
        { name: 'G6', label: 'G6', type: 'GOLFS', time: '21h-05h' },
        { name: 'G7', label: 'G7', type: 'GOLFS', time: '19h-03h' },
        { name: 'G8', label: 'G8', type: 'GOLFS', time: '17h-01h' },
        { name: 'G9', label: 'G9', type: 'GOLFS', time: '16h-24h' },
        { name: 'G10', label: 'G10', type: 'GOLFS', time: '15h-23h' },
        { name: 'G11', label: 'G11', type: 'GOLFS', time: '14h-22h' },
        { name: 'G12', label: 'G12', type: 'GOLFS', time: '12h-20h' },
        { name: 'G13', label: 'G13', type: 'GOLFS', time: '10h-18h' },
        // DRANCY
        { name: 'URM_C1', label: 'URM C1 - C2', type: 'DRANCY', time: '10h-20h' },
        // MMG DRANCY
        { name: 'MMG1', label: 'MMG Drancy 1', type: 'MMG_DRANCY', time: '08h-14h' },
        { name: 'MMG2', label: 'MMG Drancy 2', type: 'MMG_DRANCY', time: '14h-20h' },
        { name: 'MMG3', label: 'MMG Drancy 3', type: 'MMG_DRANCY', time: '20h-24h' },
        // EPINAY
        { name: 'E_URM_C1', label: 'E URM C1 - C2', type: 'EPINAY', time: '10h-20h' },
        { name: 'E_URM_C3', label: 'E URM C3', type: 'EPINAY', time: '20h-24h' },
    ];

    useEffect(() => {
        loadConfig();
    }, [year, quarter]);

    const loadConfig = async () => {
        setLoading(true);
        setSeasonId(null);
        setMessage(null);

        try {
            // Get season for specific year/quarter
            const { data: season } = await supabase
                .from('booking_season')
                .select('id, header_config')
                .eq('year', year)
                .eq('quarter', quarter)
                .maybeSingle();

            if (season) {
                setSeasonId(season.id);
                if (season.header_config) {
                    setConfig(season.header_config as HeaderConfig);
                } else {
                    setConfig({ shifts: DEFAULT_SHIFTS });
                }
            } else {
                setMessage({ type: 'error', text: `No configuration found for Q${quarter} ${year}.` });
                // Fallback for preview
                setConfig({ shifts: DEFAULT_SHIFTS });
            }
        } catch (e: any) {
            setMessage({ type: 'error', text: e.message });
        } finally {
            setLoading(false);
        }
    };

    const createSeason = async () => {
        setSaving(true);
        try {
            const { data, error } = await supabase
                .from('booking_season')
                .insert({
                    name: `Saison Q${quarter} ${year}`,
                    year: year,
                    quarter: quarter,
                    is_active: true, // Auto-activate for now? Or let admin decide?
                    current_round: 1,
                    header_config: { shifts: DEFAULT_SHIFTS }
                })
                .select()
                .single();

            if (error) throw error;
            setSeasonId(data.id);
            setConfig(data.header_config as HeaderConfig);
            setMessage({ type: 'success', text: 'New season created!' });
        } catch (e: any) {
            setMessage({ type: 'error', text: e.message });
        } finally {
            setSaving(false);
        }
    };

    // ... keep handleSave and helpers ...

    // Update valid types in Select
    const CATEGORIES = [
        { id: 'REGULATION', label: 'Regulation', color: 'text-blue-600' },
        { id: 'GOLFS', label: 'Golfs', color: 'text-yellow-600' },
        { id: 'DRANCY', label: 'Drancy', color: 'text-green-600' },
        { id: 'MMG_DRANCY', label: 'MMG Drancy', color: 'text-purple-600' },
        { id: 'EPINAY', label: 'Epinay', color: 'text-red-600' },
        { id: 'OTHER', label: 'Other', color: 'text-slate-600' },
    ];

    const handleSave = async () => {
        if (!seasonId) return;
        setSaving(true);
        setMessage(null);

        try {
            const { error } = await supabase
                .from('booking_season')
                .update({ header_config: config })
                .eq('id', seasonId);

            if (error) throw error;
            setMessage({ type: 'success', text: 'Configuration saved successfully!' });
        } catch (e: any) {
            setMessage({ type: 'error', text: 'Failed to save: ' + e.message });
        } finally {
            setSaving(false);
        }
    };

    const addShift = () => {
        setConfig(prev => ({
            shifts: [...prev.shifts, { name: `S${prev.shifts.length + 1}`, label: 'New', type: 'REGULATION', time: '08h-18h' }]
        }));
    };

    const removeShift = (index: number) => {
        setConfig(prev => ({
            shifts: prev.shifts.filter((_, i) => i !== index)
        }));
    };

    const updateShift = (index: number, field: keyof ShiftConfig, value: string) => {
        setConfig(prev => {
            const newShifts = [...prev.shifts];
            newShifts[index] = { ...newShifts[index], [field]: value };
            return { shifts: newShifts };
        });
    };

    if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-blue-600" /></div>;

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Toolbar */}
            <div className="bg-white border-b px-6 py-4 sticky top-14 z-20 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-4">
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">Calendar Headers</h1>
                        <p className="text-sm text-slate-500">Configure shifts for Q{quarter} {year}</p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    {/* Period Selector */}
                    <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg border border-slate-200">
                        <select
                            value={quarter}
                            onChange={(e) => setQuarter(Number(e.target.value))}
                            className="bg-transparent text-sm font-medium text-slate-700 p-1 outline-none cursor-pointer"
                        >
                            <option value={1}>Q1 (Jan-Mar)</option>
                            <option value={2}>Q2 (Apr-Jun)</option>
                            <option value={3}>Q3 (Jul-Sep)</option>
                            <option value={4}>Q4 (Oct-Dec)</option>
                        </select>
                        <div className="w-px h-4 bg-slate-300"></div>
                        <select
                            value={year}
                            onChange={(e) => setYear(Number(e.target.value))}
                            className="bg-transparent text-sm font-bold text-slate-900 p-1 outline-none cursor-pointer"
                        >
                            <option value={2024}>2024</option>
                            <option value={2025}>2025</option>
                            <option value={2026}>2026</option>
                            <option value={2027}>2027</option>
                        </select>
                    </div>

                    <button
                        onClick={handleSave}
                        disabled={saving || !seasonId}
                        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 shadow-sm"
                    >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        <span>Save Config</span>
                    </button>
                </div>
            </div>

            <div className="max-w-6xl mx-auto p-8">
                {message && (
                    <div className={cn("mb-6 p-4 rounded-lg flex justify-between items-center", message.type === 'success' ? "bg-green-100 text-green-700 font-medium" : "bg-red-100 text-red-700")}>
                        <span className="flex items-center gap-2">
                            {message.type === 'error' && <span className="font-bold">Notice:</span>}
                            {message.text}
                        </span>
                        {message.text.includes('No configuration found') && (
                            <button
                                onClick={createSeason}
                                className="bg-white text-red-700 px-3 py-1.5 rounded text-sm font-bold shadow-sm border border-red-200 hover:bg-red-50 transition-colors"
                            >
                                Initialize Q{quarter} {year}
                            </button>
                        )}
                    </div>
                )}

                <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                    <div className="p-4 bg-slate-50 border-b grid grid-cols-12 gap-4 text-sm font-semibold text-slate-700">
                        <div className="col-span-1 text-center">#</div>
                        <div className="col-span-2">ID (Internal)</div>
                        <div className="col-span-2">Label (Visible)</div>
                        <div className="col-span-3">Category</div>
                        <div className="col-span-3">Time Range</div>
                        <div className="col-span-1">Action</div>
                    </div>

                    <div className="divide-y">
                        {config.shifts.map((shift, idx) => (
                            <div key={idx} className="p-4 grid grid-cols-12 gap-4 items-center hover:bg-slate-50 transition-colors">
                                <div className="col-span-1 text-center text-slate-400 font-mono text-sm">{idx + 1}</div>
                                <div className="col-span-2">
                                    <input
                                        value={shift.name}
                                        onChange={(e) => updateShift(idx, 'name', e.target.value)}
                                        className="w-full px-2 py-1 border border-slate-300 rounded text-sm font-mono text-slate-900 bg-white"
                                        placeholder="R1"
                                    />
                                </div>
                                <div className="col-span-2">
                                    <input
                                        value={shift.label}
                                        onChange={(e) => updateShift(idx, 'label', e.target.value)}
                                        className="w-full px-2 py-1 border border-slate-300 rounded text-sm text-slate-900 bg-white"
                                        placeholder="R1"
                                    />
                                </div>
                                <div className="col-span-3">
                                    <select
                                        value={shift.type}
                                        onChange={(e) => updateShift(idx, 'type', e.target.value as any)}
                                        className="w-full px-2 py-1 border border-slate-300 rounded text-sm bg-white text-slate-900"
                                    >
                                        {CATEGORIES.map(category => (
                                            <option key={category.id} value={category.id}>
                                                {category.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="col-span-3">
                                    <input
                                        value={shift.time}
                                        onChange={(e) => updateShift(idx, 'time', e.target.value)}
                                        className="w-full px-2 py-1 border border-slate-300 rounded text-sm text-slate-900 bg-white"
                                        placeholder="08h-14h"
                                    />
                                </div>
                                <div className="col-span-1 flex justify-center">
                                    <button
                                        onClick={() => removeShift(idx)}
                                        className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}

                        {config.shifts.length === 0 && (
                            <div className="p-8 text-center text-slate-500 italic">
                                No columns defined. Add one below.
                            </div>
                        )}
                    </div>

                    <div className="p-4 bg-slate-50 border-t flex justify-center">
                        <button
                            onClick={addShift}
                            className="flex items-center gap-2 text-blue-600 font-medium hover:bg-blue-100 px-4 py-2 rounded-lg transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            Add Column
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
