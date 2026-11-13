import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { eventService } from '@/lib/event-service';
import { supabase } from '@/lib/supabase';
import ReelItem from './ReelItem';
import { differenceInHours } from 'date-fns';

interface ReelsFeedProps {
  className?: string;
}

const getEngagementScore = (item: {
  likes_count?: number;
  comments_count?: number;
  views_count?: number;
  created_at: string;
}) => {
  const likes = item.likes_count || 0;
  const comments = item.comments_count || 0;
  const views = item.views_count || 0;
  const hoursAgo = differenceInHours(new Date(), new Date(item.created_at));
  const recencyBoost = Math.max(0, 24 - hoursAgo) * 0.5;

  return likes * 2 + comments * 3 + views * 0.5 + recencyBoost;
};

function isVideoMedia(url: string | null | undefined): boolean {
  return !!url && /\.(mp4|mov|webm|m3u8)(\?|$)/i.test(url);
}

function hasMediaUrl(url: string | null | undefined): boolean {
  return typeof url === 'string' && url.trim().length > 0;
}

const ReelsFeed: React.FC<ReelsFeedProps> = ({ className }) => {
  // Discover reels = forum / discovery posts only (not Home Stories).
  const { data: posts = [], isLoading: isLoadingPosts } = useQuery({
    queryKey: ['discoverReelsPosts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('forum_posts')
        .select(
          `id, user_id, event_id, title, content, media_url, likes_count, comments_count, views_count, created_at,
           profiles:user_id(username, avatar_url, full_name)`,
        )
        .not('media_url', 'is', null)
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60,
  });

  const { data: events = [] } = useQuery({
    queryKey: ['allEvents'],
    queryFn: () => eventService.getAllEvents(),
    staleTime: 1000 * 60 * 5,
  });

  const feedContent = useMemo(() => {
    const allContent = posts
      .filter((row: any) => hasMediaUrl(row.media_url))
      .map((row: any) => {
        const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
        return {
          id: row.id,
          type: 'post' as const,
          title: row.title || row.content?.slice(0, 70),
          content: row.content || row.title || '',
          media_url: row.media_url,
          media_type: isVideoMedia(row.media_url) ? 'video' : 'image',
          user_name: profile?.full_name || profile?.username || 'Anonymous',
          user_image: profile?.avatar_url ?? null,
          created_at: row.created_at,
          likes_count: row.likes_count || 0,
          comments_count: row.comments_count || 0,
          views_count: row.views_count || 0,
          event_id: row.event_id,
          engagementScore: getEngagementScore({
            likes_count: row.likes_count || 0,
            comments_count: row.comments_count || 0,
            views_count: row.views_count || 0,
            created_at: row.created_at,
          }),
        };
      });

    return allContent.sort((a, b) => {
      if (b.engagementScore !== a.engagementScore) {
        return b.engagementScore - a.engagementScore;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [posts]);

  const eventMap = useMemo(() => {
    const map = new Map<number, { title: string }>();
    events.forEach((event) => {
      if (event.id) {
        map.set(event.id, { title: event.title });
      }
    });
    return map;
  }, [events]);

  const handleLike = (id: string | number) => {
    console.log('Like:', id);
  };

  const handleShare = (id: string | number) => {
    console.log('Share:', id);
  };

  if (isLoadingPosts) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center text-white/70">
          <p className="text-sm uppercase tracking-[0.3em] text-gradient-orange-accent">Loading Discover</p>
          <h2 className="mt-3 text-2xl font-semibold">Gathering the latest vibes...</h2>
        </div>
      </div>
    );
  }

  if (feedContent.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center text-center text-white/70">
        <p className="text-sm uppercase tracking-[0.3em] text-gradient-orange-accent">Discover</p>
        <h2 className="mt-4 text-3xl font-semibold text-white">Fresh content is on the way.</h2>
        <p className="mt-2 max-w-md text-sm text-white/60">
          Check back soon for recaps, throwbacks, and the next wave of community highlights.
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <p className="text-sm uppercase tracking-[0.35em] text-gradient-orange-accent">WYA Discover</p>
          <h1 className="mt-2 text-3xl font-semibold text-white md:text-4xl">
            Discover what's trending
          </h1>
          <p className="mt-2 text-sm text-white/70">
            Scroll through the latest posts from the community
          </p>
        </div>

        <div className="space-y-6">
          {feedContent.map((item) => {
            const eventInfo = item.event_id ? eventMap.get(item.event_id) : undefined;

            return (
              <ReelItem
                key={`${item.type}-${item.id}`}
                id={item.id}
                type={item.type}
                title={item.title}
                content={item.content}
                media_url={item.media_url}
                media_type={item.media_type}
                user_name={item.user_name}
                user_image={item.user_image}
                created_at={item.created_at}
                likes_count={item.likes_count}
                comments_count={item.comments_count}
                views_count={item.views_count}
                event_id={item.event_id}
                event_title={eventInfo?.title}
                onLike={handleLike}
                onShare={handleShare}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ReelsFeed;
