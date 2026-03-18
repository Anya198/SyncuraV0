import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import { useStore, Category } from '../store/useStore';
import { generateSmartSuggestion } from '../lib/ai';
import { Check, X, MoreHorizontal, Briefcase, Dumbbell, Zap, Book, Heart, DollarSign, Plus, Star, Coffee, Music, Code, PenTool, Globe, Shield, Smile, Edit2, Trash2, ArrowRight, BrainCircuit, Flame, Bell } from 'lucide-react';

const iconMap: Record<string, React.ElementType> = {
  Zap, Briefcase, Dumbbell, Book, Heart, DollarSign, Star, Coffee, Music, Code, PenTool, Globe, Shield, Smile
};

const availableIcons = [
  'Zap', 'Briefcase', 'Dumbbell', 'Book', 'Heart', 'DollarSign', 'Star', 'Coffee', 'Music', 'Code', 'PenTool', 'Globe', 'Shield', 'Smile'
];

const availableColors = [
  { color: 'text-black', bg: 'bg-gray-100' },
  { color: 'text-gray-600', bg: 'bg-gray-200' },
];

export function Dashboard() {
  const [expandedHabit, setExpandedHabit] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [newCatName, setNewCatName] = useState('');
  const [newCatEmoji, setNewCatEmoji] = useState('🌟');
  const [newCatColorIndex, setNewCatColorIndex] = useState(0);

  const [isAddingHabit, setIsAddingHabit] = useState(false);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitCategoryId, setNewHabitCategoryId] = useState('');
  const [newHabitTime, setNewHabitTime] = useState('');
  const [newHabitWeight, setNewHabitWeight] = useState(1);

  const setView = useStore((state) => state.setView);
  const setSelectedHabitId = useStore((state) => state.setSelectedHabitId);
  const categories = useStore((state) => state.categories);
  const habits = useStore((state) => state.habits);
  const addCategory = useStore((state) => state.addCategory);
  const updateCategory = useStore((state) => state.updateCategory);
  const deleteCategory = useStore((state) => state.deleteCategory);
  const addHabit = useStore((state) => state.addHabit);
  const toggleHabitCompletion = useStore((state) => state.toggleHabitCompletion);
  const userProfile = useStore((state) => state.userProfile);
  const smartSuggestion = useStore((state) => state.smartSuggestion);
  const setSmartSuggestion = useStore((state) => state.setSmartSuggestion);
  const updateAiCredits = useStore((state) => state.updateAiCredits);

  const [isLoadingSuggestion, setIsLoadingSuggestion] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const { scrollY } = useScroll();
  const headerOpacity = useTransform(scrollY, [0, 50], [1, 0]);
  const headerY = useTransform(scrollY, [0, 50], [0, -20]);

  const [showGlow, setShowGlow] = useState(false);

  // Calculate PFC Load
  const totalPfcLoad = habits.reduce((acc, habit) => acc + habit.weight, 0);
  const completedPfcLoad = habits.filter(h => h.completedToday).reduce((acc, habit) => acc + habit.weight, 0);
  
  // Dynamic Scaling: If total habits > 4, scale goal to 3 points
  const scaledTotalPfcLoad = habits.length > 4 ? 3 : totalPfcLoad;
  const pfcProgressPercentage = scaledTotalPfcLoad === 0 ? 0 : Math.min((completedPfcLoad / scaledTotalPfcLoad) * 100, 100);

  const getFocusSubtext = () => {
    if (completedPfcLoad >= scaledTotalPfcLoad) return 'System Aligned';
    if (completedPfcLoad > 0) return 'Focusing on high-level ops';
    return 'Awaiting input';
  };

  // Trigger glow effect when a 3-point task is completed
  useEffect(() => {
    const hasCompletedDeepWork = habits.some(h => h.completedToday && h.weight === 3);
    if (hasCompletedDeepWork) {
      setShowGlow(true);
      const timer = setTimeout(() => setShowGlow(false), 500);
      return () => clearTimeout(timer);
    }
  }, [habits]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setStartX(e.pageX - (scrollRef.current?.offsetLeft || 0));
    setScrollLeft(scrollRef.current?.scrollLeft || 0);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.pageX - (scrollRef.current?.offsetLeft || 0);
    const walk = (x - startX) * 2;
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollLeft - walk;
    }
  };

  const handleHabitClick = (id: string) => {
    if (expandedHabit === id) {
      setSelectedHabitId(id);
      setView('habit-detail');
    } else {
      setExpandedHabit(id);
    }
  };

  const handleCategoryClick = (id: string) => {
    if (isDragging) return;
    setSelectedCategory(selectedCategory === id ? null : id);
  };

  const openAddCategory = () => {
    setEditingCategoryId(null);
    setNewCatName('');
    setNewCatEmoji('🌟');
    setNewCatColorIndex(0);
    setIsAddingCategory(true);
  };

  const handleEditCategory = (e: React.MouseEvent, cat: Category) => {
    e.stopPropagation();
    setEditingCategoryId(cat.id);
    setNewCatName(cat.name);
    setNewCatEmoji(cat.emoji || '🌟');
    const colorIdx = availableColors.findIndex(c => c.color === cat.color);
    setNewCatColorIndex(colorIdx >= 0 ? colorIdx : 0);
    setIsAddingCategory(true);
  };

  const handleSaveCategory = () => {
    if (!newCatName.trim()) return;
    const colorObj = availableColors[newCatColorIndex];
    
    if (editingCategoryId) {
      updateCategory(editingCategoryId, {
        name: newCatName,
        emoji: newCatEmoji,
        color: colorObj.color,
        bg: colorObj.bg,
      });
    } else {
      addCategory({
        name: newCatName,
        emoji: newCatEmoji,
        color: colorObj.color,
        bg: colorObj.bg,
      });
    }
    
    setIsAddingCategory(false);
    setEditingCategoryId(null);
    setNewCatName('');
  };

  const handleDeleteCategory = () => {
    if (editingCategoryId) {
      deleteCategory(editingCategoryId);
      if (selectedCategory === editingCategoryId) {
        setSelectedCategory(null);
      }
    }
    setIsAddingCategory(false);
    setEditingCategoryId(null);
    setNewCatName('');
  };

  const openAddHabit = () => {
    setNewHabitTitle('');
    setNewHabitCategoryId(categories.length > 0 ? categories[0].id : '');
    setNewHabitTime('08:00');
    setNewHabitWeight(2);
    setIsAddingHabit(true);
  };

  const handleSaveHabit = () => {
    if (!newHabitTitle.trim() || !newHabitCategoryId) return;
    
    addHabit({
      title: newHabitTitle,
      category_id: newHabitCategoryId,
      scheduled_time: newHabitTime || null,
      weight: newHabitWeight
    });
    
    setIsAddingHabit(false);
  };

  const filteredHabits = selectedCategory 
    ? habits.filter(h => h.category_id === selectedCategory)
    : habits;

  const completedCount = habits.filter(h => h.completedToday).length;
  const totalCount = habits.length;
  const progressPercentage = totalCount === 0 ? 0 : (completedCount / totalCount) * 100;

  // Generate smart suggestion based on AI 
  useEffect(() => {
    if (habits.length > 0 && userProfile && !smartSuggestion && !isLoadingSuggestion) {
      setIsLoadingSuggestion(true);
      generateSmartSuggestion(habits, userProfile, updateAiCredits).then(reply => {
        setSmartSuggestion(reply);
        setIsLoadingSuggestion(false);
      });
    }
  }, [habits, userProfile, smartSuggestion, isLoadingSuggestion, setSmartSuggestion, updateAiCredits]);
  
  // Morning Briefing Logic removed - handled in AIStrategist.tsx

  const hasSeenTips = useStore((state) => state.hasSeenTips);
  const setHasSeenTips = useStore((state) => state.setHasSeenTips);

  const [currentTip, setCurrentTip] = useState(0);
  const showTips = !hasSeenTips;

  const tips = [
    {
      title: "Today's Focus",
      text: "Monitor your daily PFC load and current completion percentage here.",
      align: "top"
    },
    {
      title: "Your Habits",
      text: "Swipe to manage active habits; gray circles indicate pending, black checkmarks indicate success.",
      align: "center"
    },
    {
      title: "Smart Suggestions",
      text: "Access your AI-generated 'Explore Strategy' to protect peak focus windows.",
      align: "center"
    },
    {
      title: "AI Mentor",
      text: "Tap to receive a directive audit of your consistency trends and behavioral triggers.",
      align: "bottom"
    }
  ];

  const handleNextTip = () => {
    if (currentTip < tips.length - 1) {
      setCurrentTip(currentTip + 1);
    } else {
      setHasSeenTips(true);
    }
  };

  return (
    <div className="flex-1 flex flex-col relative h-full bg-[#F9F9FB]">
      <div className="flex-1 overflow-y-auto pb-24 relative">
      
      {/* Quick Tips Overlay */}
      <AnimatePresence>
        {showTips && (
          <div className="absolute inset-0 z-[60] pointer-events-none flex flex-col justify-center px-6">
            <div className="absolute inset-0 bg-black/40 pointer-events-auto backdrop-blur-sm" onClick={handleNextTip} />
            <motion.div
              key={currentTip}
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -20 }}
              transition={{ type: "spring", damping: 20, stiffness: 300 }}
              className={`bg-[#FF6B00] text-white rounded-[24px] p-6 shadow-2xl pointer-events-auto relative z-10 ${
                tips[currentTip].align === 'top' ? 'mb-auto mt-32' : 
                tips[currentTip].align === 'bottom' ? 'mt-auto mb-32' : 'my-auto'
              }`}
            >
              <h3 className="font-bold text-lg mb-2">{tips[currentTip].title}</h3>
              <p className="text-sm text-white/90 leading-relaxed mb-6">{tips[currentTip].text}</p>
              <div className="flex justify-between items-center">
                <div className="flex space-x-1.5">
                  {tips.map((_, i) => (
                    <div key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${i === currentTip ? 'bg-white' : 'bg-white/30'}`} />
                  ))}
                </div>
                <button 
                  onClick={handleNextTip}
                  className="px-5 py-2.5 bg-white text-[#FF6B00] text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                >
                  {currentTip === tips.length - 1 ? "Got it" : "Next"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sticky Header with Glassmorphism */}
      <div className="sticky top-0 z-30 bg-[#F9F9FB]/80 backdrop-blur-xl px-6 pt-12 pb-4 border-b border-gray-100">
        <div className="flex justify-between items-center">
          <motion.div style={{ opacity: headerOpacity, y: headerY }}>
            <h1 className="text-2xl font-bold text-black tracking-tight">Overview</h1>
          </motion.div>
          
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => setView('profile')}
              className="w-10 h-10 rounded-full bg-[#f3d489] border border-gray-200 flex items-center justify-center shadow-sm overflow-hidden hover:opacity-90 transition-opacity"
            >
              <img 
                src={userProfile?.profilePicture || "https://api.dicebear.com/9.x/micah/svg?seed=Mika&backgroundColor=transparent"} 
                alt="Profile" 
                className="w-full h-full object-cover scale-110 translate-y-1" 
                referrerPolicy="no-referrer" 
              />
            </button>
          </div>
        </div>

        {/* Today's Focus Widget */}
        <motion.div 
          className="mt-6 bg-white rounded-[24px] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] flex items-center justify-between cursor-pointer"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          whileTap={{ scale: 0.98, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          onClick={() => setView('explore-strategy')}
        >
          <div>
            <h2 className="text-[20px] font-bold text-black">Today's Focus</h2>
            <p className="text-[14px] text-gray-500 mt-1">
              {getFocusSubtext()}
            </p>
          </div>
          
          <div className="relative w-16 h-16 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="32"
                cy="32"
                r="28"
                stroke="currentColor"
                strokeWidth="6"
                fill="transparent"
                className="text-gray-100"
              />
              <motion.circle
                cx="32"
                cy="32"
                r="28"
                stroke="currentColor"
                strokeWidth="6"
                fill="transparent"
                strokeDasharray={2 * Math.PI * 28}
                initial={{ strokeDashoffset: 2 * Math.PI * 28 }}
                animate={{ 
                  strokeDashoffset: (2 * Math.PI * 28) - ((pfcProgressPercentage / 100) * (2 * Math.PI * 28)),
                  stroke: showGlow ? '#FF6B00' : '#000000',
                  filter: showGlow ? 'drop-shadow(0 0 8px rgba(255,107,0,0.6))' : 'none'
                }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="text-black"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-black">
              {completedPfcLoad}/{scaledTotalPfcLoad}
            </div>
          </div>
        </motion.div>
      </div>

      <div className="px-6 mt-6">
        {/* Category Completion Cards */}
        <div 
          ref={scrollRef}
          onMouseDown={handleMouseDown}
          onMouseLeave={handleMouseLeave}
          onMouseUp={handleMouseUp}
          onMouseMove={handleMouseMove}
          className={`flex space-x-4 overflow-x-auto pb-6 -mx-6 px-6 snap-x ${isDragging ? 'cursor-grabbing' : 'cursor-grab'} select-none`}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <div 
                key={cat.id} 
                onClick={() => handleCategoryClick(cat.id)}
                className={`snap-center shrink-0 w-32 h-36 rounded-[24px] border ${isSelected ? 'border-black shadow-md bg-gray-50' : 'border-gray-200 shadow-sm bg-white'} p-4 flex flex-col justify-between transition-all relative`}
              >
                {isSelected && (
                  <button 
                    onClick={(e) => handleEditCategory(e, cat)}
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-400 hover:text-black transition-colors z-10 shadow-sm"
                  >
                    <Edit2 size={14} />
                  </button>
                )}
                <div className="flex justify-between items-start">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${cat.bg}`}>
                    {cat.emoji ? (
                      <span className="text-xl">{cat.emoji}</span>
                    ) : (
                      <Zap size={20} className={cat.color} strokeWidth={1.5} />
                    )}
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-black mb-2">{cat.name}</h3>
                  <div className="flex items-center justify-between">
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mr-3">
                      <div className={`h-full bg-black`} style={{ width: `${cat.progress}%` }} />
                    </div>
                    <span className="text-[10px] font-bold text-gray-400">{cat.progress}%</span>
                  </div>
                </div>
              </div>
            );
          })}
          
          {/* Add Category Button */}
          <div 
            onClick={openAddCategory}
            className="snap-center shrink-0 w-32 h-36 rounded-[24px] border-2 border-dashed border-gray-200 bg-transparent p-4 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-white border border-gray-100 flex items-center justify-center shadow-sm mb-3 text-gray-400">
              <Plus size={20} strokeWidth={2} />
            </div>
            <span className="text-xs font-bold text-gray-400">Add New</span>
          </div>
        </div>

        {/* Smart Suggestions */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div className="flex items-center space-x-2 mb-3">
            <BrainCircuit size={18} className="text-gray-400" />
            <h3 className="text-sm font-bold text-gray-600">Smart suggestions</h3>
          </div>
          <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm">
            <h4 className="font-bold text-black mb-2">AI Strategist</h4>
            {isLoadingSuggestion ? (
              <div className="flex space-x-1.5 mt-2 mb-4 items-center h-[20px]">
                <motion.div animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
                <motion.div animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
                <motion.div animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
              </div>
            ) : (
              <p className="text-sm text-gray-500 leading-relaxed mb-4">
                {smartSuggestion || "Focus on your highest weight habit during your peak window."}
              </p>
            )}
            <button 
              onClick={() => setView('explore-strategy')}
              className="text-sm font-bold text-black flex items-center hover:text-gray-600 transition-colors"
            >
              Explore Strategy <ArrowRight size={16} className="ml-1" />
            </button>
          </div>
        </motion.div>

        {/* Habit List System */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-black">
              {selectedCategory ? `${categories.find(c => c.id === selectedCategory)?.name} Habits` : "Your Habits"}
            </h2>
            {selectedCategory && (
              <button 
                onClick={() => setSelectedCategory(null)}
                className="text-xs font-bold text-gray-400 hover:text-black uppercase tracking-wider"
              >
                Clear Filter
              </button>
            )}
          </div>
          
          {filteredHabits.length === 0 ? (
            <div className="py-12 border-2 border-dashed border-gray-100 rounded-[24px] flex flex-col items-center justify-center">
              <p className="text-gray-400 font-medium mb-4">No habits found for this category.</p>
              <button 
                onClick={openAddHabit} 
                className="px-6 py-3 bg-black text-white rounded-full font-bold shadow-lg flex items-center hover:scale-105 transition-transform"
              >
                <Plus size={18} className="mr-2" strokeWidth={2.5} /> Add Habit
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHabits.map((habit, index) => {
                const isExpanded = expandedHabit === habit.id;
                const category = categories.find(c => c.id === habit.category_id);

                return (
                  <motion.div
                    key={habit.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 * index }}
                    className={`rounded-[24px] border transition-all duration-300 overflow-hidden ${
                      isExpanded ? 'border-black bg-white shadow-md' : 'border-gray-100 bg-white hover:border-gray-200 shadow-sm'
                    }`}
                  >
                    <div className="p-4 flex items-center justify-between cursor-pointer" onClick={() => handleHabitClick(habit.id)}>
                      <div className="flex items-center space-x-4">
                        <div className={`w-12 h-12 rounded-[16px] flex items-center justify-center ${category?.bg || 'bg-gray-100'}`}>
                          {category?.emoji ? (
                            <span className="text-2xl">{category.emoji}</span>
                          ) : (
                            <Zap size={20} className={category?.color || 'text-gray-500'} strokeWidth={1.5} />
                          )}
                        </div>
                        <div>
                          <span className={`font-bold block ${habit.completedToday ? 'text-gray-400 line-through' : 'text-black'}`}>
                            {habit.title}
                          </span>
                          <div className="flex items-center mt-1 space-x-2">
                            <span className="text-xs font-medium text-gray-400">{habit.scheduled_time}</span>
                            {habit.currentStreak > 0 && (
                              <span className="flex items-center text-[10px] font-bold text-orange-500 bg-orange-50 px-1.5 py-0.5 rounded-md">
                                <Flame size={10} className="mr-0.5" /> {habit.currentStreak}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleHabitCompletion(habit.id);
                        }}
                        className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${
                          habit.completedToday 
                            ? 'bg-black border-black text-white' 
                            : 'border-gray-200 text-transparent hover:border-gray-300'
                        }`}
                      >
                        <Check size={16} strokeWidth={3} />
                      </button>
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="px-4 pb-4 pt-2 border-t border-gray-50"
                        >
                          <div className="flex justify-between items-center mb-4">
                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">7-Day History</span>
                            <button className="text-gray-400 hover:text-black transition-colors">
                              <MoreHorizontal size={20} />
                            </button>
                          </div>
                          
                          <div className="flex justify-between items-center">
                            <div className="flex space-x-2 w-full justify-between">
                              {habit.streak.map((status, i) => (
                                <div
                                  key={i}
                                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                                    status === true
                                      ? 'bg-black text-white'
                                      : status === false
                                      ? 'bg-gray-100 text-gray-400'
                                      : 'border border-dashed border-gray-200 text-transparent'
                                  }`}
                                >
                                  {status === true && <Check size={14} strokeWidth={3} />}
                                  {status === false && <X size={14} strokeWidth={3} />}
                                </div>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div> {/* End scrollable content */}

      {/* Add/Edit Category Modal */}
      <AnimatePresence>
        {isAddingCategory && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[60] flex items-end justify-center bg-black/40 backdrop-blur-sm"
            onClick={() => setIsAddingCategory(false)}
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full bg-white rounded-t-[32px] p-6 pb-12 shadow-2xl relative max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-black">
                  {editingCategoryId ? 'Edit Category' : 'New Category'}
                </h3>
                <button onClick={() => setIsAddingCategory(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black hover:bg-gray-200 transition-colors">
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Name</label>
                  <input 
                    type="text" 
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g. Reading"
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition-all font-medium"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Emoji</label>
                  <input 
                    type="text" 
                    value={newCatEmoji}
                    onChange={(e) => setNewCatEmoji(e.target.value.slice(0, 2))}
                    placeholder="🌟"
                    className="w-16 p-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition-all font-medium text-center text-xl"
                  />
                </div>

                <div className="pt-4 flex space-x-3">
                  {editingCategoryId && (
                    <button 
                      onClick={handleDeleteCategory}
                      className="p-4 bg-gray-100 text-gray-500 font-bold rounded-2xl hover:bg-gray-200 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={20} />
                    </button>
                  )}
                  <button 
                    onClick={handleSaveCategory}
                    disabled={!newCatName.trim()}
                    className="flex-1 py-4 bg-black text-white font-bold rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                  >
                    {editingCategoryId ? 'Save Changes' : 'Create Category'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div> {/* End scrollable content */}

      {/* Floating Action Button for Habits */}
      <motion.button 
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={openAddHabit}
        className="absolute bottom-24 right-6 w-14 h-14 bg-black text-white rounded-full flex items-center justify-center shadow-[0_8px_30px_rgba(0,0,0,0.4)] transition-all z-[100]"
      >
        <Plus size={24} strokeWidth={2.5} />
      </motion.button>

      {/* Add Habit Modal */}
      <AnimatePresence>
        {isAddingHabit && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[60] flex items-end justify-center bg-black/40 backdrop-blur-sm"
            onClick={() => setIsAddingHabit(false)}
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full bg-white rounded-t-[32px] p-6 pb-12 shadow-2xl relative max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6 sticky top-0 bg-white z-10 py-2">
                <h3 className="text-xl font-bold text-black border-b-2 border-transparent">
                  New Habit
                </h3>
                <button onClick={() => setIsAddingHabit(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black hover:bg-gray-200 transition-colors">
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Habit Name</label>
                  <input 
                    type="text" 
                    value={newHabitTitle}
                    onChange={(e) => setNewHabitTitle(e.target.value)}
                    placeholder="e.g. Deep Work Block"
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition-all font-medium text-black"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Category</label>
                  <div className="relative">
                    <select 
                      value={newHabitCategoryId}
                      onChange={(e) => setNewHabitCategoryId(e.target.value)}
                      className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition-all font-medium text-black appearance-none"
                    >
                      <option value="" disabled>Select a category</option>
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                      <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Scheduled Time</label>
                  <input 
                    type="time" 
                    value={newHabitTime}
                    onChange={(e) => setNewHabitTime(e.target.value)}
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition-all font-medium text-black"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center">
                    Cognitive Weight
                    <span className="ml-2 w-4 h-4 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center text-[10px]" title="PFC load required. Light=1, Moderate=2, Deep=3">?</span>
                  </label>
                  <div className="flex space-x-3">
                    {[
                      { label: 'Light', value: 1, icon: Coffee },
                      { label: 'Moderate', value: 2, icon: Briefcase },
                      { label: 'Deep', value: 3, icon: BrainCircuit }
                    ].map(w => {
                      const isSelected = newHabitWeight === w.value;
                      const Icon = w.icon;
                      return (
                        <button
                          key={w.value}
                          onClick={() => setNewHabitWeight(w.value)}
                          className={`flex-1 py-3 px-2 rounded-2xl border-2 flex flex-col items-center justify-center transition-all ${
                            isSelected 
                              ? 'border-black bg-gray-50' 
                              : 'border-gray-100 hover:border-gray-200'
                          }`}
                        >
                          <Icon size={18} className={`mb-1 ${isSelected ? 'text-black' : 'text-gray-400'}`} />
                          <span className={`text-xs font-bold ${isSelected ? 'text-black' : 'text-gray-500'}`}>{w.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4">
                  <button 
                    onClick={handleSaveHabit}
                    disabled={!newHabitTitle.trim() || !newHabitCategoryId}
                    className="w-full py-4 bg-black text-white font-bold rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                  >
                    Create Habit
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

