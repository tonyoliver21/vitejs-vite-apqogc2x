import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://fhlgkciylpfxckhtfhll.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZobGdrY2l5bHBmeGNraHRmaGxsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIwMzg1NzcsImV4cCI6MjA4NzYxNDU3N30.NS8ZvJnN-8IfzEsfvvYDKzXzsfidBAW82--7LxFa9mE';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export async function loadState() {
  const { data, error } = await supabase
    .from('app_state')
    .select('data')
    .eq('id', 'main')
    .single();
  if (error || !data?.data || !data.data.people) return null;
  return data.data;
}

export async function saveState(state: any) {
  const { error } = await supabase
    .from('app_state')
    .upsert({
      id: 'main',
      data: state,
      updated_at: new Date().toISOString(),
    });
  if (error) console.error('Save failed:', error);
}

export function subscribeToChanges(onChange: (data: any) => void) {
  return supabase
    .channel('app_state_changes')
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'app_state' },
      (payload: any) => {
        if (payload.new?.data) onChange(payload.new.data);
      }
    )
    .subscribe();
}