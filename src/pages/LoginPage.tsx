import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Lock, Mail } from 'lucide-react';
import { cn } from '../lib/utils';
import { Button, Input } from '../components/UI';

export function LoginPage() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        try {
            const { error } = await supabase.auth.signInWithOtp({ email });
            if (error) throw error;
            setMessage({ type: 'success', text: 'Check your email for the login link!' });
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message || 'An error occurred' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4">
            <div className="w-full max-w-sm space-y-6 rounded-xl border bg-white p-6 shadow-lg">
                <div className="space-y-2 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                        <Lock className="h-6 w-6 text-blue-600" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">ChoixDeGarde</h1>
                    <p className="text-sm text-slate-500">Enter your email to sign in to your account</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                        <label htmlFor="email" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                            <Input
                                id="email"
                                placeholder="name@example.com"
                                type="email"
                                className="pl-10"
                                value={email}
                                onChange={(e: any) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    {message && (
                        <div className={cn("p-3 rounded text-sm", message.type === 'error' ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600")}>
                            {message.text}
                        </div>
                    )}

                    <Button type="submit" isLoading={loading}>
                        Send Magic Link
                    </Button>
                </form>
            </div>
        </div>
    );
}
