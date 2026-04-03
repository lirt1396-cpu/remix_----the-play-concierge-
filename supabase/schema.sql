-- ============================================================
-- 活动管家 (The Activity Concierge) — Supabase Database Schema
-- ============================================================
-- Run this SQL in your Supabase SQL Editor to set up the database.

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. Users table
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE,
  nickname TEXT NOT NULL DEFAULT '',
  bio TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 2. Activities table
-- ============================================================
CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  image_url TEXT DEFAULT '',
  max_participants INT NOT NULL DEFAULT 10,
  current_participants INT NOT NULL DEFAULT 0,
  tag TEXT DEFAULT '',
  featured BOOLEAN DEFAULT FALSE,
  color TEXT DEFAULT '',
  description TEXT DEFAULT '',
  is_social BOOLEAN DEFAULT FALSE,
  price TEXT DEFAULT '',
  time TEXT DEFAULT '',
  date TEXT DEFAULT '',
  privacy TEXT DEFAULT 'public' CHECK (privacy IN ('public', 'private')),
  host_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 3. Activity participants (join records)
-- ============================================================
CREATE TABLE IF NOT EXISTS activity_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  activity_id UUID NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (activity_id, user_id)
);

-- ============================================================
-- 4. Friends relationship
-- ============================================================
CREATE TABLE IF NOT EXISTS friends (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, friend_id)
);

-- ============================================================
-- 5. Notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'info',
  title TEXT NOT NULL DEFAULT '',
  content TEXT DEFAULT '',
  related_activity_id UUID REFERENCES activities(id) ON DELETE SET NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Indexes for performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_activities_host ON activities(host_id);
