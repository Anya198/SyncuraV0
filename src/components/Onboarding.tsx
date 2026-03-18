import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, Shield, Target, Zap, ArrowLeft, Mail } from 'lucide-react';
import { useStore } from '../store/useStore';
import { supabase } from '../lib/supabase';

const screens = [
  {
    icon: Calendar,
    text: 'Sync focus,\nprotect time.',
    blob: 'bg-blue-100',
    iconColor: 'text-blue-600',
  },
  {
    icon: Shield,
    text: 'Protect non-negotiable\nhabits.',
    blob: 'bg-orange-100',
    iconColor: 'text-orange-600',
  },
  {
    icon: Target,
    text: 'Prioritize high-level\noperations.',
    blob: 'bg-green-100',
    iconColor: 'text-green-600',
  },
  {
    icon: Zap,
    text: 'Optimize your\nhabit flow.',
    blob: 'bg-purple-100',
    iconColor: 'text-purple-600',
  },
];

const CircularProgressButton = ({ step, total, onClick, text }: { step: number, total: number, onClick: () => void, text: string }) => {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const progress = ((step + 1) / total) * 100;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center cursor-pointer group" onClick={onClick}>
      <svg className="w-24 h-24 transform -rotate-90">
        <circle
          cx="48"
          cy="48"
          r={radius}
          stroke="currentColor"
          strokeWidth="2"
          fill="transparent"
          className="text-gray-100"
        />
        <motion.circle
          cx="48"
          cy="48"
          r={radius}
          stroke="currentColor"
          strokeWidth="2"
          fill="transparent"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          className="text-black"
        />
      </svg>
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="absolute w-14 h-14 bg-black text-white rounded-full flex items-center justify-center text-[10px] font-bold tracking-widest uppercase shadow-lg"
      >
        {text}
      </motion.div>
    </div>
  );
};

export function Onboarding() {
  const [step, setStep] = useState(0);
  const setView = useStore((state) => state.setView);
  const setAuthMethod = useStore((state) => state.setAuthMethod);
  const session = useStore((state) => state.session);

  const nextStep = () => {
    if (step < screens.length - 1) {
      setStep(step + 1);
    }
  };

  const prevStep = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  const skip = () => {
    setStep(screens.length - 1);
  };

  const handleSignInGoogle = async () => {
    setAuthMethod('google');
    if (session) {
      setView('auth');
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        scopes: 'email profile https://www.googleapis.com/auth/calendar.readonly',
        redirectTo: window.location.origin,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });
    if (error) console.error('OAuth Error', error.message);
  };

  const handleSignInEmail = () => {
    setAuthMethod('email');
    setView('auth');
  };

  const currentScreen = screens[step];
  const CurrentIcon = currentScreen.icon;

  return (
    <div className="flex-1 flex flex-col bg-white relative overflow-y-auto">
      {/* Top Navigation */}
      <div className="flex justify-between items-center px-6 pt-12 pb-4 relative z-20 shrink-0">
        <button
          onClick={prevStep}
          className={`w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-50 transition-colors ${step === 0 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        >
          <ArrowLeft size={20} className="text-black" />
        </button>

        <button
          onClick={skip}
          className={`text-xs font-bold tracking-widest uppercase text-black hover:text-gray-600 transition-colors ${step === screens.length - 1 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        >
          Skip
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-8 relative z-10 py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center text-center w-full"
          >
            {/* Illustration Area */}
            <div className="relative w-64 h-64 mb-12 flex items-center justify-center">
              <motion.div
                initial={{ scale: 0.8, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 0.5, type: "spring" }}
                className={`absolute inset-0 ${currentScreen.blob} rounded-[40%_60%_70%_30%/40%_50%_60%_50%] animate-[blob_8s_ease-in-out_infinite] opacity-50`}
              />
              <motion.div
                initial={{ y: 20 }}
                animate={{ y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <CurrentIcon size={80} strokeWidth={1.5} className={`relative z-10 ${currentScreen.iconColor}`} />
              </motion.div>
            </div>

            {/* Typography */}
            <h1 className="font-serif text-3xl font-bold text-black tracking-tight leading-tight whitespace-pre-line mb-8">
              {currentScreen.text}
            </h1>

            {/* Step Indicator */}
            <div className="text-sm font-medium text-gray-400 tracking-widest">
              {step + 1} / {screens.length}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Action Area */}
      <div className="w-full pb-12 pt-8 flex flex-col items-center justify-center relative z-20 px-6 min-h-[160px]">
        {step < screens.length - 1 ? (
          <CircularProgressButton
            step={step}
            total={screens.length}
            onClick={nextStep}
            text="Next"
          />
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full space-y-3"
          >
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={handleSignInGoogle}
              className="w-full bg-black text-white font-medium py-4 rounded-2xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all"
            >
              <span>Continue with Google</span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={handleSignInEmail}
              className="w-full bg-white border-2 border-gray-100 text-black font-medium py-4 rounded-2xl flex items-center justify-center space-x-2 hover:bg-gray-50 transition-all"
            >
              <Mail size={20} strokeWidth={2} />
              <span>Continue with Email</span>
            </motion.button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
