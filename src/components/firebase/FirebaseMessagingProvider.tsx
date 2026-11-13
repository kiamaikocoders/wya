import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { listenForForegroundMessages, refreshFcmToken } from '@/lib/fcm';
import { playNotificationSound } from '@/lib/sounds';

function resolvePath(url: string): string {
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.origin === window.location.origin) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    if (url.startsWith('/')) return url;
  }
  return '/notifications';
}

export function FirebaseMessagingProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;
    void refreshFcmToken(user.id);
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    return listenForForegroundMessages({
      onReceive: (payload) => {
        playNotificationSound();
        const title = payload?.title || 'WYA';
        const body = payload?.body || 'New notification';
        const link = payload?.link || '/notifications';
        toast(title, {
          description: body,
          duration: 5200,
          action: {
            label: 'Open',
            onClick: () => navigate(resolvePath(link)),
          },
        });
      },
      onClick: (link) => navigate(resolvePath(link)),
    });
  }, [navigate]);

  return <>{children}</>;
}
