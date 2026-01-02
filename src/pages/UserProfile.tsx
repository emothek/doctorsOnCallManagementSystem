import React, { useEffect, useState } from 'react';
import { User, Mail, Phone, ArrowLeft, Save, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';

export function UserProfile() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [initialsError, setInitialsError] = useState<string | null>(null);
    const [isInitialsEditable, setIsInitialsEditable] = useState(false);

    // User Data State
    const [formData, setFormData] = useState({
        id: '',
        full_name: '',
        curr_email: '', // Read only from auth
        initials: '',
        phone: '',
        role: 'doctor'
    });

    // Helper: Generate Initials
    const generateInitials = (name: string) => {
        if (!name) return '';
        const parts = name.trim().split(/\s+/);
        if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    // Helper: Check Uniqueness
    const checkInitialsUnique = async (initials: string): Promise<boolean> => {
        if (!initials) return true;
        const { data, error } = await supabase
            .from('users')
            .select('id')
            .eq('initials', initials)
            .neq('id', formData.id) // Exclude self
            .maybeSingle();

        // if data found, it's a conflict
        return !data;
    };

    // Fetch User Data
    useEffect(() => {
        const loadProfile = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                navigate('/login');
                return;
            }

            // Fetch public profile
            const { data: profile, error } = await supabase
                .from('users')
                .select('*')
                .eq('id', user.id)
                .single();

            if (profile) {
                setFormData({
                    id: user.id,
                    full_name: profile.full_name || '',
                    curr_email: user.email || '',
                    initials: profile.initials || '',
                    phone: profile.phone || '',
                    role: profile.role || 'doctor'
                });
            } else if (error) {
                console.error("Error loading profile:", error);
            }
            setLoading(false);
        };
        loadProfile();
    }, [navigate]);

    const handleSave = async () => {
        setSaving(true);
        setMessage(null);
        setInitialsError(null);

        // Final Validation
        const isUnique = await checkInitialsUnique(formData.initials);
        if (!isUnique) {
            setInitialsError('Initials are not unique.');
            setIsInitialsEditable(true);
            setSaving(false);
            return;
        }

        try {
            const { error } = await supabase
                .from('users')
                .update({
                    full_name: formData.full_name,
                    phone: formData.phone,
                    initials: formData.initials
                })
                .eq('id', formData.id);

            if (error) throw error;
            setMessage({ type: 'success', text: 'Profile updated successfully!' });
            setIsInitialsEditable(false);
        } catch (err: any) {
            setMessage({ type: 'error', text: 'Failed to save: ' + err.message });
        } finally {
            setSaving(false);
        }
    };

    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newName = e.target.value;
        const newInitials = generateInitials(newName);
        setFormData(prev => ({ ...prev, full_name: newName, initials: newInitials }));
        setInitialsError(null);
        setIsInitialsEditable(false); // Reset on name change
    };

    const handleNameBlur = async () => {
        const generated = formData.initials;
        if (generated) {
            const isUnique = await checkInitialsUnique(generated);
            if (!isUnique) {
                setInitialsError('Auto-generated initials taken. Please customize.');
                setIsInitialsEditable(true);
            } else {
                setInitialsError(null);
            }
        }
    };

    const handleInitialsBlur = async () => {
        if (!formData.initials) return;
        const isUnique = await checkInitialsUnique(formData.initials);
        if (!isUnique) {
            setInitialsError('These initials are already taken. Please modify.');
            setIsInitialsEditable(true);
        } else {
            setInitialsError(null);
        }
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-blue-600" /></div>;
    }

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <div className="bg-white border-b px-4 py-4 sticky top-0 z-20 shadow-sm">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate('/')}
                            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                        >
                            <ArrowLeft className="w-5 h-5 text-slate-600" />
                        </button>
                        <h1 className="text-xl font-bold text-slate-900">My Profile</h1>
                    </div>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-shadow shadow-sm hover:shadow-md disabled:opacity-50"
                    >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-4xl mx-auto p-6 md:p-8 space-y-8">

                {message && (
                    <div className={cn("p-4 rounded-lg text-sm font-medium",
                        message.type === 'success' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    )}>
                        {message.text}
                    </div>
                )}

                {/* Identity Card */}
                <div className="bg-white rounded-2xl shadow-sm border p-8 flex flex-col md:flex-row items-center gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="relative group">
                        <div className="w-32 h-32 rounded-full bg-blue-50 border-4 border-white shadow-lg flex items-center justify-center text-blue-600 text-3xl font-bold">
                            {formData.initials || '?'}
                        </div>
                        {/* Avatar upload placeholder - implementation later */}
                        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                            <span className="text-white text-xs font-semibold">Change</span>
                        </div>
                    </div>
                    <div className="text-center md:text-left space-y-2">
                        <h2 className="text-3xl font-bold text-slate-900">{formData.full_name || 'Dr. Not Set'}</h2>
                        <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium capitalize">{formData.role}</span>
                            {/* Tour could be fetched from access_queue later */}
                            <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm font-medium">Tour 1</span>
                        </div>
                        <p className="text-slate-500 max-w-md">Update your personal details and contact information here. These details will be visible to the administrators.</p>
                    </div>
                </div>

                {/* Form Section */}
                <div className="grid gap-8 md:grid-cols-3">
                    {/* Section Title */}
                    <div className="md:col-span-1">
                        <h3 className="text-lg font-semibold text-slate-900">Personal Information</h3>
                        <p className="text-sm text-slate-500 mt-1">Basic identification details used for booking shifts.</p>
                    </div>

                    {/* Fields */}
                    <div className="md:col-span-2 bg-white rounded-xl shadow-sm border p-6 space-y-6">
                        <div className="grid gap-6 md:grid-cols-2">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700">Full Name</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                    <input
                                        className="w-full pl-10 h-10 rounded-md border border-slate-300 px-3 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400"
                                        value={formData.full_name}
                                        onChange={handleNameChange} // Update initials logic linked here
                                        onBlur={handleNameBlur}     // Check uniqueness on blur
                                        placeholder="Dr. John Doe"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700">
                                    Initials
                                    {!isInitialsEditable && <span className="text-slate-400 font-normal ml-1">(Auto-generated)</span>}
                                </label>
                                <input
                                    className={cn(
                                        "w-full h-10 rounded-md border px-3 font-mono transition-colors",
                                        isInitialsEditable || initialsError
                                            ? "bg-white border-red-300 text-red-900 focus:ring-2 focus:ring-red-500"
                                            : "bg-slate-50 border-slate-200 text-slate-500"
                                    )}
                                    value={formData.initials}
                                    onChange={(e) => setFormData({ ...formData, initials: e.target.value.toUpperCase() })}
                                    onBlur={handleInitialsBlur}
                                    disabled={!isInitialsEditable && !initialsError} // Unlock if there's an error
                                />
                                {initialsError && <p className="text-xs text-red-600 mt-1">{initialsError}</p>}
                            </div>
                            <div className="space-y-2 md:col-span-2">
                                <label className="text-sm font-semibold text-slate-700">Email Address</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                    <input
                                        className="w-full pl-10 h-10 rounded-md border border-slate-200 px-3 bg-slate-50 text-slate-500 font-mono"
                                        value={formData.curr_email}
                                        disabled
                                    />
                                </div>
                            </div>
                            <div className="space-y-2 md:col-span-2">
                                <label className="text-sm font-semibold text-slate-700">Mobile Phone</label>
                                <div className="relative">
                                    <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                    <input
                                        className="w-full pl-10 h-10 rounded-md border border-slate-300 px-3 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        placeholder="+33 6 12 34 56 78"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
