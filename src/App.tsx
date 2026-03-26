/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { Onboarding } from './components/Onboarding';
import { Login } from './components/Login';
import { Auth } from './components/Auth';
import { NeuroAudit } from './components/NeuroAudit';
import { Dashboard } from './components/Dashboard';
import { HabitDetail } from './components/HabitDetail';
import { CalendarSync } from './components/CalendarSync';
import { AIStrategist } from './components/AIStrategist';
import { Profile } from './components/Profile';
import { ExploreStrategy } from './components/ExploreStrategy';
import { BottomNav } from './components/BottomNav';
import { useStore } from './store/useStore';
import { AnimatePresence, motion } from 'motion/react';
import { supabase } from './lib/supabase';

export default function App() {
  const view = useStore((state) => state.view);
  const setSession = useStore((state) => state.setSession);
  const [sessionLoading, setSessionLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      // Store Google provider_token so AI Mentor can write to Calendar
      if (session?.provider_token) {
        sessionStorage.setItem('google_provider_token', session.provider_token);
      }
      if (session?.user) {
        useStore.getState().initializeStore();
      } else {
        // Force onboarding view if not logged in
        useStore.getState().setView('onboarding');
      }
      setSessionLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      // Persist provider_token on every auth change (e.g. fresh Google sign-in)
      if (session?.provider_token) {
        sessionStorage.setItem('google_provider_token', session.provider_token);
      }
      if (session?.user) {
        useStore.getState().initializeStore();
      } else if (event === 'SIGNED_OUT') {
        sessionStorage.removeItem('google_provider_token');
        useStore.getState().clearStore();
        useStore.getState().setView('onboarding');
      }
    });

    return () => subscription.unsubscribe();
  }, [setSession]);

  if (sessionLoading) {
    return (
      <Layout>
        <div className="flex-1 flex flex-col items-center justify-center h-full bg-white">
          <div className="w-12 h-12 rounded-full bg-navy flex items-center justify-center mb-4 animate-pulse">
            <span className="text-white font-bold text-sm">S</span>
          </div>
          <p className="text-xs text-gray-400 tracking-widest uppercase">Loading...</p>
        </div>
      </Layout>
    );
  }

  const renderView = () => {
    switch (view) {
      case 'onboarding':
        return <Onboarding key="onboarding" />;
      case 'login':
        return <Login key="login" />;
      case 'auth':
        return <Auth key="auth" />;
      case 'survey':
        return <NeuroAudit key="survey" />;
      case 'dashboard':
        return <Dashboard key="dashboard" />;
      case 'habit-detail':
        return <HabitDetail key="habit-detail" />;
      case 'calendar-sync':
        return <CalendarSync key="calendar-sync" />;
      case 'ai-strategist':
        return <AIStrategist key="ai-strategist" />;
      case 'profile':
        return <Profile key="profile" />;
      case 'explore-strategy':
        return <ExploreStrategy key="explore-strategy" />;
      default:
        return <Dashboard key="dashboard" />;
    }
  };

  const showNav = ['dashboard', 'calendar-sync', 'ai-strategist', 'profile', 'habit-detail'].includes(view);

  return (
    <Layout>
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="flex-1 flex flex-col h-full overflow-hidden relative"
        >
          {renderView()}
        </motion.div>
      </AnimatePresence>
      {showNav && <BottomNav />}
    </Layout>
  );
}

