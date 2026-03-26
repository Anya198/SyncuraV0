import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mail } from 'lucide-react';
import { useStore } from '../store/useStore';
import { supabase } from '../lib/supabase';

// Syncura wordmark SVG logo
const SyncuraLogo = () => (
  <svg viewBox="0 0 180 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-44 h-10">
    {/* S mark — two interlocking arcs */}
    <path
      d="M12 10 C6 10 2 14 2 19 C2 24 6 26 12 27 C18 28 22 30 22 35 C22 40 18 44 12 44"
      stroke="#7B61FF"
      strokeWidth="3"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M22 10 C28 10 32 14 32 19 C32 24 28 26 22 27"
      stroke="#0A0A14"
      strokeWidth="3"
      strokeLinecap="round"
      fill="none"
    />
    {/* Wordmark */}
    <text x="38" y="28" fontFamily="'Inter', system-ui, sans-serif" fontWeight="700" fontSize="20" fill="#0A0A14" letterSpacing="-0.5">
      syncura
    </text>
  </svg>
);

export function Login() {
  const setView = useStore((state) => state.setView);
  const setAuthMethod = useStore((state) => state.setAuthMethod);
  const [isLoadingGoogle, setIsLoadingGoogle] = useState(false);

  const handleSignInGoogle = async () => {
    setIsLoadingGoogle(true);
    setAuthMethod('google');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        scopes: 'email profile https://www.googleapis.com/auth/calendar.events',
        redirectTo: window.location.origin,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });
    if (error) {
      console.error('OAuth Error', error.message);
      setIsLoadingGoogle(false);
    }
  };

  const handleSignInEmail = () => {
    setAuthMethod('email');
    setView('auth');
  };

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden">
      {/* Top brand area — 55% of screen */}
      <div className="flex-1 flex flex-col items-center justify-center px-8 pb-6">
        {/* Glow orb behind logo */}
        <div className="relative flex flex-col items-center">
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="w-24 h-24 rounded-[2rem] mb-8 flex items-center justify-center relative"
            style={{ background: 'linear-gradient(135deg, #7B61FF 0%, #5B41DF 100%)' }}
          >
            {/* Inner S mark */}
            <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-12 h-12">
              <path
                d="M32 12C32 12 18 12 14 18C10 24 16 27 24 29C32 31 36 34 34 40C32 46 18 44 18 44"
                stroke="white"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
            {/* Glow */}
            <div
              className="absolute inset-0 rounded-[2rem] opacity-40 blur-xl"
              style={{ background: 'linear-gradient(135deg, #7B61FF, #5B41DF)', transform: 'scale(1.3)' }}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="text-center"
          >
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 mb-2">
              syncura
            </h1>
            <p className="text-gray-400 text-sm font-medium">Your AI-powered productivity system</p>
          </motion.div>
        </div>
      </div>

      {/* Bottom auth area */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="px-6 pb-14 pt-8 space-y-3 border-t border-gray-50"
      >
        <p className="text-xs font-bold tracking-widest uppercase text-gray-400 text-center mb-5">
          Get started
        </p>

        {/* Google Sign In */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleSignInGoogle}
          disabled={isLoadingGoogle}
          className="w-full bg-gray-900 text-white font-semibold py-4 rounded-2xl flex items-center justify-center space-x-3 shadow-lg hover:bg-black transition-all disabled:opacity-70"
        >
          {isLoadingGoogle ? (
            <svg className="animate-spin w-5 h-5 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="w-5 h-5" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
          )}
          <span>{isLoadingGoogle ? 'Connecting…' : 'Continue with Google'}</span>
        </motion.button>

        {/* Email Sign In */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleSignInEmail}
          className="w-full bg-white border-2 border-gray-100 text-gray-800 font-semibold py-4 rounded-2xl flex items-center justify-center space-x-3 hover:bg-gray-50 transition-all"
        >
          <Mail size={20} strokeWidth={2} className="text-gray-500" />
          <span>Continue with Email</span>
        </motion.button>

        <p className="text-xs text-gray-400 text-center pt-2">
          By continuing, you agree to our{' '}
          <span className="underline cursor-pointer">Terms</span> &{' '}
          <span className="underline cursor-pointer">Privacy Policy</span>
        </p>
      </motion.div>
    </div>
  );
}
