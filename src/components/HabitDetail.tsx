import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../store/useStore';
import { supabase } from '../lib/supabase';
import { ArrowLeft, Calendar as CalendarIcon, Check, X, Bell, Edit2, Trash2, MoreVertical, Coffee, Briefcase, BrainCircuit } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, subDays, isSameDay } from 'date-fns';

export function HabitDetail() {
  const setView = useStore((state) => state.setView);
  const selectedHabitId = useStore((state) => state.selectedHabitId);
  const habits = useStore((state) => state.habits);
  const categories = useStore((state) => state.categories);
  const updateHabit = useStore((state) => state.updateHabit);
  const deleteHabit = useStore((state) => state.deleteHabit);

  const habit = habits.find(h => h.id === selectedHabitId);
  const category = categories.find(c => c.id === habit?.category_id);

  const [currentDate] = useState(new Date());
  const [allCompletions, setAllCompletions] = useState<string[]>([]);
  const [showMenu, setShowMenu] = useState(false);
  
  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editWeight, setEditWeight] = useState(1);

  // Delete State
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (!selectedHabitId) return;

    const fetchCompletions = async () => {
      const { data } = await supabase
        .from('habit_completions')
        .select('completed_date')
        .eq('habit_id', selectedHabitId)
        .order('completed_date', { ascending: false });
        
      if (data) {
        setAllCompletions(data.map(d => d.completed_date));
      }
    };
    fetchCompletions();
  }, [selectedHabitId]);

  if (!habit || !category) {
    return (
      <div className="flex-1 bg-white flex flex-col items-center justify-center p-6">
        <p className="text-gray-400">Habit not found.</p>
        <button onClick={() => setView('dashboard')} className="mt-4 text-black font-bold">Go Back</button>
      </div>
    );
  }

  // Calculate Streak
  let streak = 0;
  const todayStr = format(currentDate, 'yyyy-MM-dd');
  const completionSet = new Set(allCompletions);
  
  let d = currentDate;
  // If not completed today, start counting from yesterday
  if (!completionSet.has(todayStr)) {
    d = subDays(currentDate, 1);
  }
  
  while (completionSet.has(format(d, 'yyyy-MM-dd'))) {
    streak++;
    d = subDays(d, 1);
  }

  // Calculate Completion Rate
  const createdDate = habit.created_at ? new Date(habit.created_at) : currentDate;
  const daysSinceCreation = Math.max(1, Math.floor((currentDate.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)) + 1);
  const completionRate = Math.min(100, Math.round((allCompletions.length / daysSinceCreation) * 100));

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const handleEditClick = () => {
    setEditTitle(habit.title);
    setEditCategoryId(habit.category_id);
    setEditTime(habit.scheduled_time || '');
    setEditWeight(habit.weight);
    setShowMenu(false);
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (!editTitle.trim() || !editCategoryId) return;
    updateHabit(habit.id, {
      title: editTitle,
      category_id: editCategoryId,
      scheduled_time: editTime || null,
      weight: editWeight
    });
    setIsEditing(false);
  };

  const handleDelete = () => {
    deleteHabit(habit.id);
    setShowDeleteConfirm(false);
    setView('dashboard');
  };

  return (
    <div className="flex-1 flex flex-col bg-white overflow-y-auto pb-24 relative">
      {/* Header */}
      <div className="sticky top-0 bg-white/80 backdrop-blur-md z-10 px-6 py-4 flex items-center justify-between border-b border-gray-100">
        <button
          onClick={() => setView('dashboard')}
          className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-black hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft size={20} strokeWidth={2} />
        </button>
        <span className="text-sm font-medium text-gray-500 uppercase tracking-widest">Habit Details</span>
        
        <div className="flex space-x-2 relative">
          <button onClick={handleEditClick} className="w-10 h-10 rounded-full flex items-center justify-center text-gray-400 hover:text-black transition-colors">
            <Edit2 size={18} strokeWidth={2} />
          </button>
          <button onClick={() => setShowMenu(!showMenu)} className="w-10 h-10 rounded-full flex items-center justify-center text-gray-400 hover:text-black transition-colors">
            <MoreVertical size={20} strokeWidth={2} />
          </button>
          
          {/* Dropdown Menu */}
          <AnimatePresence>
            {showMenu && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute top-12 right-0 bg-white border border-gray-100 shadow-xl rounded-2xl overflow-hidden min-w-[160px] z-50"
              >
                <button 
                  onClick={() => { setShowMenu(false); setShowDeleteConfirm(true); }}
                  className="w-full text-left px-4 py-3 text-sm font-bold text-red-500 hover:bg-red-50 transition-colors flex items-center"
                >
                  <Trash2 size={16} className="mr-2" /> Delete Habit
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="px-6 pt-8 pb-12">
        {/* Title & Metadata */}
        <div className="mb-10">
          <div className="flex items-center space-x-3 mb-4">
            <span className={`px-3 py-1 ${category.bg} ${category.color} text-xs font-semibold rounded-full uppercase tracking-wider`}>
              {category.emoji} {category.name}
            </span>
            <span className="text-xs font-medium text-gray-400 flex items-center">
              <CalendarIcon size={12} className="mr-1" /> Created {format(createdDate, 'MMM d')}
            </span>
          </div>
          <h1 className="text-3xl font-bold text-black leading-tight mb-6">{habit.title}</h1>
          
          {habit.scheduled_time && (
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
              <div className="flex items-center space-x-3 text-black">
                <Bell size={20} strokeWidth={1.5} />
                <span className="font-medium">Scheduled Time</span>
              </div>
              <span className="text-lg font-semibold text-black">{habit.scheduled_time}</span>
            </div>
          )}
        </div>
        
        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-4 mb-10">
           <div className="p-4 rounded-2xl border border-gray-100 bg-white shadow-sm flex flex-col justify-center items-center">
             <span className="text-xs font-bold tracking-widest text-gray-400 uppercase mb-1">Current Streak</span>
             <span className="text-2xl font-bold text-black">{streak} <span className="text-sm font-medium text-gray-500 lowercase">days</span></span>
           </div>
           <div className="p-4 rounded-2xl border border-gray-100 bg-white shadow-sm flex flex-col justify-center items-center">
             <span className="text-xs font-bold tracking-widest text-gray-400 uppercase mb-1">Consistency</span>
             <span className="text-2xl font-bold text-black">{completionRate}%</span>
           </div>
        </div>

        {/* Calendar Grid */}
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-semibold text-black">{format(currentDate, 'MMMM yyyy')}</h2>
            <div className="flex space-x-4 text-xs font-medium text-gray-400">
              <span className="flex items-center"><div className="w-2 h-2 rounded-full bg-black mr-1.5" /> Done</span>
              <span className="flex items-center"><div className="w-2 h-2 border border-gray-300 rounded-full bg-white mr-1.5" /> Missed</span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-y-4 gap-x-2">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
              <div key={i} className="text-center text-xs font-medium text-gray-400 mb-2">
                {day}
              </div>
            ))}
            
            {/* Empty slots for start of month */}
            {Array.from({ length: monthStart.getDay() }).map((_, i) => (
              <div key={`empty-${i}`} className="h-10" />
            ))}

            {daysInMonth.map((day, i) => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const isCompleted = completionSet.has(dateStr);
              const isFuture = day > currentDate;
              const isBeforeCreation = day < createdDate && !isSameDay(day, createdDate);
              
              let status: boolean | null = null;
              if (isCompleted) status = true;
              else if (!isFuture && !isBeforeCreation) status = false;

              return (
                <div key={i} className="flex flex-col items-center justify-center space-y-1">
                  <span className={`text-[10px] font-medium ${isToday(day) ? 'text-black' : 'text-gray-400'}`}>
                    {format(day, 'd')}
                  </span>
                  <motion.div
                    whileTap={!isFuture && !isBeforeCreation ? { scale: 0.9 } : {}}
                    onClick={() => {
                        // Optional: Toggle completion state for past days if you want
                        // Not implemented for this stage
                    }}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      status === true
                        ? 'bg-black text-white shadow-sm'
                        : status === false
                        ? 'border border-gray-300 bg-white text-transparent'
                        : 'text-transparent' // future or before creation
                    }`}
                  >
                    {status === true && <Check size={14} strokeWidth={3} />}
                    {status === false && <X size={14} className="opacity-0" strokeWidth={3} />}
                  </motion.div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Edit Habit Modal */}
      <AnimatePresence>
        {isEditing && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm"
            onClick={() => setIsEditing(false)}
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
                  Edit Habit
                </h3>
                <button onClick={() => setIsEditing(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black hover:bg-gray-200 transition-colors">
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Habit Name</label>
                  <input 
                    type="text" 
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition-all font-medium text-black"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Category</label>
                  <div className="relative">
                    <select 
                      value={editCategoryId}
                      onChange={(e) => setEditCategoryId(e.target.value)}
                      className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition-all font-medium text-black appearance-none"
                    >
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
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition-all font-medium text-black"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center">
                    Cognitive Weight
                  </label>
                  <div className="flex space-x-3">
                    {[
                      { label: 'Light', value: 1, icon: Coffee },
                      { label: 'Moderate', value: 2, icon: Briefcase },
                      { label: 'Deep', value: 3, icon: BrainCircuit }
                    ].map(w => {
                      const isSelected = editWeight === w.value;
                      const Icon = w.icon;
                      return (
                        <button
                          key={w.value}
                          onClick={() => setEditWeight(w.value)}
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
                    onClick={handleSaveEdit}
                    disabled={!editTitle.trim() || !editCategoryId}
                    className="w-full py-4 bg-black text-white font-bold rounded-2xl shadow-lg"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-6"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[32px] p-6 shadow-2xl w-full max-w-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 size={24} strokeWidth={2.5} />
              </div>
              <h3 className="text-xl font-bold text-black text-center mb-2">Delete Habit?</h3>
              <p className="text-sm text-gray-500 text-center mb-8">
                This will permanently delete '{habit.title}' and all its completion history. This action cannot be undone.
              </p>
              
              <div className="flex space-x-3">
                <button 
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-3 bg-gray-100 text-black font-bold rounded-2xl hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDelete}
                  className="flex-1 py-3 bg-red-500 text-white font-bold rounded-2xl hover:bg-red-600 shadow-md shadow-red-500/20 transition-colors"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
