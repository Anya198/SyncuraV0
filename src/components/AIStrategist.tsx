import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Mic, Square, Paperclip, CalendarCheck, AlertCircle } from 'lucide-react';
import { useStore } from '../store/useStore';
import { chatWithStrategist, ChatMessage } from '../lib/ai';
import { supabase } from '../lib/supabase';
import ReactMarkdown from 'react-markdown';

// â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

type CalendarAction = {
  title: string;
  date: string;       // YYYY-MM-DD
  time: string;       // HH:MM (24h)
  duration_minutes: number;
  description?: string;
};

type Message = {
  id: number;
  text: string;
  sender: 'user' | 'ai';
  isVoice?: boolean;
  isError?: boolean;
  calendarStatus?: 'pending' | 'success' | 'error' | 'no_token';
  calendarTitle?: string;
};

// â”€â”€ Google Calendar API helper â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const addToGoogleCalendar = async (action: CalendarAction): Promise<void> => {
  const token = sessionStorage.getItem('google_provider_token');
  if (!token) throw new Error('NO_TOKEN');

  // Build RFC3339 start/end datetimes
  const [hours, minutes] = action.time.split(':').map(Number);
  const start = new Date(`${action.date}T${action.time}:00`);
  const end = new Date(start.getTime() + action.duration_minutes * 60 * 1000);

  const toRFC3339 = (d: Date) => d.toISOString();

  const event = {
    summary: action.title,
    description: action.description || 'Added by Syncura AI Mentor',
    start: { dateTime: toRFC3339(start) },
    end:   { dateTime: toRFC3339(end) },
  };

  const response = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(event),
    }
  );

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || 'Google Calendar API error');
  }
};

// â”€â”€ Parse calendar_action from AI reply â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const parseCalendarAction = (text: string): { clean: string; action: CalendarAction | null } => {
  const match = text.match(/<calendar_action>([\s\S]*?)<\/calendar_action>/);
  if (!match) return { clean: text, action: null };

  const clean = text.replace(/<calendar_action>[\s\S]*?<\/calendar_action>/, '').trim();
  try {
    const action = JSON.parse(match[1].trim()) as CalendarAction;
    return { clean, action };
  } catch {
    return { clean, action: null };
  }
};

