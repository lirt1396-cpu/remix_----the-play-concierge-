import { Router, Request, Response } from 'express';
import { supabase, CURRENT_USER_ID } from '../supabase.js';

const router = Router();

// GET /api/friends — get current user's friend list
router.get('/', async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('friends')
      .select(`
        id,
        status,
        friend:users!friends_friend_id_fkey (
          id, nickname, bio, avatar_url
        )
      `)
      .eq('user_id', CURRENT_USER_ID)
      .eq('status', 'accepted');

    if (error) throw error;

    const friends = (data || []).map((f: any) => ({
      id: f.friend.id,
      name: f.friend.nickname,
      bio: f.friend.bio,
      avatar: f.friend.avatar_url,
    }));

    res.json(friends);
  } catch (err: any) {
    console.error('GET /api/friends error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/friends/suggestions — get suggested friends (users not yet friends)
router.get('/suggestions', async (_req: Request, res: Response) => {
  try {
    // Get current friend IDs
    const { data: friendData } = await supabase
      .from('friends')
      .select('friend_id')
      .eq('user_id', CURRENT_USER_ID);

    const friendIds = (friendData || []).map(f => f.friend_id);
    friendIds.push(CURRENT_USER_ID); // exclude self

    // Get users who are not friends
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .not('id', 'in', `(${friendIds.join(',')})`)
      .limit(10);

    if (error) throw error;

    const suggestions = (data || []).map(u => ({
      id: u.id,
      name: u.nickname,
      avatar: u.avatar_url,
    }));

    res.json(suggestions);
  } catch (err: any) {
    console.error('GET /api/friends/suggestions error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/friends/request — send a friend request
router.post('/request', async (req: Request, res: Response) => {
  try {
    const { friendId } = req.body;

    const { error } = await supabase
      .from('friends')
      .insert({
        user_id: CURRENT_USER_ID,
        friend_id: friendId,
        status: 'accepted', // Auto-accept for simplicity
      });

    if (error) throw error;

    // Also create the reverse relationship
    await supabase
      .from('friends')
      .insert({
        user_id: friendId,
        friend_id: CURRENT_USER_ID,
        status: 'accepted',
      });

    res.json({ success: true });
  } catch (err: any) {
    console.error('POST /api/friends/request error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/friends/:id/profile — get a friend's profile with their activities
router.get('/:id/profile', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Get user info
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (userError) throw userError;
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Get their activities
    const { data: activities, error: actError } = await supabase
      .from('activities')
      .select('*')
      .eq('host_id', id)
      .order('created_at', { ascending: false });

    if (actError) throw actError;

    const friendActivities = (activities || []).map(a => ({
      id: a.id,
      title: a.title,
      location: a.location,
      image: a.image_url,
      participants: `${a.current_participants}/${a.max_participants}`,
      date: a.date,
      time: a.time,
    }));

    res.json({
      id: user.id,
      name: user.nickname,
      bio: user.bio,
      avatar: user.avatar_url,
      activities: friendActivities,
    });
  } catch (err: any) {
    console.error('GET /api/friends/:id/profile error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
