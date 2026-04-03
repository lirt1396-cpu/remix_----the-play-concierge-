import { Router, Request, Response } from 'express';
import { supabase, CURRENT_USER_ID } from '../supabase.js';

const router = Router();

// GET /api/notifications — get current user's notifications
router.get('/', async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', CURRENT_USER_ID)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json(data || []);
  } catch (err: any) {
    console.error('GET /api/notifications error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/notifications/trips — get user's joined trips (for notifications page)
router.get('/trips', async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('activity_participants')
      .select(`
        joined_at,
        activities (
          id, title, location, image_url, date, time
        )
      `)
      .eq('user_id', CURRENT_USER_ID)
      .order('joined_at', { ascending: false });

    if (error) throw error;

    const trips = (data || []).map((d: any) => ({
      id: d.activities?.id,
      title: d.activities?.title,
      location: d.activities?.location,
      image: d.activities?.image_url,
      date: d.activities?.date,
      time: d.activities?.time,
    })).filter((t: any) => t.id);

    res.json(trips);
  } catch (err: any) {
    console.error('GET /api/notifications/trips error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
