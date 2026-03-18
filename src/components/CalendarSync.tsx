import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, AlertCircle, CheckCircle2, RefreshCw, ExternalLink, ChevronRight, Zap } from 'lucide-react';
import { useStore } from '../store/useStore';
import { supabase } from '../lib/supabase';
import {
  fetchCalendarEvents,
  detectConflicts,
  formatTime,
  formatDate,
  CalendarEvent,
  ConflictResult,
  getGoogleAccessToken,
} from '../lib/calendar';
import { chatWithStrategist } from '../lib/ai';

export function CalendarSync() {
  const habits = useStore((state) => state.habits);
  const userProfile = useStore((state) => state.userProfile);
  const updateAiCredits = useStore((state) => state.updateAiCredits);

  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [conflicts, setConflicts] = useState<ConflictResult[]>([]);
  const [draftedEmails, setDraftedEmails] = useState<Record<string, string>>({});
  const [generatingEmail, setGeneratingEmail] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Check if already connected to Google Calendar
  useEffect(() => {
    const checkConnection = async () => {
      const token = await getGoogleAccessToken();
      setIsConnected(!!token);
      setIsLoading(false);
      if (token) syncCalendar(token);
    };
    checkConnection();
  }, []);

  const syncCalendar = useCallback(async (token?: string) => {
    setIsSyncing(true);
    const calendarEvents = await fetchCalendarEvents();
    setEvents(calendarEvents);

    const habitSchedules = habits
      .filter(h => h.scheduled_time)
      .map(h => ({ id: h.id, title: h.title, scheduled_time: h.scheduled_time! }));

    const detected = detectConflicts(calendarEvents, habitSchedules);
    setConflicts(detected);
    setIsSyncing(false);
  }, [habits]);

  const handleConnect = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        scopes: 'email profile https://www.googleapis.com/auth/calendar.readonly',
        redirectTo: `${window.location.origin}/`,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });
    if (error) console.error('Calendar OAuth error:', error);
  };

  const handleDraftEmail = async (conflict: ConflictResult) => {
    if (!userProfile || (userProfile.ai_credits ?? 0) <= 0) return;
    setGeneratingEmail(conflict.event.id);

    const eventTime = formatTime(conflict.event.start);
    const eventDate = formatDate(conflict.event.start);

    const userMessage = `Draft a short, polite, professional email to decline or reschedule the meeting "${conflict.event.summary}" on ${eventDate} at ${eventTime}, because it conflicts with my "${conflict.habit.title}" deep work habit block. Keep it under 4 sentences. Just give the email body, no subject line.`;

    const messages = [{ role: 'user' as const, content: userMessage }];
    try {
      const reply = await chatWithStrategist(messages, userProfile, habits, updateAiCredits);
      setDraftedEmails(prev => ({ ...prev, [conflict.event.id]: reply }));
    } catch (err) {
      console.error('AI draft error:', err);
    }
    setGeneratingEmail(null);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-navy border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-50 pb-24 overflow-y-auto">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md px-6 py-4 border-b border-gray-100 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-navy tracking-tight">Calendar Sync</h1>
            <p className="text-xs text-gray-400 mt-0.5">Protecting your deep work blocks</p>
          </div>
          {isConnected && (
            <button
              onClick={() => syncCalendar()}
              disabled={isSyncing}
              className="p-2 rounded-xl bg-gray-50 border border-gray-100 text-gray-400 hover:text-navy transition-colors"
            >
              <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
            </button>
          )}
        </div>
      </div>

      <div className="px-6 pt-6 space-y-6">
        {/* Connection Status */}
        {!isConnected ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center text-center py-12"
          >
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100 mb-6">
              <Calendar size={32} className="text-navy" strokeWidth={1.5} />
            </div>
            <h2 className="text-xl font-bold text-navy mb-2">Connect Google Calendar</h2>
            <p className="text-sm text-gray-500 mb-8 max-w-[260px] leading-relaxed">
              Allow Syncura to scan your calendar and detect meetings that conflict with your habit blocks.
            </p>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleConnect}
              className="w-full bg-navy text-white font-semibold py-4 rounded-2xl flex items-center justify-center space-x-2 shadow-sm"
            >
              <span>Connect Google Calendar</span>
              <ChevronRight size={16} />
            </motion.button>
          </motion.div>
        ) : (
          <>
            {/* Connection Badge */}
            <div className="flex items-center space-x-3 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-9 h-9 bg-green-50 rounded-full flex items-center justify-center">
                <CheckCircle2 size={18} className="text-green-500" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-navy">Google Calendar Connected</p>
                <p className="text-xs text-gray-400">{events.length} events scanned · Next 7 days</p>
              </div>
            </div>

            {/* Conflicts */}
            {isSyncing ? (
              <div className="flex items-center space-x-3 p-5 bg-white rounded-2xl border border-gray-100">
                <div className="w-5 h-5 border-2 border-navy border-t-transparent rounded-full animate-spin shrink-0" />
                <span className="text-sm font-medium text-navy">Scanning for conflicts...</span>
              </div>
            ) : conflicts.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center space-x-3 p-5 bg-green-50 rounded-2xl border border-green-100"
              >
                <CheckCircle2 size={20} className="text-green-500 shrink-0" />
                <p className="text-sm font-medium text-green-700">No conflicts detected! Your habit blocks are protected.</p>
              </motion.div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <AlertCircle size={14} className="text-orange" />
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                    {conflicts.length} Conflict{conflicts.length > 1 ? 's' : ''} Detected
                  </h3>
                </div>
                <AnimatePresence>
                  {conflicts.map((conflict, i) => (
                    <motion.div
                      key={conflict.event.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className="bg-white rounded-2xl border border-orange/20 shadow-sm overflow-hidden"
                    >
                      <div className="p-4 bg-orange/5">
                        <div className="flex items-start space-x-3">
                          <AlertCircle size={18} className="text-orange shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-navy text-sm truncate">{conflict.event.summary}</p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {formatDate(conflict.event.start)} · {formatTime(conflict.event.start)} – {formatTime(conflict.event.end)}
                            </p>
                            <p className="text-xs text-orange mt-1 font-medium">
                              Conflicts with: {conflict.habit.title}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 border-t border-gray-100">
                        {draftedEmails[conflict.event.id] ? (
                          <div>
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">AI-Drafted Response</p>
                            <p className="text-sm text-gray-700 leading-relaxed mb-3 italic">
                              "{draftedEmails[conflict.event.id]}"
                            </p>
                            <button
                              onClick={() => handleCopy(conflict.event.id, draftedEmails[conflict.event.id])}
                              className="w-full py-2.5 bg-navy text-white text-xs font-bold rounded-xl transition-colors hover:bg-navy/90"
                            >
                              {copiedId === conflict.event.id ? '✅ Copied!' : 'Copy to Clipboard'}
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleDraftEmail(conflict)}
                            disabled={generatingEmail === conflict.event.id || (userProfile?.ai_credits ?? 0) <= 0}
                            className="w-full py-3 flex items-center justify-center space-x-2 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-navy hover:bg-gray-100 transition-colors disabled:opacity-50"
                          >
                            {generatingEmail === conflict.event.id ? (
                              <>
                                <div className="w-4 h-4 border-2 border-navy border-t-transparent rounded-full animate-spin" />
                                <span>Drafting with AI...</span>
                              </>
                            ) : (
                              <>
                                <Zap size={14} />
                                <span>Draft Decline Email with AI</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}

            {/* Upcoming Events */}
            {events.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Upcoming Events</h3>
                <div className="space-y-2">
                  {events.slice(0, 8).map((event) => {
                    const isConflicted = conflicts.some(c => c.event.id === event.id);
                    return (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className={`p-3.5 bg-white rounded-xl border flex items-center space-x-3 ${
                          isConflicted ? 'border-orange/30 bg-orange/5' : 'border-gray-100'
                        }`}
                      >
                        <div className={`w-2 h-2 rounded-full shrink-0 ${isConflicted ? 'bg-orange' : 'bg-green-400'}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-navy truncate">{event.summary}</p>
                          <p className="text-xs text-gray-400">
                            {formatDate(event.start)} · {formatTime(event.start)}
                          </p>
                        </div>
                        {isConflicted && (
                          <span className="text-[10px] font-bold text-orange bg-orange/10 px-2 py-0.5 rounded-full shrink-0">CONFLICT</span>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
