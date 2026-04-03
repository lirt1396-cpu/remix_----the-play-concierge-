
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

(async () => {
    const { data, error } = await supabase
        .from('activity_participants')
        .select('*')
        .eq('user_id', '00000000-0000-0000-0000-000000000001');
    
    if (error) {
        console.error('Error fetching participants:', error);
    } else {
        console.log('Participants for CURRENT_USER_ID:', JSON.stringify(data, null, 2));
    }
})();
