import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import { LayoutDashboard, Users, Calendar, Settings, LogOut } from 'lucide-react';

export function Navbar() {
    const location = useLocation();

    const isActive = (path: string) => location.pathname === path;
    const isSection = (path: string) => location.pathname.startsWith(path);

    const navLinks = [
        { name: 'Matrix', path: '/', icon: Calendar },
        { name: 'Admin Console', path: '/admin', icon: LayoutDashboard },
        { name: 'Tours', path: '/admin/tours', icon: Users },
        { name: 'Headers', path: '/admin/headers', icon: Settings },
    ];

    return (
        <nav className="bg-white border-b px-4 py-3 flex justify-between items-center shadow-sm sticky top-0 z-50">
            <div className="flex items-center gap-6">
                <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                    <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">CdG</div>
                    <span className="font-bold text-lg text-slate-800 hidden md:block">ChoixDeGarde</span>
                </Link>

                <div className="hidden md:flex gap-1">
                    {navLinks.map((link) => (
                        <Link
                            key={link.path}
                            to={link.path}
                            className={cn(
                                "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                                isActive(link.path)
                                    ? "bg-blue-50 text-blue-700"
                                    : isSection(link.path) && link.path !== '/'
                                        ? "bg-slate-50 text-slate-700 hover:bg-slate-100"
                                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            )}
                        >
                            <link.icon className="w-4 h-4" />
                            {link.name}
                        </Link>
                    ))}
                </div>
            </div>

            <div className="flex items-center gap-4">
                <Link to="/profile" className="text-sm text-slate-600 hover:text-blue-600 hidden md:block">
                    My Profile
                </Link>
                <div className="h-4 w-px bg-slate-300 hidden md:block"></div>
                <button
                    onClick={() => supabase.auth.signOut()}
                    className="flex items-center gap-2 text-sm font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-md transition-colors"
                >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">Sign Out</span>
                </button>
            </div>
        </nav>
    );
}
