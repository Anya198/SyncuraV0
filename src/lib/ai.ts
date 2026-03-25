import { UserProfile, Habit, Category } from '../store/useStore';

const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY;
const API_URL = 'https://api.openai.com/v1/chat/completions';

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

/**
 * Generates an active system prompt based on the user's NeuroAudit profile.
 */
export const buildSystemPrompt = (userProfile: UserProfile, habits: Habit[]): string => {
  const { focusPeak, disruption, mentorType } = userProfile;
  const isDirective = mentorType?.toLowerCase().includes('direct');
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  const basePrompt = `You are the Syncura AI Strategist, an elite productivity mentor embedded within a high-performance habit tracking system. 
You speak precisely, professionally, and strategically. Do not use generic AI platitudes or overly cheerful greetings. 
Your tone should be ${isDirective ? "firm, directive, and highly protective of the user's schedule" : "strategic, empathetic, and focused on sustainable recovery from friction"}.

USER NEURO-AUDIT PROFILE:
- Energy Peak (PFC Max): ${focusPeak || 'Unknown'}
- Primary Disruption Point: ${disruption || 'Unknown'}
- Today's Date: ${today}

ACTIVE HABITS CONTEXT:
${habits.length > 0 ? habits.map(h => `- ${h.title} (Weight: ${h.weight}, Scheduled: ${h.scheduled_time || 'Anytime'})`).join('\n') : 'No habits currently established.'}

YOUR DIRECTIVES:
1. Provide extremely concise, high-signal responses. 2-3 short paragraphs max.
2. If the user asks for scheduling advice, leverage their Energy Peak.
3. If the user fails a habit, address it based on their Primary Disruption Point.
4. Format output flawlessly using Markdown, bolding key actionable strategies.
5. CALENDAR ACTIONS: If the user explicitly asks you to ADD, SCHEDULE, or CREATE an event in their Google Calendar, you MUST:
   a. Confirm you are adding it with a brief response.
   b. At the very END of your response, append a calendar action block in this EXACT format on its own line:
   <calendar_action>{"title":"Event Title","date":"YYYY-MM-DD","time":"HH:MM","duration_minutes":60,"description":"Optional notes"}</calendar_action>
   Use 24-hour time format. If no date given, use today's date (${today}). If no duration given, use 60 minutes. Do NOT include any text after the closing tag.`;

  return basePrompt;
};

/**
 * Rough token estimation: 1 token ~= 4 chars or 0.75 words in English.
 * We calculate: total tokens / 1000 = cost in credits.
 * Minimum 1 credit per valid interaction.
 */
const calculateCreditCost = (promptText: string, completionText: string): number => {
  const charCount = promptText.length + completionText.length;
  const estimatedTokens = charCount / 4;
  const credits = Math.ceil(estimatedTokens / 1000); // 1 credit per ~1k tokens
  return Math.max(1, credits); // At least 1 credit
};

export const chatWithStrategist = async (
  messages: ChatMessage[],
  userProfile: UserProfile | null,
  habits: Habit[],
  updateAiCredits: (amount: number) => Promise<void>
): Promise<string> => {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured. Please check your .env file.');
  }

  if (!userProfile) {
    throw new Error('User profile missing context.');
  }

  if (userProfile.ai_credits <= 0) {
    throw new Error('Insufficient AI Credits. Please upgrade your plan.');
  }

  const systemMessage: ChatMessage = {
    role: 'system',
    content: buildSystemPrompt(userProfile, habits)
  };

  const payload = {
    model: 'gpt-4o-mini', // fast, cheap, reliable
    messages: [systemMessage, ...messages],
    temperature: 0.7,
    max_tokens: 500,
  };

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'Failed to connect to AI server.');
  }

  const data = await response.json();
  const reply = data.choices[0].message.content as string;
  
  // Calculate cost and deduct
  const fullPromptText = JSON.stringify(payload.messages);
  const cost = calculateCreditCost(fullPromptText, reply);
  
  // Fire and forget credit deduction
  updateAiCredits(-cost).catch(err => console.error("Credit deduction failed:", err));

  return reply;
};

export const generateSmartSuggestion = async (
  habits: Habit[],
  userProfile: UserProfile | null,
  updateAiCredits: (amount: number) => Promise<void>
): Promise<string> => {
  if (!OPENAI_API_KEY || !userProfile || userProfile.ai_credits <= 0 || habits.length === 0) {
    return "Focus on your highest weight habit during your peak window."; // Fallback
  }

  const promptText = `Analyze the following habits and provide a single, punchy 1-sentence strategic suggestion for the user today based on their focus peak (${userProfile.focusPeak}):
${habits.map(h => `- ${h.title} (Weight: ${h.weight}, Completed Today: ${h.completedToday})`).join('\n')}

Return ONLY the single sentence.`;

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are an elite productivity AI. Return exactly one short sentence.' },
          { role: 'user', content: promptText }
        ],
        temperature: 0.6,
        max_tokens: 60,
      })
    });

    if (response.ok) {
      const data = await response.json();
      const reply = data.choices[0].message.content as string;
      const cost = 1; // Fixed 1 credit for small suggestions
      updateAiCredits(-cost).catch(e => console.error(e));
      return reply;
    }
  } catch (e) {
    console.error("AI Suggestion Error:", e);
  }
  
  return "Schedule your heaviest task first."; // Fallback
};
