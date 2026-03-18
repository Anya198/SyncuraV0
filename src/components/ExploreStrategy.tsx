import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../store/useStore';
import { ArrowLeft, BrainCircuit, Shield, Clock, Bot, CheckCircle2 } from 'lucide-react';

export function ExploreStrategy() {
  const setView = useStore((state) => state.setView);
  const userProfile = useStore((state) => state.userProfile);
  const [isDeploying, setIsDeploying] = useState(false);

  // Fallback defaults if userProfile is missing
  const focusPeak = userProfile?.focusPeak || 'Standard Work (09:00 - 17:00)';
  const disruption = userProfile?.disruption || 'Unplanned Meetings (External)';
  const mentorType = userProfile?.mentorType || 'Directive: Firm schedule protection.';

  // Parse Focus Window
  let focusTime = '09:00 - 17:00';
  if (focusPeak.includes('05:00')) focusTime = '05:00 - 09:00';
  if (focusPeak.includes('21:00')) focusTime = '21:00 - 01:00';

  // Parse Friction Shield
  let shieldTitle = 'Shielding against Unplanned Meetings';
  let shieldDesc = 'AI will auto-suggest polite declines in Gmail for non-essential invites during your focus block.';
  if (disruption.includes('Decision Fatigue')) {
    shieldTitle = 'Shielding against Decision Fatigue';
    shieldDesc = 'AI will auto-route low-priority decisions and surface only critical items to preserve your energy.';
  } else if (disruption.includes('Undefined Goals')) {
    shieldTitle = 'Shielding against Undefined Goals';
    shieldDesc = 'AI will prompt you for daily outcomes before unlocking your calendar to ensure structural alignment.';
  }

  // Parse Mentor Type
  const mentorBadge = mentorType.includes('Direct') ? 'Directive Strategist' : 'Empathetic Peer';

  // Identity Role (Defaulting to Founder/Operator for narrative)
  const identityRole = 'Founder';

  const handleApply = () => {
    setIsDeploying(true);
    setTimeout(() => {
      setView('dashboard');
    }, 2500);
  };

  return (
    <motion.div 
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="flex-1 flex flex-col bg-white relative overflow-hidden z-50"
    >
      {/* Header Architecture */}
      <div className="px-6 pt-12 pb-4 flex items-center justify-between bg-white z-20 sticky top-0">
        <button 
          onClick={() => setView('dashboard')}
          className="w-10 h-10 flex items-center justify-center -ml-2 text-black hover:bg-gray-50 rounded-full transition-colors"
        >
          <ArrowLeft size={20} strokeWidth={1.5} />
        </button>
        <h1 className="text-[16px] font-medium text-black tracking-tight">
          Strategic Alignment
        </h1>
        <div className="w-10" /> {/* Spacer for centering */}
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-32 space-y-8">
        
        {/* Core Insight Hero */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gray-50 rounded-[24px] p-6 border border-gray-100"
        >
          <div className="w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center mb-4 shadow-sm">
            <BrainCircuit size={20} className="text-black" strokeWidth={1.5} />
          </div>
          <h2 className="text-2xl font-bold text-black mb-3 font-serif">
            Your Focus Architecture
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            Your PFC activity peaks during {focusTime}. We have locked this slot for Deep Work to prevent decision fatigue. Your environment is now optimized for maximum output.
          </p>
        </motion.div>

        {/* Dynamic Protocol Cards */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
            Active Protocols
          </h3>

          {/* Protocol 1: Focus Window */}
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-r-[24px] rounded-l-md border-y border-r border-gray-100 border-l-4 border-l-[#FF6B00] shadow-sm p-5 flex items-start space-x-4"
          >
            <div className="mt-0.5">
              <Clock size={20} className="text-[#FF6B00]" strokeWidth={2} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-black mb-1">Focus Window</h4>
              <p className="text-sm text-gray-500 font-medium">{focusTime}</p>
            </div>
          </motion.div>

          {/* Protocol 2: Friction Shield */}
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-[24px] border border-gray-100 shadow-sm p-5"
          >
            <div className="flex items-center space-x-3 mb-2">
              <Shield size={18} className="text-black" strokeWidth={2} />
              <h4 className="text-sm font-bold text-black">{shieldTitle}</h4>
            </div>
            <p className="text-sm text-gray-500 leading-relaxed pl-7">
              {shieldDesc}
            </p>
          </motion.div>

          {/* Protocol 3: Mentorship Tone */}
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-[24px] border border-gray-100 shadow-sm p-5 flex items-center justify-between"
          >
            <div className="flex items-center space-x-3">
              <Bot size={18} className="text-black" strokeWidth={2} />
              <h4 className="text-sm font-bold text-black">AI Personality</h4>
            </div>
            <div className="px-3 py-1.5 bg-gray-100 rounded-full">
              <span className="text-[10px] font-bold text-black uppercase tracking-wider">
                {mentorBadge}
              </span>
            </div>
          </motion.div>
        </div>

        {/* Behavioral Mechanics Section */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="pt-4"
        >
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6">
            Projected Consistency
          </h3>
          <div className="flex justify-between items-center px-2">
            {[true, true, 'proj', 'proj', 'proj', 'proj', 'proj'].map((status, i) => (
              <div key={i} className="flex flex-col items-center space-y-2">
                <div 
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    status === true 
                      ? 'bg-[#0D1117] text-white' 
                      : 'border-2 border-dashed border-[#0D1117] text-transparent'
                  }`}
                >
                  {status === true && <CheckCircle2 size={14} strokeWidth={3} />}
                  {status === 'proj' && <div className="w-1.5 h-1.5 rounded-full bg-[#0D1117] opacity-30" />}
                </div>
                <span className="text-[10px] font-bold text-gray-400">
                  {['M','T','W','T','F','S','S'][i]}
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400 text-center mt-6 font-medium">
            Proposed schedule improves streak probability by 65%.
          </p>
        </motion.div>

      </div>

      {/* Primary Action */}
      <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-white via-white to-transparent z-30">
        <button 
          onClick={handleApply}
          className="w-full py-4 bg-[#FF6B00] text-white font-bold text-[15px] rounded-2xl shadow-lg shadow-orange-500/20 hover:bg-[#e66000] transition-colors active:scale-[0.98]"
        >
          Apply Strategy
        </button>
      </div>

      {/* Deployment Animation Overlay */}
      <AnimatePresence>
        {isDeploying && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-[#0D1117] flex flex-col items-center justify-center px-6 text-center"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', damping: 20, stiffness: 100, delay: 0.2 }}
              className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center mb-8 relative"
            >
              <motion.div 
                className="absolute inset-0 rounded-full border-2 border-[#FF6B00]"
                animate={{ scale: [1, 1.2, 1], opacity: [1, 0, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              <Shield size={32} className="text-[#FF6B00]" strokeWidth={1.5} />
            </motion.div>
            
            <motion.h2 
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-2xl font-bold text-white mb-3 font-serif"
            >
              Strategy deployed.
            </motion.h2>
            
            <motion.p 
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-gray-400 text-sm font-medium"
            >
              Your calendar is now shielded.
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}
