import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Mail, Lock } from 'lucide-react';
import { useStore } from '../store/useStore';
import { supabase } from '../lib/supabase';

export function Auth() {
  const setView = useStore((state) => state.setView);
  const setUserProfile = useStore((state) => state.setUserProfile);
  const userProfile = useStore((state) => state.userProfile);
  const authMethod = useStore((state) => state.authMethod);
  const session = useStore((state) => state.session);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState(session?.user?.email || (authMethod === 'google' ? 'user@gmail.com' : ''));
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (firstName && lastName && email && (password || session)) {
      setIsLoading(true);
      setErrorMsg('');

      let error = null;
      let isNewUser = false;

      if (!session) {
        const resp = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              first_name: firstName,
              last_name: lastName,
            }
          }
        });

        error = resp.error;

        if (error && error.message.includes('already registered')) {
          const resetAuth = await supabase.auth.signInWithPassword({ email, password });
          error = resetAuth.error;
          isNewUser = false;
        } else if (!error) {
          isNewUser = true;
        }
      } else {
        isNewUser = true; // Completing setup for Google OAuth
      }

      if (error) {
        setIsLoading(false);
        setErrorMsg(error.message);
        return;
      }

      const currentSession = session || (await supabase.auth.getSession()).data.session;

      if (isNewUser && currentSession) {
        // Create profile in Supabase
        const { error: profileError } = await supabase.from('profiles').insert({
          id: currentSession.user.id,
          first_name: firstName,
          last_name: lastName,
          email: email,
          ai_credits: 50
        });
        
        setIsLoading(false);
        if (profileError && profileError.code !== '23505') { // ignore duplicate key if somehow exists
          console.error(profileError);
          setErrorMsg("Error creating profile. Please try again.");
          return;
        }

        setUserProfile({
          ...userProfile,
          firstName,
          lastName,
          email,
        } as any);
        setView('survey');
      } else if (!isNewUser) {
        // Existing user login
        setIsLoading(false);
        await useStore.getState().initializeStore(); // Re-sync store, routes to dashboard
      } else {
        // Email sent?
        setIsLoading(false);
        setErrorMsg('Please check your email to confirm registration.');
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-white relative overflow-y-auto px-6 pt-12 pb-24">
      <div className="flex items-center mb-12 shrink-0">
        <button
          onClick={() => setView('onboarding')}
          className="w-10 h-10 flex items-center justify-center -ml-2 rounded-full hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft size={20} className="text-black" />
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-1 flex flex-col"
      >
        <h1 className="text-3xl font-bold text-black tracking-tight mb-2">
          {authMethod === 'google' || session ? 'Complete Setup' : 'Create Account'}
        </h1>
        <p className="text-gray-500 mb-8">
          {authMethod === 'google' || session
            ? 'Please confirm your details to continue.'
            : 'Enter your details to get started.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4 flex-1">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">First Name</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-4 py-4 text-black focus:outline-none focus:border-black transition-colors"
              placeholder="Jane"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Last Name</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-4 py-4 text-black focus:outline-none focus:border-black transition-colors"
              placeholder="Doe"
              required
            />
          </div>
          
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Email</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Mail size={18} className="text-gray-400" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full bg-gray-50 border border-gray-100 rounded-2xl pl-11 pr-4 py-4 text-black focus:outline-none focus:border-black transition-colors ${(authMethod === 'google' || session) ? 'opacity-70 cursor-not-allowed' : ''}`}
                placeholder="jane@example.com"
                required
                readOnly={authMethod === 'google' || !!session}
              />
            </div>
          </div>

          {!session && authMethod === 'email' && (
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 flex justify-between">
                <span>Password</span>
                <button 
                  type="button" 
                  onClick={async () => {
                    if (!email || !email.includes('@')) {
                      setErrorMsg('Please enter a valid email to reset your password.');
                      return;
                    }
                    setIsLoading(true);
                    const { error } = await supabase.auth.resetPasswordForEmail(email, {
                      redirectTo: `${window.location.origin}/`,
                    });
                    setIsLoading(false);
                    if (error) setErrorMsg(error.message);
                    else setErrorMsg('Check your inbox for a password reset link.');
                  }}
                  className="text-gray-400 hover:text-black transition-colors normal-case tracking-normal"
                >
                  Forgot password?
                </button>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock size={18} className="text-gray-400" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-100 rounded-2xl pl-11 pr-4 py-4 text-black focus:outline-none focus:border-black transition-colors"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <p className={`text-sm font-medium ${errorMsg.includes('Check your inbox') ? 'text-green-600' : 'text-red-500'}`}>
              {errorMsg}
            </p>
          )}

          <div className="pt-8 mt-auto">
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={isLoading}
              className="w-full bg-black text-white font-medium py-4 rounded-2xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all disabled:opacity-70"
            >
              {isLoading ? "Processing..." : (authMethod === 'email' && !session ? "Sign In / Sign Up" : "Continue")}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
