import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../store/useStore';
import { CheckCircle2, Bell, BellOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { requestNotificationPermission, subscribeUserToPush, isNotificationsSupported } from '../lib/notifications';

const questions = [
  {
    id: 'focusPeak',
    part: 'PART 1',
    title: 'Energy Cycles',
    question: 'When is your focus peak?',
    purpose: 'We use this to map your natural energy cycles, allowing us to schedule your non-negotiable habits during peak Prefrontal Cortex (PFC) activity.',
    options: [
      'Early Bird (05:00 - 09:00)',
      'Mid Day Work Flow (09:00 - 17:00)',
      'Night Owl (21:00 - 01:00)',
    ],
  },
  {
    id: 'disruption',
    part: 'PART 2',
    title: 'Habit Friction',
    question: 'What disrupts your consistency?',
    purpose: 'This teaches your AI Strategist to recognize the environmental triggers that cause friction, so it can proactively scan your calendar and intercept them.',
    options: [
      'External (Unplanned Meetings)',
      'Internal (Decision Fatigue)',
      'Structural (Undefined Goals)',
    ],
  },
  {
    id: 'mentorType',
    part: 'PART 3',
    title: 'AI Persona',
    question: 'How should I correct you?',
    purpose: 'This helps us calibrate the tone of your AI Mentor, ensuring your daily summaries and voice briefings match your preferred coaching style.',
    options: [
      'Direct: Firm schedule protection.',
      'Empathetic: Supportive habit recovery.',
    ],
  }
];

export function NeuroAudit() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [notifStatus, setNotifStatus] = useState<'idle' | 'granted' | 'denied'>('idle');
  const setView = useStore((state) => state.setView);
  const setUserProfile = useStore((state) => state.setUserProfile);
  const session = useStore((state) => state.session);
  const userProfile = useStore((state) => state.userProfile);

  const handleSelect = (option: string) => {
    setAnswers({ ...answers, [questions[step].id]: option });
  };

  const handleNext = () => {
    if (step < questions.length - 1) {
      setStep(step - 1 + 2); // force re-render via state update implicitly
    } else {
      setStep(step + 1); // Move to success screen
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  const handleFinish = async () => {
    const focusPeak = answers.focusPeak || '';
    const disruption = answers.disruption || '';
    const mentorType = answers.mentorType || '';

    const aiPrompt = `You are an AI Mentor for a user. 
Their focus peak is: ${focusPeak}. 
Their main disruption is: ${disruption}. 
Your coaching style should be: ${mentorType}. 
Provide concise, actionable advice based on these parameters.`;

    setUserProfile({
      ...userProfile, // Preserve existing data like name/email
      focusPeak,
      disruption,
      mentorType,
      aiPrompt,
    } as any);

    if (session?.user?.id) {
      const { error } = await supabase.from('profiles').upsert({
        id: session.user.id,
        first_name: userProfile?.firstName || '',
        last_name: userProfile?.lastName || '',
        email: userProfile?.email || '',
        focus_peak: focusPeak,
        disruption: disruption,
        mentor_type: mentorType,
        ai_prompt: aiPrompt,
      });
      if (error) console.error("Error saving profile", error.message);
    }

    setView('dashboard');
  };

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermission();
    if (granted) {
      await subscribeUserToPush();
      setNotifStatus('granted');
    } else {
      setNotifStatus('denied');
    }
  };

  const isSuccessScreen = step === questions.length;

  return (
    <div className="flex-1 flex flex-col bg-white relative overflow-hidden">

      {!isSuccessScreen && (
        <div className="px-8 pt-12 pb-4 relative z-20">
          <h1 className="font-serif text-[28px] font-bold text-black leading-tight">
            Let's optimize your<br />habit together.
          </h1>
        </div>
      )}

      <div className="flex-1 flex flex-col relative z-10 w-full">

        {/* Progress Bar */}
        <div className="flex px-8 space-x-2 mb-6 mt-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= step ? 'bg-black' : 'bg-gray-200'
                }`}
            />
          ))}
        </div>

        <div className="flex-1 flex flex-col px-8 overflow-y-auto pb-4">
          <AnimatePresence mode="wait">
            {isSuccessScreen ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.4 }}
                className="flex-1 flex flex-col items-center justify-center text-center py-12"
              >
                <div className="relative mb-10">
                  <div className="absolute inset-0 bg-gray-100 rounded-full scale-150 opacity-50 animate-pulse" />
                  <CheckCircle2 size={80} className="text-black relative z-10" strokeWidth={1.5} />
                  {/* Decorative sparkles */}
                  <div className="absolute top-0 right-0 w-2 h-2 bg-black rounded-full transform translate-x-4 -translate-y-4" />
                  <div className="absolute bottom-0 left-0 w-1.5 h-1.5 bg-gray-400 rounded-full transform -translate-x-6 translate-y-2" />
                  <div className="absolute top-1/2 left-0 w-2 h-2 border border-gray-300 rounded-full transform -translate-x-8 -translate-y-4" />
                </div>

                <h2 className="font-serif text-2xl font-bold text-black mb-4">
                  Thank you for completing<br />the Neuro-Audit!
                </h2>
                <p className="text-sm text-gray-500 leading-relaxed max-w-[240px] mb-8">
                  Your AI Strategist is now configured to protect your focus and optimize your habits.
                </p>

                {/* Notification Permission Block */}
                {isNotificationsSupported() && notifStatus === 'idle' && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full bg-gray-50 rounded-[20px] p-5 border border-gray-100 text-left"
                  >
                    <div className="flex items-start space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-black flex items-center justify-center shrink-0">
                        <Bell size={20} className="text-white" />
                      </div>
                      <div>
                        <h4 className="font-bold text-black text-sm mb-1">Enable Habit Reminders</h4>
                        <p className="text-xs text-gray-500 leading-relaxed mb-3">Allow Syncura to remind you when a habit is due — straight to your device, even when the app is closed.</p>
                        <button
                          onClick={handleEnableNotifications}
                          className="px-4 py-2 bg-black text-white text-xs font-bold rounded-full hover:bg-gray-800 transition-colors"
                        >
                          Allow Notifications
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
                {notifStatus === 'granted' && (
                  <div className="flex items-center space-x-2 text-green-600 text-sm font-medium">
                    <Bell size={16} />
                    <span>Reminders enabled!</span>
                  </div>
                )}
                {notifStatus === 'denied' && (
                  <div className="flex items-center space-x-2 text-gray-400 text-sm">
                    <BellOff size={16} />
                    <span>You can enable reminders later in Settings.</span>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="flex flex-col flex-1"
              >
                <div className="mb-6">
                  <span className="text-[10px] font-bold text-gray-400 tracking-widest uppercase block mb-2">
                    {questions[step].part} • {questions[step].title}
                  </span>

                  <h3 className="text-lg font-bold text-black leading-tight mb-2">
                    {questions[step].question} <span className="text-gray-300">*</span>
                  </h3>
                  <p className="text-sm text-gray-500 leading-relaxed">
                    {questions[step].purpose}
                  </p>
                </div>

                <div className="space-y-3 flex-1">
                  {questions[step].options.map((option, i) => {
                    const isSelected = answers[questions[step].id] === option;
                    return (
                      <label
                        key={i}
                        className={`flex items-center p-4 rounded-2xl border-2 cursor-pointer transition-all ${isSelected ? 'border-black bg-gray-50' : 'border-gray-100 hover:border-gray-200'
                          }`}
                        onClick={() => handleSelect(option)}
                      >
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mr-4 transition-colors ${isSelected ? 'border-black' : 'border-gray-300'
                          }`}>
                          {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-black" />}
                        </div>
                        <span className={`text-sm transition-colors ${isSelected ? 'text-black font-semibold' : 'text-gray-600'
                          }`}>
                          {option}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Navigation */}
        <div className="p-8 pt-4 mt-auto bg-white relative z-20">
          {isSuccessScreen ? (
            <button
              onClick={handleFinish}
              className="w-full py-4 bg-black text-white font-bold text-sm rounded-2xl hover:bg-gray-900 transition-colors shadow-lg"
            >
              GO TO DASHBOARD
            </button>
          ) : (
            <div className="flex space-x-4">
              <button
                onClick={handleBack}
                className={`flex-1 py-4 border-2 border-gray-200 text-gray-600 font-bold text-sm rounded-2xl transition-colors ${step === 0 ? 'opacity-0 pointer-events-none' : 'hover:bg-gray-50'
                  }`}
              >
                BACK
              </button>
              <button
                onClick={handleNext}
                disabled={!answers[questions[step].id]}
                className="flex-1 py-4 bg-black text-white font-bold text-sm rounded-2xl hover:bg-gray-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
              >
                NEXT
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
