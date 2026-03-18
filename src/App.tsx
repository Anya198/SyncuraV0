/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { Layout } from './components/Layout';
import { Onboarding } from './components/Onboarding';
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

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        useStore.getState().initializeStore();
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (session?.user) {
        useStore.getState().initializeStore();
      } else if (event === 'SIGNED_OUT') {
        useStore.getState().clearStore();
      }
    });

    return () => subscription.unsubscribe();
  }, [setSession]);

  const renderView = () => {
    switch (view) {
      case 'onboarding':
        return <Onboarding key="onboarding" />;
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

