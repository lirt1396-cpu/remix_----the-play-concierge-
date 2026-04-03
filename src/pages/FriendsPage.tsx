import Layout from '@/src/components/Layout';
import { UserPlus, Search } from 'lucide-react';
import { useState, useEffect } from 'react';

interface SuggestedFriend {
  id: string;
  name: string;
  avatar: string;
}

export default function FriendsPage() {
  const [friends, setFriends] = useState<SuggestedFriend[]>([]);

  useEffect(() => {
    fetch('/api/friends/suggestions')
      .then(r => r.json())
      .then(data => setFriends(data))
      .catch(err => console.error('Failed to fetch suggestions', err));
  }, []);

  const addFriend = async (id: string) => {
    try {
      const response = await fetch('/api/friends/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendId: id }),
      });
      if (response.ok) {
        alert('已添加好友！');
        setFriends(prev => prev.filter(f => f.id !== id));
      }
    } catch (error) {
      console.error('Failed to add friend', error);
    }
  };

  return (
    <Layout title="社交好友" showBack>
      <div className="px-6 py-8">
        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-outline" size={20} />
          <input 
            className="w-full bg-surface-container-low border-none rounded-xl py-4 pl-12 pr-4 text-on-surface placeholder:text-outline" 
            placeholder="搜索好友昵称或ID..." 
          />
        </div>

        <section>
          <h3 className="text-sm font-bold text-secondary uppercase tracking-wider mb-4">建议添加</h3>
          <div className="space-y-4">
            {friends.map(friend => (
              <div key={friend.id} className="flex items-center justify-between p-4 bg-surface-container-lowest rounded-xl">
                <div className="flex items-center gap-4">
                  <img src={friend.avatar} alt={friend.name} className="w-12 h-12 rounded-full object-cover" referrerPolicy="no-referrer" />
                  <span className="font-medium">{friend.name}</span>
                </div>
                <button 
                  onClick={() => addFriend(friend.id)}
                  className="p-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors"
                >
                  <UserPlus size={20} />
                </button>
              </div>
            ))}
            {friends.length === 0 && (
              <p className="text-center text-secondary text-sm py-6">没有更多推荐好友了</p>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
