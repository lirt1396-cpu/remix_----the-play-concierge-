import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error(
    '❌ Missing SUPABASE_URL or SUPABASE_ANON_KEY in .env.local\n' +
    'Please create a .env.local file with your Supabase credentials.\n' +
    'See .env.example for the template.'
  );
  process.exit(1);
}

export const supabase = createClient(supabaseUrl, supabaseKey);

// Test database connection on start
(async () => {
  try {
    const { data, error } = await supabase.from('activities').select('id', { count: 'exact', head: true });
    if (error) {
      console.error('❌ Supabase Connection Error:', error.message);
    } else {
      console.log('✅ Supabase Connection: Successfully connected to database.');
    }
  } catch (err) {
    console.error('❌ Supabase Connection test crashed:', err);
  }
})();

// Helper for potentially transient database errors or free-tier sleep timeouts
export async function withRetry<T>(
  fn: () => Promise<{ data: T | null; error: any }>, 
  retries = 3, 
  delay = 1000
): Promise<{ data: T | null; error: any }> {
  let lastError: any;
  for (let i = 0; i < retries; i++) {
    const result = await fn();
    if (!result.error) return result;
    lastError = result.error;
    console.warn(`Database query failed (attempt ${i + 1}/${retries}):`, lastError.message);
    if (i < retries - 1) {
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i))); // Exponential backoff
    }
  }
  return { data: null, error: lastError };
}

// The mock "current user" ID used throughout the app
// In a real app this would come from Supabase Auth session
export const CURRENT_USER_ID = '00000000-0000-0000-0000-000000000001';
