import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface UserProfile {
  id: string;
  nickname: string;
  bio: string;
  avatar: string;
}

interface UserContextType {
  profile: UserProfile;
  setProfile: (profile: Partial<UserProfile>) => Promise<void>;
  loading: boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [profile, setProfileState] = useState<UserProfile>({
    id: '',
    nickname: '',
    bio: '',
    avatar: '',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch('/api/users/profile');
        if (response.ok) {
          const data = await response.json();
          setProfileState(data);
        }
      } catch (error) {
        console.error('Failed to fetch profile', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const setProfile = async (newProfile: Partial<UserProfile>) => {
    try {
      const merged = { ...profile, ...newProfile };
      const response = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(merged),
      });
      if (response.ok) {
        const savedProfile = await response.json();
        setProfileState(savedProfile);
      }
    } catch (error) {
      console.error('Failed to update profile', error);
    }
  };

  return (
    <UserContext.Provider value={{ profile, setProfile, loading }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
