import React, { useState } from 'react';
import { cn } from '../lib/utils';
import { Play, Pause, RotateCcw, CalendarPlus, Users, Settings } from 'lucide-react';

function StatCard({ title, value, icon: Icon, color }: any) {
    return (
        <div className="rounded-xl border bg-white p-6 shadow-sm flex items-center justify-between">
            <div>
                <p className="text-sm font-medium text-slate-500">{title}</p>
                <h4 className="text-2xl font-bold mt-1">{value}</h4>
            </div>
            <div className={cn("p-3 rounded-full", color)}>
                <Icon className="h-6 w-6 text-white" />
            </div>
        </div>
    )
}

export function AdminDashboard() {
    const [isGenerating, setIsGenerating] = useState(false);

    const handleGenerateShifts = async () => {
        setIsGenerating(true);
        // Simulate API Call
        await new Promise(r => setTimeout(r, 2000));
        setIsGenerating(false);
        alert("Shifts generated for Q2 2024!");
    }

    return (
        <div className="bg-slate-50 min-h-screen">
            {/* 1. Status Section */}
            <section className="mb-10">
                <h2 className="text-xl font-bold mb-6 text-slate-800">System Status</h2>
                <div className="grid gap-6 md:grid-cols-3">
                    <StatCard
                        title="Queue Status"
                        value="Running"
                        icon={Play}
                        color="bg-green-500"
                    />
                    <StatCard
                        title="Current Round"
                        value="Round 1"
                        icon={RotateCcw}
                        color="bg-blue-500"
                    />
                    <StatCard
                        title="Active Doctors"
                        value="124"
                        icon={Users}
                        color="bg-purple-500"
                    />
                </div>
            </section>

            {/* 2. Controls Section */}
            <div className="grid gap-6 md:grid-cols-2">

                {/* Season Control */}
                <section className="bg-white rounded-xl border shadow-sm p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <Settings className="h-5 w-5 text-slate-500" />
                        <h3 className="font-bold text-lg">Season Control</h3>
                    </div>

                    <div className="space-y-4">
                        <div className="p-4 bg-green-50 border border-green-100 rounded-lg flex justify-between items-center">
                            <div>
                                <p className="font-bold text-green-900">System is Active</p>
                                <p className="text-sm text-green-700">Next process scheduled in 4:30m</p>
                            </div>
                            <button className="bg-white border border-green-200 text-green-700 hover:bg-green-100 px-3 py-1.5 rounded text-sm font-medium transition-colors">
                                Force Run
                            </button>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => window.location.href = '/admin/headers'}
                                className="flex-1 bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200 py-2 rounded-lg font-medium flex items-center justify-center gap-2"
                            >
                                <h3 className="text-sm">Edit Headers</h3>
                            </button>
                            <button className="flex-1 bg-red-50 text-red-600 hover:bg-red-100 border border-red-100 py-2 rounded-lg font-medium flex items-center justify-center gap-2">
                                <Pause className="h-4 w-4" /> Pause Season
                            </button>
                        </div>
                    </div>
                </section>

                {/* Data Management */}
                <section className="bg-white rounded-xl border shadow-sm p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <CalendarPlus className="h-5 w-5 text-slate-500" />
                        <h3 className="font-bold text-lg">Batch Actions</h3>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Generate Shifts</label>
                            <div className="flex gap-2">
                                <select className="flex-1 rounded-md border-slate-300 py-2 px-3 text-sm">
                                    <option>Quarter 1, 2024</option>
                                    <option>Quarter 2, 2024</option>
                                </select>
                                <button
                                    onClick={handleGenerateShifts}
                                    disabled={isGenerating}
                                    className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {isGenerating ? 'Processing...' : 'Generate'}
                                </button>
                            </div>
                            <p className="text-xs text-slate-500 mt-2">Will create empty DAY, NIGHT, WEEKEND slots for all days.</p>
                        </div>

                        <div className="pt-4 border-t">
                            <button className="text-blue-600 hover:underline text-sm font-medium">
                                Download Audit Logs (CSV)
                            </button>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}
