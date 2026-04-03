import React, { createContext, useState, useContext, useEffect, useCallback, ReactNode } from 'react';

export interface Activity {
  id: string;
  title: string;
  location: string;
  image: string;
  participants: string;
  tag?: string;
  featured?: boolean;
  color?: string;
  description?: string;
  isSocial?: boolean;
  price?: string;
  time?: string;
  date?: string;
  host?: {
    id: string;
    name: string;
    avatar: string;
  };
  hasJoined?: boolean;
}

interface ActivityContextType {
  activities: Activity[];
  addActivity: (activity: Omit<Activity, 'id'> & { maxParticipants?: number; privacy?: string }) => Promise<void>;
  updateActivity: (id: string, updates: Partial<Activity> & { maxParticipants?: number; privacy?: string }) => Promise<void>;
  deleteActivity: (id: string) => Promise<boolean>;
  joinActivity: (id: string) => Promise<boolean>;
  leaveActivity: (id: string) => Promise<boolean>;
  loading: boolean;
  refreshActivities: () => Promise<void>;
  joinedTrips: any[];
  refreshJoinedTrips: () => Promise<void>;
  error: string | null;
  deleteAllActivities: () => Promise<boolean>;
  batchDeleteActivities: (ids: string[]) => Promise<boolean>;
}

const ActivityContext = createContext<ActivityContextType | undefined>(undefined);

export function ActivityProvider({ children }: { children: ReactNode }) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [joinedTrips, setJoinedTrips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActivities = useCallback(async () => {
    try {
      setError(null);
      const response = await fetch('/api/activities', { cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        setActivities(data);
      } else {
        setError('加载主活动列表失败，服务器可能处于休眠状态');
      }
    } catch (err) {
      console.error('Failed to fetch activities', err);
      setError('网络连接异常');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchJoinedTrips = useCallback(async () => {
    try {
      const response = await fetch('/api/notifications/trips', { cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        setJoinedTrips(data);
      } else {
        // If it's a 500 error, we might log it but not fail the whole app.
      }
    } catch (err) {
      console.error('Failed to fetch trips', err);
    }
  }, []);

  useEffect(() => {
    fetchActivities();
    fetchJoinedTrips();
  }, []);

  const addActivity = async (activity: Omit<Activity, 'id'> & { maxParticipants?: number; privacy?: string }) => {
    try {
      const response = await fetch('/api/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activity),
      });
      if (response.ok) {
        const newActivity = await response.json();
        setActivities(prev => [newActivity, ...prev]);
      }
    } catch (error) {
      console.error('Failed to create activity', error);
    }
  };

  const updateActivity = async (id: string, updates: Partial<Activity> & { maxParticipants?: number; privacy?: string }) => {
    try {
      const response = await fetch(`/api/activities/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (response.ok) {
        const updatedActivity = await response.json();
        setActivities(prev => prev.map(a => a.id === id ? updatedActivity : a));
      }
    } catch (error) {
      console.error('Failed to update activity', error);
    }
  };

  const deleteActivity = async (id: string) => {
    try {
      const response = await fetch(`/api/activities/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setActivities(prev => prev.filter(a => a.id !== id));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to delete activity', error);
      return false;
    }
  };

  const joinActivity = async (id: string) => {
    // Optimistic Update
    const activityToJoin = activities.find(a => a.id === id);
    const originalTrips = [...joinedTrips];
    const originalActivities = [...activities];

    if (activityToJoin) {
      // Add to trips
      setJoinedTrips(prev => [{
        id: activityToJoin.id,
        title: activityToJoin.title,
        location: activityToJoin.location,
        image: activityToJoin.image,
        date: activityToJoin.date,
        time: activityToJoin.time
      }, ...prev]);

      // Increment participant count in activities list
      setActivities(prev => prev.map(a => {
        if (a.id === id) {
          const parts = a.participants.split('/');
          const current = parseInt(parts[0]) + 1;
          return { ...a, participants: `${current}/${parts[1]}`, hasJoined: true };
        }
        return a;
      }));
    }

    try {
      const response = await fetch(`/api/activities/${id}/join`, { method: 'POST' });
      if (response.ok) {
        // Confirm with a fresh fetch if needed, but the optimistic state is already good
        return true;
      } else {
        // Revert
        setJoinedTrips(originalTrips);
        setActivities(originalActivities);
        return false;
      }
    } catch (error) {
      console.error('Failed to join activity', error);
      setJoinedTrips(originalTrips);
      setActivities(originalActivities);
      return false;
    }
  };

  const leaveActivity = async (id: string) => {
    // Optimistic Update
    const originalTrips = [...joinedTrips];
    const originalActivities = [...activities];

    setJoinedTrips(prev => prev.filter(t => t.id !== id));
    setActivities(prev => prev.map(a => {
      if (a.id === id) {
        const parts = a.participants.split('/');
        const current = Math.max(0, parseInt(parts[0]) - 1);
        return { ...a, participants: `${current}/${parts[1]}`, hasJoined: false };
      }
      return a;
    }));

    try {
      const response = await fetch(`/api/activities/${id}/join`, {
        method: 'DELETE',
      });
      if (response.ok) {
        return true;
      } else {
        // Revert
        setJoinedTrips(originalTrips);
        setActivities(originalActivities);
        return false;
      }
    } catch (error) {
      console.error('Failed to leave activity', error);
      setJoinedTrips(originalTrips);
      setActivities(originalActivities);
      return false;
    }
  };

  const deleteAllActivities = async () => {
    try {
      const response = await fetch('/api/activities/all', { method: 'DELETE' });
      if (response.ok) {
        setActivities(prev => prev.filter(a => a.host?.id !== '00000000-0000-0000-0000-000000000001'));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to delete all activities', error);
      return false;
    }
  };

  const batchDeleteActivities = async (ids: string[]) => {
    try {
       const response = await fetch('/api/activities/batch-delete', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ ids }),
       });
       if (response.ok) {
         setActivities(prev => prev.filter(a => !ids.includes(a.id)));
         return true;
       }
       return false;
    } catch (error) {
      console.error('Failed to batch delete activities', error);
      return false;
    }
  };

  return (
    <ActivityContext.Provider value={{ activities, joinedTrips, addActivity, updateActivity, deleteActivity, joinActivity, leaveActivity, loading, refreshActivities: fetchActivities, refreshJoinedTrips: fetchJoinedTrips, error, deleteAllActivities, batchDeleteActivities }}>
      {children}
    </ActivityContext.Provider>
  );
}

export function useActivities() {
  const context = useContext(ActivityContext);
  if (context === undefined) {
    throw new Error('useActivities must be used within an ActivityProvider');
  }
  return context;
}
