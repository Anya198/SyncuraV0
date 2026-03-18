// supabase/functions/quick-complete/index.ts
// Called when a user taps "Mark Done" on a push notification.
// Inserts a habit_completion record for today without the user opening the app.
// Deploy with: supabase functions deploy quick-complete

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  let habitId: string;
  try {
    const body = await req.json();
    habitId = body.habitId;
    if (!habitId) throw new Error('Missing habitId');
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), { status: 400 });
  }

  // Extract user from JWT
  const authHeader = req.headers.get('Authorization') || '';
  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { 'apikey': serviceRoleKey, 'Authorization': authHeader }
  });
  const userData = await userRes.json();
  const userId = userData?.id;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const today = new Date().toISOString().split('T')[0];

  // Insert completion (ignore if already exists)
  const insertRes = await fetch(`${supabaseUrl}/rest/v1/habit_completions`, {
    method: 'POST',
    headers: {
      'apikey': serviceRoleKey,
      'Authorization': `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=ignore-duplicates',
    },
    body: JSON.stringify({
      habit_id: habitId,
      user_id: userId,
      completed_date: today,
      completed: true,
    })
  });

  if (!insertRes.ok && insertRes.status !== 409) {
    return new Response(JSON.stringify({ error: 'Failed to mark habit complete' }), { status: 500 });
  }

  return new Response(JSON.stringify({ success: true, date: today }), {
    headers: { 'Content-Type': 'application/json' }
  });
});
