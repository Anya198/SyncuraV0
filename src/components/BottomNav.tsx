import React from 'react';
import { useStore } from '../store/useStore';
import { Home, Calendar, MessageSquare, User } from 'lucide-react';

export function BottomNav() {
  const view = useStore((state) => state.view);
  const setView = useStore((state) => state.setView);
  const userProfile = useStore((state) => state.userProfile);

  const today = new Date().toISOString().split('T')[0];
  const hasUnreadBriefing = userProfile && (!userProfile.last_briefing_date || userProfile.last_briefing_date !== today);

  const navItems = [
    { id: 'dashboard', icon: Home, label: 'Home' },
    { id: 'calendar-sync', icon: Calendar, label: 'Calendar' },
    { id: 'ai-strategist', icon: MessageSquare, label: 'AI Mentor' },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="absolute bottom-0 left-0 right-0 h-20 bg-white border-t border-gray-100 flex justify-around items-center px-6 z-50 pb-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = view === item.id || (view === 'habit-detail' && item.id === 'dashboard');
        return (
          <button
            key={item.id}
            onClick={() => setView(item.id as any)}
            className={`flex flex-col items-center justify-center space-y-1 w-16 h-16 transition-colors duration-300 ${
              isActive ? 'text-navy' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <div className="relative">
              <Icon size={24} strokeWidth={isActive ? 2 : 1.5} />
              {item.id === 'ai-strategist' && hasUnreadBriefing && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 border-2 border-white"></span>
                </span>
              )}
            </div>
            <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
