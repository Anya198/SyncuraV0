// supabase/functions/send-reminders/index.ts
// This Supabase Edge Function is designed to be triggered on a cron schedule (every 5 minutes).
// It queries habits with a scheduled_time within the next 5 minutes, finds users who haven't
// completed them, then sends Web Push notifications with an AI-generated nudge.
// Deploy with: supabase functions deploy send-reminders

import webpush from 'npm:web-push@3.6.6';

Deno.serve(async () => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')!;
  const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')!;
  const openaiKey = Deno.env.get('OPENAI_API_KEY')!;

  webpush.setVapidDetails(
    'mailto:notifications@syncura.app',
    vapidPublicKey,
    vapidPrivateKey
  );

  const now = new Date();
  const plusFive = new Date(now.getTime() + 5 * 60 * 1000);
  const timeNow = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  const timePlusFive = `${plusFive.getHours().toString().padStart(2, '0')}:${plusFive.getMinutes().toString().padStart(2, '0')}`;
  const today = now.toISOString().split('T')[0];

  // Fetch habits scheduled in the next 5 minutes
  const habitsRes = await fetch(`${supabaseUrl}/rest/v1/habits?scheduled_time=gte.${timeNow}&scheduled_time=lte.${timePlusFive}&select=id,user_id,title`, {
    headers: { 'apikey': serviceRoleKey, 'Authorization': `Bearer ${serviceRoleKey}` }
  });
  const habits = await habitsRes.json();

  for (const habit of habits) {
    // Check if already completed today
    const compRes = await fetch(`${supabaseUrl}/rest/v1/habit_completions?habit_id=eq.${habit.id}&completed_date=eq.${today}`, {
      headers: { 'apikey': serviceRoleKey, 'Authorization': `Bearer ${serviceRoleKey}` }
    });
    const completions = await compRes.json();
    if (completions.length > 0) continue; // Already done

    // Get user's push subscription and mentor type
    const subRes = await fetch(`${supabaseUrl}/rest/v1/push_subscriptions?user_id=eq.${habit.user_id}&select=endpoint,p256dh,auth`, {
      headers: { 'apikey': serviceRoleKey, 'Authorization': `Bearer ${serviceRoleKey}` }
    });
    const subs = await subRes.json();
    if (!subs.length) continue;

    const profileRes = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${habit.user_id}&select=mentor_type,first_name`, {
      headers: { 'apikey': serviceRoleKey, 'Authorization': `Bearer ${serviceRoleKey}` }
    });
    const profiles = await profileRes.json();
    const profile = profiles[0] || {};

    // Generate AI nudge
    let nudge = `Time for your habit: ${habit.title}`;
    try {
      const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${openaiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: `You are a ${profile.mentor_type === 'Directive' ? 'direct and concise' : 'warm and encouraging'} habit coach. Write a single short push notification body (max 10 words) to remind the user to do their habit.` },
            { role: 'user', content: `Habit: "${habit.title}". User: ${profile.first_name}.` }
          ],
          max_tokens: 30,
        })
      });
      const aiData = await aiRes.json();
      nudge = aiData.choices?.[0]?.message?.content?.trim() || nudge;
    } catch (_) { /* Use default nudge */ }

    // Send push notification
    const sub = subs[0];
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({
          title: `⏰ Time for: ${habit.title}`,
          body: nudge,
          habitId: habit.id,
        })
      );
    } catch (err) {
      console.error(`Failed to send push for habit ${habit.id}:`, err);
    }
  }

  return new Response(JSON.stringify({ status: 'done', processed: habits.length }), {
    headers: { 'Content-Type': 'application/json' }
  });
});
