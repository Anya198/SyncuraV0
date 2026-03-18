import { supabase } from './supabase';

export type CalendarEvent = {
  id: string;
  summary: string;
  start: string;   // ISO datetime string
  end: string;     // ISO datetime string
  description?: string;
};

export type ConflictResult = {
  event: CalendarEvent;
  habit: { id: string; title: string; scheduled_time: string };
};

/**
 * Get the Google OAuth access token from the current Supabase session.
 * Supabase stores it in the session's provider_token field when using Google OAuth.
 */
export async function getGoogleAccessToken(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.provider_token ?? null;
}

/**
 * Fetch events from Google Calendar for the next 7 days.
 */
export async function fetchCalendarEvents(): Promise<CalendarEvent[]> {
  const token = await getGoogleAccessToken();
  if (!token) return [];

  const now = new Date();
  const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const params = new URLSearchParams({
    timeMin: now.toISOString(),
    timeMax: weekFromNow.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '50',
  });

  try {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    if (!res.ok) {
      console.error('Google Calendar API error:', res.status, await res.text());
      return [];
    }

    const data = await res.json();
    const items: any[] = data.items || [];

    return items
      .filter((e: any) => e.start?.dateTime) // only timed events, not all-day
      .map((e: any) => ({
        id: e.id,
        summary: e.summary || 'Untitled Event',
        start: e.start.dateTime,
        end: e.end.dateTime,
        description: e.description,
      }));
  } catch (err) {
    console.error('Failed to fetch calendar events:', err);
    return [];
  }
}

/**
 * Detect conflicts: Calendar events that overlap with scheduled habits.
 */
export function detectConflicts(
  events: CalendarEvent[],
  habits: { id: string; title: string; scheduled_time: string | null }[]
): ConflictResult[] {
  const conflicts: ConflictResult[] = [];

  for (const event of events) {
    const eventStart = new Date(event.start);
    const eventEnd = new Date(event.end);

    for (const habit of habits) {
      if (!habit.scheduled_time) continue;

      // Parse habit scheduled_time (e.g. "07:00" or "Early Bird (05:00 - 09:00)")
      const timeMatch = habit.scheduled_time.match(/(\d{1,2}):(\d{2})/);
      if (!timeMatch) continue;

      const habitHour = parseInt(timeMatch[1]);
      const habitMinute = parseInt(timeMatch[2]);

      // Compare against the event's date
      const habitDateTime = new Date(eventStart);
      habitDateTime.setHours(habitHour, habitMinute, 0, 0);

      // Conflict: habit time falls within the event window
      if (habitDateTime >= eventStart && habitDateTime < eventEnd) {
        conflicts.push({ event, habit: { ...habit, scheduled_time: habit.scheduled_time } });
      }
    }
  }

  return conflicts;
}

/**
 * Format a datetime string to a human readable time like "9:30 AM"
 */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Format a date like "Mon, Mar 18"
 */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
