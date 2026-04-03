import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, ChevronRight } from 'lucide-react';
import Layout from '@/src/components/Layout';
import { cn } from '@/src/lib/utils';
import { useActivities } from '@/src/context/ActivityContext';
import { useUser } from '@/src/context/UserContext';

interface Trip {
  id: string;
  title: string;
  date?: string;
  location: string;
  image: string;
}

export default function NotificationsPage() {
  const [activeTab, setActiveTab] = useState<'joined' | 'initiated'>('joined');
  const { activities, joinedTrips, refreshJoinedTrips } = useActivities();
  const { profile } = useUser();

  useEffect(() => {
    refreshJoinedTrips();
  }, [refreshJoinedTrips]);

  // Filter activities initiated by the current user (use ID, not nickname, to avoid collisions)
  const initiatedActivities = activities.filter(a => a.host?.id === profile.id);

  return (
    <Layout title="消息与行程" showBack>
      <div className="px-6 py-4">
        {/* Tabs */}
        <div className="flex bg-surface-container-low p-1 rounded-xl mb-6">
          <button
            onClick={() => setActiveTab('joined')}
            className={cn(
              "flex-1 py-2 text-sm font-bold rounded-lg transition-all",
              activeTab === 'joined' ? "bg-surface-container-lowest text-on-surface shadow-sm" : "text-secondary hover:text-on-surface"
            )}
          >
            我参加的
          </button>
          <button
            onClick={() => setActiveTab('initiated')}
            className={cn(
              "flex-1 py-2 text-sm font-bold rounded-lg transition-all",
              activeTab === 'initiated' ? "bg-surface-container-lowest text-on-surface shadow-sm" : "text-secondary hover:text-on-surface"
            )}
          >
            我发起的
          </button>
        </div>

        {/* List */}
        <div className="space-y-4">
          {activeTab === 'joined' && joinedTrips.map((trip, i) => (
            <Link key={trip.id} to={`/activity/${trip.id}`} className="block">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex gap-4 p-4 bg-surface-container-low rounded-2xl group cursor-pointer hover:bg-surface-container-high transition-colors"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
                  <img
                    src={trip.image}
                    alt={trip.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex flex-col justify-center flex-grow">
                  <h4 className="font-bold text-on-surface text-sm mb-2 line-clamp-1">{trip.title}</h4>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-secondary">
                      <Calendar size={12} />
                      <span className="text-[10px] font-medium">{trip.date}</span>
                    </div>
                    <div className="flex items-center gap-2 text-secondary">
                      <MapPin size={12} />
                      <span className="text-[10px] font-medium">{trip.location}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center pr-2">
                  <ChevronRight size={16} className="text-outline" />
                </div>
              </motion.div>
            </Link>
          ))}

          {activeTab === 'joined' && joinedTrips.length === 0 && (
            <div className="text-center py-12 text-secondary text-sm">
              暂无参加的活动
            </div>
          )}

          {activeTab === 'initiated' && initiatedActivities.length === 0 && (
            <div className="text-center py-12 text-secondary text-sm">
              暂无发起的活动
            </div>
          )}

          {activeTab === 'initiated' && initiatedActivities.map((activity, i) => (
            <Link key={activity.id} to={`/activity/${activity.id}`} className="block">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex gap-4 p-4 bg-surface-container-low rounded-2xl group cursor-pointer hover:bg-surface-container-high transition-colors"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
                  <img
                    src={activity.image}
                    alt={activity.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex flex-col justify-center flex-grow">
                  <h4 className="font-bold text-on-surface text-sm mb-2 line-clamp-1">{activity.title}</h4>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-secondary">
                      <Calendar size={12} />
                      <span className="text-[10px] font-medium">{activity.date || '待定'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-secondary">
                      <MapPin size={12} />
                      <span className="text-[10px] font-medium">{activity.location}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center pr-2">
                  <ChevronRight size={16} className="text-outline" />
                </div>
              </motion.div>
            </Link>
          ))}
        </div>
      </div>
    </Layout>
  );
}
