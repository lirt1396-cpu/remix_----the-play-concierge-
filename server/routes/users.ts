import { Router, Request, Response } from 'express';
import { supabase, CURRENT_USER_ID } from '../supabase.js';

const router = Router();

// GET /api/users/profile — get current user's profile
router.get('/profile', async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', CURRENT_USER_ID)
      .single();

    if (error) throw error;
    if (!data) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      id: data.id,
      nickname: data.nickname,
      bio: data.bio,
      avatar: data.avatar_url,
      email: data.email,
    });
  } catch (err: any) {
    console.error('GET /api/users/profile error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/users/profile — update current user's profile
router.put('/profile', async (req: Request, res: Response) => {
  try {
    const { nickname, bio, avatar } = req.body;

    const updateData: Record<string, any> = {};
    if (nickname !== undefined) updateData.nickname = nickname;
    if (bio !== undefined) updateData.bio = bio;
    if (avatar !== undefined) updateData.avatar_url = avatar;

    const { data, error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', CURRENT_USER_ID)
      .select()
      .single();

    if (error) throw error;

    res.json({
      id: data.id,
      nickname: data.nickname,
      bio: data.bio,
      avatar: data.avatar_url,
      email: data.email,
    });
  } catch (err: any) {
    console.error('PUT /api/users/profile error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/users/avatar — update avatar specifically
router.put('/avatar', async (req: Request, res: Response) => {
  try {
    const { avatar } = req.body;

    const { data, error } = await supabase
      .from('users')
      .update({ avatar_url: avatar })
      .eq('id', CURRENT_USER_ID)
      .select()
      .single();

    if (error) throw error;

    res.json({
      id: data.id,
      nickname: data.nickname,
      bio: data.bio,
      avatar: data.avatar_url,
    });
  } catch (err: any) {
    console.error('PUT /api/users/avatar error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
