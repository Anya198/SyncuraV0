import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export type Category = {
  id: string;
  name: string;
  emoji?: string;
  color: string;
  bg: string;
  progress: number;
};

export type Habit = {
  id: string;
  title: string;
  category_id: string; // Updated from category
  scheduled_time: string | null;
  weight: number;
  streak: (boolean | null)[];
  currentStreak: number;
  completedToday: boolean;
  created_at?: string;
};

export type UserProfile = {
  firstName?: string;
  lastName?: string;
  email?: string;
  focusPeak: string;
  disruption: string;
  mentorType: string;
  ai_credits: number;
  last_briefing_date?: string;
  aiPrompt?: string;
  profilePicture?: string;
};

type AppState = {
  view: 'onboarding' | 'login' | 'auth' | 'survey' | 'dashboard' | 'habit-detail' | 'calendar-sync' | 'ai-strategist' | 'profile' | 'explore-strategy';
  setView: (view: AppState['view']) => void;
  authMethod: 'google' | 'email' | null;
  setAuthMethod: (method: 'google' | 'email' | null) => void;
  session: any | null;
  setSession: (session: any | null) => void;
  selectedHabitId: string | null;
  setSelectedHabitId: (id: string | null) => void;
  userProfile: UserProfile | null;
  setUserProfile: (profile: UserProfile | null) => void;
  hasSeenTips: boolean;
  setHasSeenTips: (seen: boolean) => void;
  categories: Category[];
  setCategories: (categories: Category[]) => void;
  addCategory: (category: Omit<Category, 'id' | 'progress'>) => Promise<void>;
  updateCategory: (id: string, category: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  habits: Habit[];
  setHabits: (habits: Habit[]) => void;
  addHabit: (habitData: Omit<Habit, 'id' | 'streak' | 'currentStreak' | 'completedToday'>) => Promise<void>;
  updateHabit: (id: string, habitData: Partial<Habit>) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  toggleHabitCompletion: (id: string) => Promise<void>;
  updateAiCredits: (amount: number) => Promise<void>;
  smartSuggestion: string | null;
  setSmartSuggestion: (suggestion: string | null) => void;
  initializeStore: () => Promise<void>;
  clearStore: () => void;
};

// Helper function to calculate category progress dynamically
const recalculateCategoryProgress = (categories: Category[], habits: Habit[]): Category[] => {
  return categories.map((cat) => {
    const catHabits = habits.filter((h) => h.category_id === cat.id);
    if (catHabits.length === 0) return { ...cat, progress: 0 };
    const completed = catHabits.filter((h) => h.completedToday).length;
    return { ...cat, progress: Math.round((completed / catHabits.length) * 100) };
  });
};

export const useStore = create<AppState>((set, get) => ({
  view: 'onboarding',
  setView: (view) => set({ view }),
  authMethod: null,
  setAuthMethod: (method) => set({ authMethod: method }),
  session: null,
  setSession: (session) => set({ session }),
  selectedHabitId: null,
  setSelectedHabitId: (id) => set({ selectedHabitId: id }),
  userProfile: null,
  setUserProfile: (profile) => set({ userProfile: profile }),
  updateAiCredits: async (amount) => {
    const { session, userProfile } = get();
    if (!session?.user || !userProfile) return;
    
    const newCredits = Math.max(0, userProfile.ai_credits + amount);
    const { error } = await supabase
      .from('profiles')
      .update({ ai_credits: newCredits })
      .eq('id', session.user.id);
      
    if (!error) {
      set({ userProfile: { ...userProfile, ai_credits: newCredits }});
    }
  },
  hasSeenTips: false,
  setHasSeenTips: (seen) => set({ hasSeenTips: seen }),
  
  smartSuggestion: null,
  setSmartSuggestion: (suggestion) => set({ smartSuggestion: suggestion }),
  
  categories: [],
  setCategories: (categories) => set({ categories }),
  addCategory: async (categoryData) => {
    const { session, habits } = get();
    if (!session?.user) return;
    
    const { data, error } = await supabase
      .from('categories')
      .insert({ ...categoryData, user_id: session.user.id })
      .select()
      .single();
      
    if (!error && data) {
      set((state) => ({ 
        categories: [...state.categories, { ...data, progress: 0 }] 
      }));
    }
  },
  updateCategory: async (id, categoryData) => {
    const { error } = await supabase
      .from('categories')
      .update(categoryData)
      .eq('id', id);
      
    if (!error) {
      set((state) => ({
        categories: state.categories.map((c) => (c.id === id ? { ...c, ...categoryData } : c)),
      }));
    }
  },
  deleteCategory: async (id) => {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (!error) {
      set((state) => {
        const remainingCategories = state.categories.filter((c) => c.id !== id);
        const remainingHabits = state.habits.filter((h) => h.category_id !== id);
        return {
          categories: recalculateCategoryProgress(remainingCategories, remainingHabits),
          habits: remainingHabits,
        };
      });
    }
  },
  
  habits: [],
  setHabits: (habits) => set({ habits }),
  
  addHabit: async (habitData) => {
    const { session, categories, habits } = get();
    if (!session?.user) return;
    
    const { data, error } = await supabase
      .from('habits')
      .insert({ ...habitData, user_id: session.user.id })
      .select()
      .single();
      
    if (!error && data) {
      const newHabit: Habit = {
        ...data,
        streak: [null, null, null, null, null, null, null],
        currentStreak: 0,
        completedToday: false,
        created_at: data.created_at
      };
      const updatedHabits = [...habits, newHabit];
      set({ 
        habits: updatedHabits,
        categories: recalculateCategoryProgress(categories, updatedHabits)
      });
    }
  },
  
  updateHabit: async (id, habitData) => {
    const { categories, habits } = get();
    const { error } = await supabase
      .from('habits')
      .update(habitData)
      .eq('id', id);
      
    if (!error) {
      const updatedHabits = habits.map((h) => (h.id === id ? { ...h, ...habitData } : h));
      set({
        habits: updatedHabits,
        categories: recalculateCategoryProgress(categories, updatedHabits)
      });
    }
  },
  
  deleteHabit: async (id) => {
    const { categories, habits } = get();
    const { error } = await supabase.from('habits').delete().eq('id', id);
    if (!error) {
      const updatedHabits = habits.filter((h) => h.id !== id);
      set({
        habits: updatedHabits,
        categories: recalculateCategoryProgress(categories, updatedHabits),
        selectedHabitId: get().selectedHabitId === id ? null : get().selectedHabitId
      });
    }
  },

  toggleHabitCompletion: async (id) => {
    const { session, habits, categories } = get();
    if (!session?.user) return;
    
    const habit = habits.find(h => h.id === id);
    if (!habit) return;
    
    const newCompleted = !habit.completedToday;
    const today = new Date().toISOString().split('T')[0];
    
    const updatedHabits = habits.map(h => {
      if (h.id === id) {
        return {
          ...h,
          completedToday: newCompleted,
          currentStreak: newCompleted ? h.currentStreak + 1 : Math.max(0, h.currentStreak - 1)
        };
      }
      return h;
    });

    // Optimistic Update
    set({
      habits: updatedHabits,
      categories: recalculateCategoryProgress(categories, updatedHabits)
    });

    if (newCompleted) {
      await supabase.from('habit_completions').insert({
        habit_id: id,
        user_id: session.user.id,
        completed_date: today,
        completed: true
      });
    } else {
      await supabase.from('habit_completions')
        .delete()
        .eq('habit_id', id)
        .eq('completed_date', today);
    }
  },
  
  initializeStore: async () => {
    const { session } = get();
    if (!session?.user) return;
    
    // 1. Fetch Profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();
      
    if (profile) {
      get().setUserProfile({
        firstName: profile.first_name,
        lastName: profile.last_name,
        email: profile.email,
        focusPeak: profile.focus_peak,
        disruption: profile.disruption,
        mentorType: profile.mentor_type,
        ai_credits: profile.ai_credits ?? 50,
        last_briefing_date: profile.last_briefing_date,
        aiPrompt: profile.ai_prompt,
        profilePicture: profile.profile_picture,
      });
      
      const currentView = get().view;
      if (currentView === 'onboarding' || currentView === 'auth') {
        get().setView('dashboard');
      }
    } else {
      // New user — no profile found yet. Send them through onboarding after login.
      get().setView('onboarding');
    }

    // 2. Fetch Categories
    const { data: categoriesData } = await supabase
      .from('categories')
      .select('*')
      .order('created_at', { ascending: true });
      
    // 3. Fetch Habits
    const { data: habitsData } = await supabase
      .from('habits')
      .select('*')
      .order('created_at', { ascending: true });
      
    // 4. Fetch Habit Completions for today
    const today = new Date().toISOString().split('T')[0];
    const { data: completionsData } = await supabase
      .from('habit_completions')
      .select('habit_id')
      .eq('completed_date', today)
      .eq('completed', true);
      
    const completedHabitIds = new Set(completionsData?.map(c => c.habit_id) || []);

    const loadedCategories = (categoriesData || []).map(c => ({
      id: c.id,
      name: c.name,
      emoji: c.emoji,
      color: c.color,
      bg: c.bg,
      progress: 0 
    }));

    const loadedHabits = (habitsData || []).map(h => ({
      id: h.id,
      title: h.title,
      category_id: h.category_id,
      scheduled_time: h.scheduled_time,
      weight: h.weight,
      streak: [null, null, null, null, null, null, null], // Mock streak for now
      currentStreak: 0, 
      completedToday: completedHabitIds.has(h.id),
      created_at: h.created_at
    }));
    
    // Calculate initial dynamic progress
    const finalizedCategories = recalculateCategoryProgress(loadedCategories, loadedHabits);

    set({ categories: finalizedCategories, habits: loadedHabits });
  },
  
  clearStore: () => {
    set({
      session: null,
      userProfile: null,
      categories: [],
      habits: [],
      view: 'onboarding',
      authMethod: null,
      selectedHabitId: null,
      smartSuggestion: null
    });
  }
}));
