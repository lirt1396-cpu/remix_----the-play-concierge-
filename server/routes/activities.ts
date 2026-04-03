import { Router, Request, Response } from 'express';
import { supabase, CURRENT_USER_ID, withRetry } from '../supabase.js';

const router = Router();

// GET /api/activities — list all public activities with host info
router.get('/', async (_req: Request, res: Response) => {
  try {
    const { hideExpired } = _req.query;
    let query = supabase
      .from('activities')
      .select(`
        *,
        host:users!activities_host_id_fkey (
          id, nickname, avatar_url
        )
      `);

    // Basic filtering logic — in a real app, this would use proper PG date comparison
    // Here we'll just filter out those explicitly tagged as 'expired' for now
    if (hideExpired === 'true') {
      query = query.neq('tag', '已结束');
    }

    const { data, error } = await withRetry<any[]>(() => 
      query.order('created_at', { ascending: false }) as any
    );

    if (error) throw error;

    // Transform to match frontend Activity interface
    const activities = (data || []).map(a => ({
      id: a.id,
      title: a.title,
      location: a.location,
      image: a.image_url,
      participants: `${a.current_participants}/${a.max_participants}`,
      tag: a.tag || undefined,
      featured: a.featured,
      color: a.color || undefined,
      description: a.description || undefined,
      isSocial: a.is_social,
      price: a.price || undefined,
      time: a.time || undefined,
      date: a.date || undefined,
      host: a.host ? {
        id: a.host.id,
        name: a.host.nickname,
        avatar: a.host.avatar_url,
      } : undefined,
    }));

    res.json(activities);
  } catch (err: any) {
    console.error('GET /api/activities error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/activities/history/:type — user's activity history
// IMPORTANT: This must be registered BEFORE /:id to avoid being caught by the dynamic route
router.get('/history/:type', async (req: Request, res: Response) => {
  try {
    const { type } = req.params;
    let activities: any[] = [];

    if (type === 'joined') {
      // Activities the user has joined
      const { data, error } = await supabase
        .from('activity_participants')
        .select(`
          activity:activities (
            *,
            host:users!activities_host_id_fkey (id, nickname, avatar_url)
          )
        `)
        .eq('user_id', CURRENT_USER_ID);

      if (error) throw error;
      activities = (data || []).map((d: any) => d.activity).filter(Boolean);
    } else if (type === 'hosted') {
      // Activities the user hosted
      const { data, error } = await supabase
        .from('activities')
        .select(`
          *,
          host:users!activities_host_id_fkey (id, nickname, avatar_url)
        `)
        .eq('host_id', CURRENT_USER_ID)
        .order('created_at', { ascending: false });

      if (error) throw error;
      activities = data || [];
    } else {
      // 'saved' — for now return some activities as mock
      const { data, error } = await supabase
        .from('activities')
        .select(`
          *,
          host:users!activities_host_id_fkey (id, nickname, avatar_url)
        `)
        .limit(5);

      if (error) throw error;
      activities = data || [];
    }

    const result = activities.map((a: any) => ({
      id: a.id,
      title: a.title,
      location: a.location,
      image: a.image_url,
      participants: `${a.current_participants}/${a.max_participants}`,
      tag: a.tag || undefined,
      featured: a.featured,
      description: a.description || undefined,
      date: a.date || undefined,
      time: a.time || undefined,
      host: a.host ? { id: a.host.id, name: a.host.nickname, avatar: a.host.avatar_url } : undefined,
    }));

    res.json(result);
  } catch (err: any) {
    console.error('GET /api/activities/history/:type error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/activities/:id — single activity detail
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { data, error } = await withRetry<any>(() => supabase
      .from('activities')
      .select(`
        *,
        host:users!activities_host_id_fkey (
          id, nickname, avatar_url
        )
      `)
      .eq('id', id)
      .single() as any);

    if (error) throw error;
    if (!data) {
      res.status(404).json({ error: 'Activity not found' });
      return;
    }

    // Check if current user has joined
    const { data: participant } = await supabase
      .from('activity_participants')
      .select('id')
      .eq('activity_id', id)
      .eq('user_id', CURRENT_USER_ID)
      .maybeSingle();

    const activity = {
      id: data.id,
      title: data.title,
      location: data.location,
      image: data.image_url,
      participants: `${data.current_participants}/${data.max_participants}`,
      tag: data.tag || undefined,
      featured: data.featured,
      color: data.color || undefined,
      description: data.description || undefined,
      isSocial: data.is_social,
      price: data.price || undefined,
      time: data.time || undefined,
      date: data.date || undefined,
      host: data.host ? {
        id: data.host.id,
        name: data.host.nickname,
        avatar: data.host.avatar_url,
      } : undefined,
      hasJoined: !!participant,
    };

    res.json(activity);
  } catch (err: any) {
    console.error('GET /api/activities/:id error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/activities — create a new activity
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      title, location, image, maxParticipants, time, privacy, description
    } = req.body;

    const { data, error } = await supabase
      .from('activities')
      .insert({
        title,
        location,
        image_url: image || 'https://lh3.googleusercontent.com/aida-public/AB6AXuCOdWTqInKFvDmeFLvCa4UQe_0VbZ6S34L-5Efs3I_CPbBkmYUzj5QYp60trsBMS8JBt7C5qtHGeKwThZdpg6ULs9lfPHLU-seNXZAOXQS4x5hnYOl3UGTZJYlxzY1t2_i8bR1Pdb0911Kb98Lt-LeW8PlCCfTga90URyZZXbrxKM17VQa1q6Cpbwl1Akd1VpWSYW-Rx4N9MteglaxGJr6w_Yy1uYDpAZ-i1CC74ykd3KSdfo_bD3gQvjUGBsx2SgL8MSGa9LSvSjFL',
        max_participants: maxParticipants || 10,
        current_participants: 1,
        tag: '新发布',
        is_social: true,
        description: description || '这是您新创建的活动。',
        date: '即将开始',
        time: time || '',
        privacy: privacy || 'public',
        host_id: CURRENT_USER_ID,
      })
      .select(`
        *,
        host:users!activities_host_id_fkey (
          id, nickname, avatar_url
        )
      `)
      .single();

    if (error) throw error;

    const activity = {
      id: data.id,
      title: data.title,
      location: data.location,
      image: data.image_url,
      participants: `${data.current_participants}/${data.max_participants}`,
      tag: data.tag || undefined,
      featured: data.featured,
      color: data.color || undefined,
      description: data.description || undefined,
      isSocial: data.is_social,
      price: data.price || undefined,
      time: data.time || undefined,
      date: data.date || undefined,
      host: data.host ? {
        id: data.host.id,
        name: data.host.nickname,
        avatar: data.host.avatar_url,
      } : undefined,
    };

    res.status(201).json(activity);
  } catch (err: any) {
    console.error('POST /api/activities error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/activities/:id — update activity details
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, location, image, time, date, description, maxParticipants, privacy } = req.body;

    const updateData: Record<string, any> = {};
    if (title !== undefined) updateData.title = title;
    if (location !== undefined) updateData.location = location;
    if (image !== undefined) updateData.image_url = image;
    if (time !== undefined) updateData.time = time;
    if (date !== undefined) updateData.date = date;
    if (description !== undefined) updateData.description = description;
    if (maxParticipants !== undefined) updateData.max_participants = maxParticipants;
    if (privacy !== undefined) updateData.privacy = privacy;

    const { data, error } = await supabase
      .from('activities')
      .update(updateData)
      .eq('id', id)
      .eq('host_id', CURRENT_USER_ID)
      .select(`
        *,
        host:users!activities_host_id_fkey (
          id, nickname, avatar_url
        )
      `)
      .single();

    if (error) throw error;
    
    if (!data) {
      res.status(403).json({ error: 'Not authorized or activity not found' });
      return;
    }

    const activity = {
      id: data.id,
      title: data.title,
      location: data.location,
      image: data.image_url,
      participants: `${data.current_participants}/${data.max_participants}`,
      tag: data.tag || undefined,
      featured: data.featured,
      color: data.color || undefined,
      description: data.description || undefined,
      isSocial: data.is_social,
      price: data.price || undefined,
      time: data.time || undefined,
      date: data.date || undefined,
      host: data.host ? {
        id: data.host.id,
        name: data.host.nickname,
        avatar: data.host.avatar_url,
      } : undefined,
    };

    res.json(activity);
  } catch (err: any) {
    console.error('PUT /api/activities/:id error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/activities/all — delete all hosted activities for current user
router.delete('/all', async (_req: Request, res: Response) => {
  try {
    const { error } = await supabase
      .from('activities')
      .delete()
      .eq('host_id', CURRENT_USER_ID);

    if (error) throw error;
    res.json({ success: true, message: 'All your activities have been deleted.' });
  } catch (err: any) {
    console.error('DELETE /api/activities/all error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/activities/batch-delete — delete multiple activities by ID
router.post('/batch-delete', async (req: Request, res: Response) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids)) {
      res.status(400).json({ error: 'IDs must be an array' });
      return;
    }

    const { error } = await supabase
      .from('activities')
      .delete()
      .in('id', ids)
      .eq('host_id', CURRENT_USER_ID);

    if (error) throw error;
    res.json({ success: true, deletedCount: ids.length });
  } catch (err: any) {
    console.error('POST /api/activities/batch-delete error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/activities/:id — delete activity
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Because of ON DELETE CASCADE, we only need to delete the activity itself
    const { error } = await supabase
      .from('activities')
      .delete()
      .eq('id', id)
      .eq('host_id', CURRENT_USER_ID);

    if (error) throw error;
    res.json({ success: true });
  } catch (err: any) {
    console.error('DELETE /api/activities/:id error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/activities/:id/join — join an activity
router.post('/:id/join', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Check if already joined
    const { data: existing } = await supabase
      .from('activity_participants')
      .select('id')
      .eq('activity_id', id)
      .eq('user_id', CURRENT_USER_ID)
      .maybeSingle();

    if (existing) {
      res.status(400).json({ error: '您已经报名了此活动' });
      return;
    }

    // Insert participant record
    const { error: joinError } = await supabase
      .from('activity_participants')
      .insert({ activity_id: id, user_id: CURRENT_USER_ID });

    if (joinError) throw joinError;

    // Increment current_participants
    const { data: activity } = await supabase
      .from('activities')
      .select('current_participants')
      .eq('id', id)
      .single();

    if (activity) {
      await supabase
        .from('activities')
        .update({ current_participants: activity.current_participants + 1 })
        .eq('id', id);
    }

    res.json({ success: true });
  } catch (err: any) {
    console.error('POST /api/activities/:id/join error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/activities/:id/join — leave an activity
router.delete('/:id/join', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Check if joined
    const { data: existing } = await supabase
      .from('activity_participants')
      .select('id')
      .eq('activity_id', id)
      .eq('user_id', CURRENT_USER_ID)
      .maybeSingle();

    if (!existing) {
      res.status(400).json({ error: '您尚未报名此活动' });
      return;
    }

    // Delete participant record
    const { error: leaveError } = await supabase
      .from('activity_participants')
      .delete()
      .eq('activity_id', id)
      .eq('user_id', CURRENT_USER_ID);

    if (leaveError) throw leaveError;

    // Decrement current_participants
    const { data: activity } = await supabase
      .from('activities')
      .select('current_participants')
      .eq('id', id)
      .single();

    if (activity && activity.current_participants > 0) {
      await supabase
        .from('activities')
        .update({ current_participants: activity.current_participants - 1 })
        .eq('id', id);
    }

    res.json({ success: true });
  } catch (err: any) {
    console.error('DELETE /api/activities/:id/join error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
