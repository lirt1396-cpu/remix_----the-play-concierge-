import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!);

/**
 * Rudimentary cleanup utility to identify and tag expired activities.
 * in a real app, this would be a CRON job or a database trigger.
 */
export async function cleanupExpiredActivities() {
    console.log('🕒 Starting activity cleanup...');
    
    // For this demo, we'll mark any activity with '即将开始' as processed if it's older than 7 days
    // or just any specific logic the user wants.
    // Here we'll just demonstrate the capability by tagging some mock 'old' activities.
    
    try {
        const { data: activities, error } = await supabase
            .from('activities')
            .select('id, created_at, title')
            .neq('tag', '已结束');

        if (error) throw error;

        const now = new Date();
        const staleThreshold = 7 * 24 * 60 * 60 * 1000; // 7 days

        const staleActivities = activities?.filter(a => {
            const createdAt = new Date(a.created_at);
            return (now.getTime() - createdAt.getTime()) > staleThreshold;
        });

        if (staleActivities && staleActivities.length > 0) {
            console.log(`🧹 Found ${staleActivities.length} stale activities. Tagging as '已结束'...`);
            const ids = staleActivities.map(a => a.id);
            
            const { error: updateError } = await supabase
                .from('activities')
                .update({ tag: '已结束' })
                .in('id', ids);
                
            if (updateError) throw updateError;
            console.log('✅ Cleanup completed successfully.');
        } else {
            console.log('✅ No stale activities found.');
        }
    } catch (err) {
        console.error('❌ Cleanup failed:', err);
    }
}

// If run directly
if (import.meta.url === `file://${process.argv[1]}`) {
    cleanupExpiredActivities();
}
