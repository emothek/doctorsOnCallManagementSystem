import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Eye, EyeOff } from 'lucide-react';
import { cn } from '../../lib/utils';

interface SortableUserProps {
    user: { id: string; name: string; initials: string; isSkipped?: boolean };
    onToggleSkip: (id: string) => void;
}

export function SortableUserItem({ user, onToggleSkip }: SortableUserProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: user.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : 1,
        opacity: isDragging ? 0.8 : 1
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={cn(
                "flex items-center justify-between p-3 mb-2 bg-white rounded-lg border border-slate-200 shadow-sm group select-none",
                user.isSkipped && "bg-slate-50 opacity-75 border-slate-100",
                isDragging && "shadow-lg ring-2 ring-blue-500/20 rotate-1"
            )}
        >
            <div className="flex items-center gap-3">
                <button
                    {...attributes}
                    {...listeners}
                    className="p-1 text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing"
                >
                    <GripVertical className="w-5 h-5" />
                </button>
                <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white",
                    user.isSkipped ? "bg-slate-300" : "bg-blue-600"
                )}>
                    {user.initials}
                </div>
                <div>
                    <div className={cn("font-medium", user.isSkipped ? "text-slate-500 line-through" : "text-slate-900")}>
                        {user.name}
                    </div>
                </div>
            </div>

            <button
                onClick={() => onToggleSkip(user.id)}
                className={cn(
                    "p-2 rounded-lg transition-colors",
                    user.isSkipped ? "text-slate-400 hover:bg-slate-100" : "text-slate-300 hover:text-red-500 hover:bg-red-50"
                )}
                title={user.isSkipped ? "Include in rotation" : "Skip this season"}
            >
                {user.isSkipped ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
        </div>
    );
}