// â”€â”€ Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export function AIStrategist() {
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, text: "I'm your AI Mentor. How can we optimize your focus today?", sender: 'ai' },
  ]);
  const [input, setInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const userProfile = useStore((state) => state.userProfile);
  const habits = useStore((state) => state.habits);
  const updateAiCredits = useStore((state) => state.updateAiCredits);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    const checkAndInjectBriefing = async () => {
      const today = new Date().toISOString().split('T')[0];
      if (userProfile && (!userProfile.last_briefing_date || userProfile.last_briefing_date !== today)) {
        const completed = habits.filter(h => h.completedToday).length;
        const total = habits.length;
        const successRate = total > 0 ? Math.round((completed / total) * 100) : 0;

        const briefingMessage = `**Morning Briefing**\n\nYou maintained an ${successRate}% success rate yesterday. Focus on completing your highest weight habit during your peak window **${userProfile.focusPeak}** to minimize **${userProfile.disruption}**.`;

        setMessages(prev => [...prev, { id: Date.now(), text: briefingMessage, sender: 'ai' }]);

        const sessionId = (await supabase.auth.getSession()).data.session?.user.id;
        if (sessionId) {
          const { error } = await supabase.from('profiles').update({ last_briefing_date: today }).eq('id', sessionId);
          if (!error) {
            useStore.getState().setUserProfile({ ...userProfile, last_briefing_date: today });
          }
        }
      }
    };

    checkAndInjectBriefing();
  }, []);

  const [showPaywall, setShowPaywall] = useState(false);

  const handleSend = async () => {
    if (!input.trim()) return;

    if ((userProfile?.ai_credits || 0) <= 0) {
      setShowPaywall(true);
      return;
    }

    const newMsg: Message = { id: Date.now(), text: input, sender: 'user' };
    const currentMessages = [...messages, newMsg];
    setMessages(currentMessages);
    setInput('');
    setIsTyping(true);

    try {
      const history: ChatMessage[] = currentMessages.map(m => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));

      const rawReply = await chatWithStrategist(history, userProfile, habits, updateAiCredits);

      // Parse any calendar action from the reply
      const { clean: displayText, action } = parseCalendarAction(rawReply);

      const aiMsgId = Date.now();

      if (action) {
        // Optimistically add message as "pending"
        setMessages(prev => [
          ...prev,
          { id: aiMsgId, text: displayText, sender: 'ai', calendarStatus: 'pending', calendarTitle: action.title },
        ]);

        // Try to create the calendar event
        try {
          await addToGoogleCalendar(action);
          setMessages(prev =>
            prev.map(m => m.id === aiMsgId ? { ...m, calendarStatus: 'success' } : m)
          );
        } catch (err: any) {
          const noToken = err.message === 'NO_TOKEN';
          setMessages(prev =>
            prev.map(m =>
              m.id === aiMsgId
                ? { ...m, calendarStatus: noToken ? 'no_token' : 'error' }
                : m
            )
          );
        }
      } else {
        setMessages(prev => [...prev, { id: aiMsgId, text: displayText, sender: 'ai' }]);
      }
    } catch (error: any) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { id: Date.now(), text: `Error: ${error.message}`, sender: 'ai', isError: true }]);
    } finally {
      setIsTyping(false);
    }
  };

  const toggleRecording = () => {
    setIsRecording(!isRecording);
    if (isRecording) {
      const newMsg: Message = { id: Date.now(), text: 'Voice note (0:05)', sender: 'user', isVoice: true };
      setMessages(prev => [...prev, newMsg]);
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        setMessages(prev => [
          ...prev,
          { id: Date.now(), text: "I've analyzed your voice note. Let's adjust your schedule.", sender: 'ai' },
        ]);
      }, 1500);
    }
  };

  return (
    // FIX: Use h-full flex flex-col so children fill the space without absolute positioning
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="shrink-0 bg-white/80 backdrop-blur-md z-10 px-6 py-4 flex items-center justify-between border-b border-gray-100">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-navy flex items-center justify-center">
            <span className="text-white font-bold text-sm">AI</span>
          </div>
          <div>
            <h2 className="font-bold text-navy leading-tight">Syncura Mentor</h2>
            <span className="text-xs text-gray-400">{userProfile?.mentorType || 'Strategist'} Mode</span>
          </div>
        </div>
        <div className="flex items-center space-x-1 px-3 py-1.5 bg-gray-50 rounded-full border border-gray-100 text-xs font-bold text-navy shadow-sm">
          <span>{userProfile?.ai_credits ?? 0}</span>
          <span className="text-gray-400 font-medium">Credits</span>
        </div>
      </div>

      {/* Messages â€” flex-1 scrolls independently */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[80%] p-4 rounded-2xl ${
                msg.sender === 'user'
                  ? 'bg-navy text-white rounded-tr-sm'
                  : msg.isError
                    ? 'bg-red-50 border border-red-200 text-red-600 rounded-tl-sm'
                    : 'bg-white border border-gray-100 text-navy rounded-tl-sm shadow-sm'
              }`}
            >
              {msg.isVoice ? (
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-white" />
                  </div>
                  <span className="text-sm font-medium">{msg.text}</span>
                </div>
              ) : (
                <div className="text-sm leading-relaxed whitespace-pre-wrap">
                  <ReactMarkdown
                    components={{
                      p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                      strong: ({node, ...props}) => <strong className="font-bold font-sans" {...props} />,
                      ul: ({node, ...props}) => <ul className="list-disc pl-4 mb-2" {...props} />,
                      ol: ({node, ...props}) => <ol className="list-decimal pl-4 mb-2" {...props} />,
                      li: ({node, ...props}) => <li className="mb-1" {...props} />,
                      a: ({node, ...props}) => <a className="text-orange underline" {...props} />,
                    }}
                  >
                    {msg.text}
                  </ReactMarkdown>
                </div>
              )}
            </div>

            {/* Calendar action status badge */}
            {msg.calendarStatus && (
              <div className={`mt-2 flex items-center space-x-1.5 text-xs font-medium px-3 py-1.5 rounded-full ${
                msg.calendarStatus === 'success'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : msg.calendarStatus === 'pending'
                    ? 'bg-blue-50 text-blue-600 border border-blue-200'
                    : 'bg-red-50 text-red-600 border border-red-200'
              }`}>
                {msg.calendarStatus === 'success' && <><CalendarCheck size={13} /><span>"{msg.calendarTitle}" added to Google Calendar</span></>}
                {msg.calendarStatus === 'pending' && <><span className="animate-pulse">â³</span><span>Adding to Google Calendarâ€¦</span></>}
                {msg.calendarStatus === 'error' && <><AlertCircle size={13} /><span>Failed to add event. Please try again.</span></>}
                {msg.calendarStatus === 'no_token' && (
                  <><AlertCircle size={13} /><span>Reconnect Google to add calendar events.</span></>
                )}
              </div>
            )}
          </motion.div>
        ))}

        {isTyping && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
            <div className="bg-white border border-gray-100 p-4 rounded-2xl rounded-tl-sm shadow-sm flex space-x-1.5">
              <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
              <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
              <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area â€” shrink-0 keeps it anchored above the nav bar */}
      <div className="shrink-0 bg-white border-t border-gray-100 p-4 px-6 pb-24">
        <AnimatePresence>
          {isRecording ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="flex items-center justify-between bg-orange/10 rounded-full p-2 pr-6"
            >
              <button
                onClick={toggleRecording}
                className="w-10 h-10 rounded-full bg-orange text-white flex items-center justify-center"
              >
                <Square size={16} fill="currentColor" />
              </button>
              <div className="flex-1 flex items-center justify-center space-x-1 px-4">
                {[...Array(12)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{ height: [8, Math.random() * 24 + 8, 8] }}
                    transition={{ repeat: Infinity, duration: 0.5 + Math.random() * 0.5 }}
                    className="w-1 bg-orange rounded-full"
                  />
                ))}
              </div>
              <span className="text-sm font-medium text-orange w-12 text-right animate-pulse">0:05</span>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center space-x-3"
            >
              <button className="text-gray-400 hover:text-navy transition-colors">
                <Paperclip size={20} />
              </button>
              <div className="flex-1 bg-gray-50 rounded-full flex items-center px-4 py-2 border border-gray-100">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask your mentor..."
                  className="flex-1 bg-transparent border-none focus:outline-none text-sm text-navy placeholder-gray-400"
                />
                <button
                  onClick={handleSend}
                  className={`ml-2 transition-colors ${input.trim() ? 'text-navy' : 'text-gray-300'}`}
                  disabled={!input.trim()}
                >
                  <Send size={18} />
                </button>
              </div>
              <button
                onClick={toggleRecording}
                className="w-10 h-10 rounded-full bg-navy text-white flex items-center justify-center hover:bg-navy/90 transition-colors"
              >
                <Mic size={18} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Zero-Credit Paywall Modal */}
      <AnimatePresence>
        {showPaywall && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm"
            onClick={() => setShowPaywall(false)}
          >
            <motion.div
              initial={{ y: 120 }}
              animate={{ y: 0 }}
              exit={{ y: 120 }}
              transition={{ type: 'spring', damping: 26 }}
              className="w-full bg-white rounded-t-[32px] p-6 pb-10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-6" />
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-navy/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">âš¡</span>
                </div>
                <h3 className="text-xl font-bold text-navy">Out of AI Credits</h3>
                <p className="text-sm text-gray-500 mt-2 max-w-[260px] mx-auto">
                  You've used all your credits. Top up to keep chatting with your AI Mentor.
                </p>
              </div>

              <div className="space-y-2 mb-6">
                <div className="p-4 bg-navy text-white rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="font-bold">Professional</p>
                    <p className="text-xs text-blue-200">~200 AI interactions</p>
                  </div>
                  <p className="font-bold text-lg">200 cr Â· $4.99</p>
                </div>
                <div className="p-4 bg-gray-50 text-navy rounded-2xl flex items-center justify-between border border-gray-100">
                  <div>
                    <p className="font-bold">Elite</p>
                    <p className="text-xs text-gray-400">~500 AI interactions</p>
                  </div>
                  <p className="font-bold text-lg">500 cr Â· $9.99</p>
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setShowPaywall(false);
                  useStore.getState().setView('profile');
                }}
                className="w-full py-4 bg-navy text-white font-bold rounded-2xl mb-3"
              >
                Go to Profile & Upgrade
              </motion.button>
              <button
                onClick={() => setShowPaywall(false)}
                className="w-full py-3 text-sm text-gray-400"
              >
                Dismiss
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}