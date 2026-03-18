import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Download, Activity, Target, Settings, LogOut, ArrowLeft, Edit2, Bell, Globe, HelpCircle, MessageSquare, ChevronRight, X, Cpu, Zap } from 'lucide-react';
import { useStore } from '../store/useStore';
import { supabase } from '../lib/supabase';

export function Profile() {
  const [isDownloading, setIsDownloading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showPromptSettings, setShowPromptSettings] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  
  const setView = useStore((state) => state.setView);
  const userProfile = useStore((state) => state.userProfile);
  const setUserProfile = useStore((state) => state.setUserProfile);
  const habits = useStore((state) => state.habits);

  // Live-refresh credits from DB when Profile opens
  useEffect(() => {
    const refreshCredits = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user || !userProfile) return;
      const { data } = await supabase
        .from('profiles')
        .select('ai_credits')
        .eq('id', session.user.id)
        .single();
      if (data && userProfile) {
        setUserProfile({ ...userProfile, ai_credits: data.ai_credits ?? 50 });
      }
    };
    refreshCredits();
  }, []);

  const [aiPrompt, setAiPrompt] = useState(userProfile?.aiPrompt || '');
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleProfilePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (userProfile) {
          setUserProfile({ ...userProfile, profilePicture: reader.result as string });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDownload = () => {
    setIsDownloading(true);
    setTimeout(() => setIsDownloading(false), 2000);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    useStore.getState().clearStore();
    setView('onboarding');
  };

  // Calculate Cognitive Load
  const totalTasks = habits.length;
  const completedTasks = habits.filter(h => h.completedToday).length;
  const pendingTasks = totalTasks - completedTasks;
  const cognitiveLoadPercentage = totalTasks === 0 ? 0 : Math.round((pendingTasks / totalTasks) * 100);
  
  let cognitiveLoadStatus = 'Low';
  if (cognitiveLoadPercentage > 66) cognitiveLoadStatus = 'High';
  else if (cognitiveLoadPercentage > 33) cognitiveLoadStatus = 'Medium';

  // Mock 7-day consistency data
  const consistencyData = [40, 60, 100, 80, 60, 100, 86];

  return (
    <div className="flex-1 flex flex-col bg-[#F9F9FB] relative overflow-hidden">
      {/* Header */}
      <div className="px-6 pt-12 pb-4 flex items-center justify-between bg-[#F9F9FB] z-20 sticky top-0">
        <button 
          onClick={() => setView('dashboard')}
          className="w-10 h-10 flex items-center justify-center -ml-2 text-black hover:bg-gray-100 rounded-full transition-colors"
        >
          <ArrowLeft size={20} strokeWidth={1.5} />
        </button>
        <h1 className="text-[16px] font-medium text-black tracking-tight">
          My Profile
        </h1>
        <button 
          onClick={() => setShowSettings(true)}
          className="w-10 h-10 flex items-center justify-center -mr-2 text-black hover:bg-gray-100 rounded-full transition-colors"
        >
          <Settings size={20} strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-32">
        {/* Profile Info */}
        <div className="flex flex-col items-center mt-2 mb-8">
          <div className="relative mb-4">
            <div className="w-24 h-24 rounded-full bg-[#f3d489] border border-gray-200 flex items-center justify-center shadow-sm overflow-hidden">
              <img 
                src={userProfile?.profilePicture || "https://api.dicebear.com/9.x/micah/svg?seed=Mika&backgroundColor=transparent"} 
                alt="Profile" 
                className="w-full h-full object-cover scale-110 translate-y-1" 
                referrerPolicy="no-referrer" 
              />
            </div>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 w-8 h-8 bg-white border border-gray-200 rounded-full flex items-center justify-center text-gray-600 shadow-sm hover:bg-gray-50 transition-colors z-10"
            >
              <Edit2 size={14} strokeWidth={2} />
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleProfilePictureChange} 
              accept="image/*" 
              className="hidden" 
            />
          </div>
          <h2 className="text-xl font-bold text-black">
            {userProfile?.firstName && userProfile?.lastName 
              ? `${userProfile.firstName} ${userProfile.lastName}` 
              : 'User'}
          </h2>
          <p className="text-sm text-gray-500 mt-1">{userProfile?.email || 'user@example.com'}</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          {/* Consistency Graph Card */}
          <div className="bg-white p-5 rounded-[24px] border border-gray-100 shadow-sm flex flex-col items-center justify-center">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Consistency</span>
            <div className="flex items-end space-x-1.5 h-12 mb-2">
              {consistencyData.map((val, i) => (
                <div key={i} className="w-2 bg-gray-100 rounded-t-sm relative flex flex-col justify-end h-full">
                  <motion.div 
                    initial={{ height: 0 }}
                    animate={{ height: `${val}%` }}
                    transition={{ delay: 0.1 * i, duration: 0.5 }}
                    className={`w-full rounded-t-sm ${i === consistencyData.length - 1 ? 'bg-[#FF6B00]' : 'bg-black'}`} 
                  />
                </div>
              ))}
            </div>
            <span className="text-lg font-bold text-black">86%</span>
          </div>

          {/* Cognitive Load Card */}
          <div className="bg-white p-5 rounded-[24px] border border-gray-100 shadow-sm flex flex-col items-center justify-center text-center">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Cognitive Load</span>
            <div className="relative w-12 h-12 mb-2 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-gray-100" />
                <motion.circle 
                  cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" 
                  strokeDasharray={2 * Math.PI * 20}
                  initial={{ strokeDashoffset: 2 * Math.PI * 20 }}
                  animate={{ strokeDashoffset: (2 * Math.PI * 20) - ((cognitiveLoadPercentage / 100) * (2 * Math.PI * 20)) }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className={cognitiveLoadStatus === 'High' ? 'text-red-500' : cognitiveLoadStatus === 'Medium' ? 'text-[#FF6B00]' : 'text-black'}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs font-bold text-black">{pendingTasks}</span>
              </div>
            </div>
            <span className="text-sm font-bold text-black">{cognitiveLoadStatus}</span>
          </div>
        </div>

        {/* Average Focus Stats (Kept from original) */}
        <div className="mb-8">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Average Focus Stats</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-5 bg-white rounded-[24px] border border-gray-100 shadow-sm">
              <div className="flex items-center space-x-2 text-black mb-2">
                <Activity size={16} strokeWidth={2} />
                <span className="text-xs font-bold uppercase tracking-wider">Deep Work</span>
              </div>
              <span className="text-2xl font-bold text-black">4.2h</span>
              <span className="text-xs text-gray-500 block mt-1">Daily Average</span>
            </div>
            <div className="p-5 bg-white rounded-[24px] border border-gray-100 shadow-sm">
              <div className="flex items-center space-x-2 text-black mb-2">
                <Target size={16} strokeWidth={2} />
                <span className="text-xs font-bold uppercase tracking-wider">Completion</span>
              </div>
              <span className="text-2xl font-bold text-black">86%</span>
              <span className="text-xs text-gray-500 block mt-1">Habit Success Rate</span>
            </div>
          </div>
        </div>

        {/* AI Intelligence */}
        <div className="mb-8">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">AI Intelligence</h3>
          <div className={`p-5 border rounded-[24px] flex items-center justify-between bg-white shadow-sm transition-colors ${
            (userProfile?.ai_credits ?? 0) === 0 ? 'border-red-200 bg-red-50' : 'border-gray-100 hover:border-black'
          }`}>
            <div className="flex items-center space-x-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-md ${
                (userProfile?.ai_credits ?? 0) === 0 ? 'bg-red-500' : 'bg-black'
              }`}>
                <Cpu size={24} strokeWidth={1.5} />
              </div>
              <div>
                <h4 className={`font-bold text-lg ${ (userProfile?.ai_credits ?? 0) === 0 ? 'text-red-600' : 'text-black'}`}>
                  {userProfile?.ai_credits ?? 0} Credits
                </h4>
                <p className="text-xs text-gray-500 mt-0.5">
                  {(userProfile?.ai_credits ?? 0) === 0 ? '⚠️ Top up to continue using AI' : 'Available for AI Strategist'}
                </p>
              </div>
            </div>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowUpgradeModal(true)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                (userProfile?.ai_credits ?? 0) === 0
                  ? 'bg-red-500 text-white hover:bg-red-600'
                  : 'bg-gray-100 text-black hover:bg-gray-200'
              }`}
            >
              {(userProfile?.ai_credits ?? 0) === 0 ? 'Top Up' : 'Upgrade'}
            </motion.button>
          </div>
        </div>

        <div className="mt-auto">
          <button 
            onClick={handleSignOut}
            className="w-full py-4 rounded-[24px] border border-gray-200 text-red-500 font-bold flex items-center justify-center space-x-2 hover:bg-red-50 transition-colors bg-white shadow-sm"
          >
            <LogOut size={20} strokeWidth={2} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Upgrade Credits Modal */}
      <AnimatePresence>
        {showUpgradeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm"
            onClick={() => setShowUpgradeModal(false)}
          >
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              transition={{ type: 'spring', damping: 25 }}
              className="w-full bg-white rounded-t-[32px] p-6 pb-10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-6" />
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-12 h-12 bg-navy rounded-2xl flex items-center justify-center">
                  <Zap size={22} className="text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-xl text-navy">AI Credits</h3>
                  <p className="text-xs text-gray-400">Power your AI Mentor sessions</p>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                {[
                  { credits: 50, label: 'Starter Pack', price: 'Free', note: 'Default for all new accounts', highlight: false },
                  { credits: 200, label: 'Professional', price: '$4.99', note: '~200 AI interactions', highlight: true },
                  { credits: 500, label: 'Elite', price: '$9.99', note: '~500 AI interactions', highlight: false },
                ].map((plan) => (
                  <div
                    key={plan.credits}
                    className={`p-4 rounded-2xl border flex items-center justify-between ${
                      plan.highlight
                        ? 'bg-navy text-white border-navy'
                        : 'bg-gray-50 border-gray-100 text-navy'
                    }`}
                  >
                    <div>
                      <p className={`font-bold ${plan.highlight ? 'text-white' : 'text-navy'}`}>{plan.label}</p>
                      <p className={`text-xs mt-0.5 ${plan.highlight ? 'text-blue-200' : 'text-gray-400'}`}>{plan.note}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold text-lg ${plan.highlight ? 'text-white' : 'text-navy'}`}>{plan.credits} cr</p>
                      <p className={`text-xs ${plan.highlight ? 'text-blue-200' : 'text-gray-400'}`}>{plan.price}</p>
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-center text-xs text-gray-400 mb-4">
                Full Stripe payment coming in the next update. Contact support to top up manually.
              </p>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowUpgradeModal(false)}
                className="w-full py-4 bg-gray-100 rounded-2xl text-sm font-semibold text-gray-500"
              >
                Close
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}

      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm"
            onClick={() => setShowSettings(false)}
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full bg-white rounded-t-[32px] p-6 pb-12 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-black">Settings</h3>
                <button onClick={() => setShowSettings(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black hover:bg-gray-200 transition-colors">
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>
              
              <div className="bg-white rounded-[24px] border border-gray-100 shadow-sm overflow-hidden mb-6">
                <div className="p-4 flex items-center justify-between border-b border-gray-50">
                  <div className="flex items-center space-x-3">
                    <Bell size={20} className="text-gray-400" strokeWidth={1.5} />
                    <span className="text-sm font-bold text-black">Notifications</span>
                  </div>
                  <button 
                    onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                    className={`w-12 h-6 rounded-full transition-colors relative ${notificationsEnabled ? 'bg-black' : 'bg-gray-200'}`}
                  >
                    <motion.div 
                      layout
                      className="w-5 h-5 bg-white rounded-full absolute top-0.5 shadow-sm"
                      animate={{ left: notificationsEnabled ? '26px' : '2px' }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                </div>

                <button className="w-full p-4 flex items-center justify-between border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center space-x-3">
                    <Globe size={20} className="text-gray-400" strokeWidth={1.5} />
                    <span className="text-sm font-bold text-black">Language</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-gray-400">English</span>
                    <ChevronRight size={16} className="text-gray-300" />
                  </div>
                </button>

                <button className="w-full p-4 flex items-center justify-between border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center space-x-3">
                    <HelpCircle size={20} className="text-gray-400" strokeWidth={1.5} />
                    <span className="text-sm font-bold text-black">FAQ</span>
                  </div>
                  <ChevronRight size={16} className="text-gray-300" />
                </button>

                <button 
                  onClick={() => setShowPromptSettings(true)}
                  className="w-full p-4 flex items-center justify-between border-b border-gray-50 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <Cpu size={20} className="text-gray-400" strokeWidth={1.5} />
                    <span className="text-sm font-bold text-black">AI Mentor Prompt</span>
                  </div>
                  <ChevronRight size={16} className="text-gray-300" />
                </button>

                <button className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center space-x-3">
                    <MessageSquare size={20} className="text-gray-400" strokeWidth={1.5} />
                    <span className="text-sm font-bold text-black">Contact Support</span>
                  </div>
                  <ChevronRight size={16} className="text-gray-300" />
                </button>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Prompt Settings Modal */}
      <AnimatePresence>
        {showPromptSettings && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[60] flex items-end justify-center bg-black/40 backdrop-blur-sm"
            onClick={() => setShowPromptSettings(false)}
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full bg-white rounded-t-[32px] p-6 pb-12 shadow-2xl flex flex-col h-[80vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-black">AI Mentor Prompt</h3>
                <button onClick={() => setShowPromptSettings(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black hover:bg-gray-200 transition-colors">
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>
              
              <div className="flex-1 flex flex-col">
                <p className="text-sm text-gray-500 mb-4">
                  Customize the system prompt used to instruct your AI Mentor. This was initially generated from your Neuro-Audit.
                </p>
                <textarea
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="flex-1 w-full bg-gray-50 border border-gray-100 rounded-2xl p-4 text-sm text-black focus:outline-none focus:border-black transition-colors resize-none mb-6 font-mono"
                  placeholder="Enter AI prompt..."
                />
                <button 
                  onClick={() => {
                    setUserProfile({ ...userProfile, aiPrompt } as any);
                    setShowPromptSettings(false);
                  }}
                  className="w-full py-4 bg-black text-white font-bold rounded-2xl hover:bg-gray-900 transition-colors shadow-lg"
                >
                  Save Prompt
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
