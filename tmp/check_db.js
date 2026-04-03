import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

(async () => {
    const { data, error } = await supabase.from('activities').select('id, title, host_id');
    if (error) console.error(error);
    else console.log(JSON.stringify(data, null, 2));
})();