CREATE INDEX IF NOT EXISTS idx_activities_created ON activities(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_participants_activity ON activity_participants(activity_id);
CREATE INDEX IF NOT EXISTS idx_participants_user ON activity_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_friends_user ON friends(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);

-- ============================================================
-- Row Level Security (RLS) — basic policies
-- ============================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Allow full access via service_role (server-side)
-- For the anon key, allow read on public data
CREATE POLICY "Allow public read on users" ON users FOR SELECT USING (true);
CREATE POLICY "Allow public insert on users" ON users FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on users" ON users FOR UPDATE USING (true);

CREATE POLICY "Allow public read on activities" ON activities FOR SELECT USING (true);
CREATE POLICY "Allow public insert on activities" ON activities FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on activities" ON activities FOR UPDATE USING (true);

CREATE POLICY "Allow public read on activity_participants" ON activity_participants FOR SELECT USING (true);
CREATE POLICY "Allow public insert on activity_participants" ON activity_participants FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read on friends" ON friends FOR SELECT USING (true);
CREATE POLICY "Allow public insert on friends" ON friends FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on friends" ON friends FOR UPDATE USING (true);

CREATE POLICY "Allow public read on notifications" ON notifications FOR SELECT USING (true);
CREATE POLICY "Allow public insert on notifications" ON notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on notifications" ON notifications FOR UPDATE USING (true);

-- ============================================================
-- Seed data: default user & sample activities
-- ============================================================

-- Default user (the "current" user in the app)
INSERT INTO users (id, email, nickname, bio, avatar_url) VALUES
  ('00000000-0000-0000-0000-000000000001', 'jingyi@example.com', '林静怡', '探索世界的每一个角落 🌍', 'https://lh3.googleusercontent.com/aida-public/AB6AXuAtj3K5fSgCoi4834uvUFGiw5BDatn4G7tTd0PjBh6_FPY4IkDEtv8fy4hQ408iYzTr1ulaAYSKtBMHCS0_VTWMq0wXu2L2PezJVfZrStlLeEkHccDMqo1tNo9Q6MFuYEwTzo0ZdFooJntIZvLa5SNgnASkOMpVvI2rDkFTLa7rkj5IM8h9lSx4k0OLt4X2Wgk4vSnPE0PVXmhC6b47ffjeZfBfN8_KJfZkIvUFQC3KxupDAkROe8HmI1v7iqNFlzuuluf8JodpEgRL')
ON CONFLICT (id) DO NOTHING;

-- Friend users
INSERT INTO users (id, email, nickname, bio, avatar_url) VALUES
  ('00000000-0000-0000-0000-000000000002', 'sarah@example.com', 'Sarah Chen', '瑜伽教练 | 正念生活倡导者', 'https://lh3.googleusercontent.com/aida-public/AB6AXuAtj3K5fSgCoi4834uvUFGiw5BDatn4G7tTd0PjBh6_FPY4IkDEtv8fy4hQ408iYzTr1ulaAYSKtBMHCS0_VTWMq0wXu2L2PezJVfZrStlLeEkHccDMqo1tNo9Q6MFuYEwTzo0ZdFooJntIZvLa5SNgnASkOMpVvI2rDkFTLa7rkj5IM8h9lSx4k0OLt4X2Wgk4vSnPE0PVXmhC6b47ffjeZfBfN8_KJfZkIvUFQC3KxupDAkROe8HmI1v7iqNFlzuuluf8JodpEgRL'),
  ('00000000-0000-0000-0000-000000000003', 'aqiang@example.com', '阿强', '徒步爱好者 | 自然摄影师', 'https://picsum.photos/seed/hiker/100/100'),
  ('00000000-0000-0000-0000-000000000004', 'xiaoya@example.com', '小雅', '文学研究者 | 独立书店主理人', 'https://picsum.photos/seed/reader/100/100'),
  ('00000000-0000-0000-0000-000000000005', 'laozhang@example.com', '老张', '陶艺师 | 手工艺术家', 'https://picsum.photos/seed/potter/100/100')
ON CONFLICT (id) DO NOTHING;

-- Sample activities
INSERT INTO activities (id, title, location, image_url, max_participants, current_participants, tag, featured, description, price, time, date, host_id) VALUES
  ('10000000-0000-0000-0000-000000000001', '"温室"晨间流瑜伽', '市中心艺术区',
   'https://lh3.googleusercontent.com/aida-public/AB6AXuBC1Ht--qMT6ANEqe9L1qcI_GQG2H7rT_T0DD29CPslz1FYwLEXq1DTgMM_3tZLNPPX9OBB9xpRR6E9oBv7eHDfbaiDMXvVcvHvRfiL6TASYAJkeZBmHwoI_-UXI9kBaVIpHtmlGzUypNhGdx3QlvfCkPQPqUWjVlLnWK8WiiYWIz_09bwhMsthH5ljjCToKZ9-FOUZ_jn4tUkZigNviSRVh3LnEUrrCJ_ctwEPXchaWbrOt5Epu9QwGxkHtI8WxDCwRISIrWrDdRyl',
   10, 5, '余位不多', TRUE,
   '在被绿植环绕的透明温室中，开启一场与身心的深度对话。清晨的阳光透过玻璃洒在瑜伽垫上，伴随着轻柔的自然音效，我们将进行60分钟的流瑜伽练习，旨在唤醒身体能量，提升专注力。',
   '¥128', '07:30 - 08:30', '2024年4月15日',
   '00000000-0000-0000-0000-000000000002'),

  ('10000000-0000-0000-0000-000000000002', '迷雾之巅徒步', '银溪公园',
   'https://lh3.googleusercontent.com/aida-public/AB6AXuBi5OVF0ScI3GdPlWCNIfQGiUYX1StbfplPa8FzoSH4r-Pl5uWcl6vT8NAlbhoJB-TSgyukj6-u1Ebz742Zxx1OvaUcPtM-t2tJf73folVA4sSWe6HZniNI1akSSSaL-1B949qHXUG4Gjmvy48U6lrTCL3tYX8Z3VrUay-PxxrcbSlNWmJZjNNvMiVKncQa0_ExfR2gd7eIlZjEnRb7nrRcP_SlYDmJs2Fp39Yz1sneND3O3X5d-h9Hu5e8rgML3Uz6HCGZGQQeEPQ0',
   12, 8, '', FALSE,
   '这是一场挑战与美景并存的徒步之旅。我们将攀登银溪公园的最高峰，在云雾缭绕中俯瞰整座城市的苏醒。全程约8公里，适合有一定户外经验的爱好者。',
   '免费', '06:00 - 11:00', '2024年4月20日',
   '00000000-0000-0000-0000-000000000003'),

  ('10000000-0000-0000-0000-000000000003', '手工陶艺拉坯工坊', '泥与火工作室',
   'https://lh3.googleusercontent.com/aida-public/AB6AXuCYY8ujp5F2VFQSZxoMZSTYMqTPS0kWdZCWFGPIVgZqjrbjs76pYmInN7cwNHtmXg9005MBOmHZYj-WGkr51loMDN8_2pHKYrkgOMR4HfIx_1JfPV2PXwkqwwzXNyP8gNIlvsZs8-jwN84X-H6VFTjVkyBpkNEH9M_SXsYARyDNsOa0kbeHAmorSOaDtCsIHaYCrmbNvm3es4cP4M5uvI0SIIpRonEyW50aEakIcnDLI6a2NqLm3Wk7N5f_xka3Ou4fnMq1JDUa7BXH',
   4, 2, '', FALSE,
   '感受泥土在指尖流动的温度。在资深陶艺师的指导下，学习拉坯基础技巧，亲手制作一件属于自己的器物。包含一次烧制费用。',
   '¥260', '14:00 - 16:30', '2024年4月18日',
   '00000000-0000-0000-0000-000000000005'),

  ('10000000-0000-0000-0000-000000000004', '深夜读书会', '丝绒角书屋',
   'https://lh3.googleusercontent.com/aida-public/AB6AXuDjvvhetSuEwOyNRQu8FP0xVL90KvkG70STFg7PfyVKDXE45pXcw2T8w4p-5uSgdvCTIfHU1TbZapWWU7FgFk8dN-E6LL1omucqyik8bwpMdJnHEuzUbNnGQWMPLNAYPK2CXJd-__3xzYzFDicLdO6kZnsjdhsP8fE9-2wF6IFQ7CUw2f9P0UXB6HmIoVrduSQO5PLKrBRqG5iFwVFshfN9JLQfN1JvNXHDXV8lSVFMs_ugVurcrmG3sJJUJoKRi0MbCNIbRMZSBeF5',
   15, 12, '', FALSE,
   '在舒缓的爵士乐与手工茶饮中，为爱书之人提供一处安静阅读与交流的港湾。本期主题：存在主义文学。',
   '¥45', '21:00 - 23:00', '2024年4月22日',
   '00000000-0000-0000-0000-000000000004')
ON CONFLICT (id) DO NOTHING;

-- Update color and is_social for specific activities
UPDATE activities SET color = 'tertiary' WHERE id = '10000000-0000-0000-0000-000000000003';
UPDATE activities SET is_social = TRUE WHERE id = '10000000-0000-0000-0000-000000000004';

-- Seed friend relationships (accepted)
INSERT INTO friends (user_id, friend_id, status) VALUES
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'accepted'),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003', 'accepted'),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000004', 'accepted')
ON CONFLICT (user_id, friend_id) DO NOTHING;

-- Seed the current user joined some activities
INSERT INTO activity_participants (activity_id, user_id) VALUES
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001')
ON CONFLICT (activity_id, user_id) DO NOTHING;
