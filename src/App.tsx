import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { cn } from './lib/utils';
import { Lock, Mail, Loader2 } from 'lucide-react';

// --- Components ---
import { ShiftMatrix } from './components/ShiftMatrix';
import { AdminDashboard } from './pages/AdminDashboard';
import { UserProfile } from './pages/UserProfile';
import { TourManagement } from './pages/TourManagement';
import { HeaderEditor } from './pages/admin/HeaderEditor';
import { Layout } from './components/Layout';

function Button({ className, isLoading, children, ...props }: any) {
  return (
    <button
      className={cn(
        "flex h-10 w-full items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none",
        className
      )}
      disabled={isLoading}
      {...props}
    >
      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

function Input({ className, ...props }: any) {
  return (
    <input
      className={cn(
        "flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

// --- Pages ---

function LoginPage() {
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

function Dashboard() {
  const navigate = useNavigate();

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
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg border border-blue-100">
                <span className="text-blue-900 font-medium">Position</span>
                <span className="bg-blue-600 text-white text-sm font-bold px-2 py-1 rounded">5th</span>
              </div>
              <div className="text-sm text-slate-500">
                You are currently number <b>5</b> in the queue for <b>Tour 1</b>.
              </div>

              <div className="pt-4 border-t space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Round</span>
                  <span className="font-medium">1 / 3</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Est. Wait</span>
                  <span className="font-medium">2h 15m</span>
                </div>
              </div>

              <Button className="w-full">
                Refresh
              </Button>
            </div>
          </div>

          {/* Rules Card */}
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
              Tour Rules
            </h3>
            <div className="space-y-3 text-sm">
              <p className="text-slate-500">Current restrictions for <b>Tour 1</b>:</p>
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

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div className="h-screen w-full flex items-center justify-center"><Loader2 className="animate-spin text-blue-600" /></div>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={!session ? <LoginPage /> : <Navigate to="/" />} />

        <Route element={session ? <Layout /> : <Navigate to="/login" />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/tours" element={<TourManagement />} />
          <Route path="/admin/headers" element={<HeaderEditor />} />
          <Route path="/profile" element={<UserProfile />} />
          <Route path="/" element={<Dashboard />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
