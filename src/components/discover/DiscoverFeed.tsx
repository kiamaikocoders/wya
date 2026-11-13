import React, { useMemo, useRef, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { eventService } from '@/lib/event-service';
import { supabase } from '@/lib/supabase';
import { playLikeSound } from '@/lib/sounds';
import EventDiscoverSection, { EventDiscoverGroup } from './EventDiscoverSection';
import { DiscoverContent } from './ContentCard';
import { differenceInHours } from 'date-fns';

interface DiscoverFeedProps {
  className?: string;
  onEventClick?: (eventId: number) => void;
  onContentClick?: (contentId: string | number, type: 'post' | 'discovery') => void;
  targetContentId?: number;
  /** Called when content has loaded and sections are rendered - use to scroll to top */
  onContentReady?: () => void;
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
  // Stronger recency so new posts surface on Discover, not only viral items.
  const recencyBoost = Math.max(0, 72 - hoursAgo) * 1.5;

  return likes * 2 + comments * 3 + views * 0.5 + recencyBoost;
};

function isVideoMedia(url: string | null | undefined): boolean {
  return !!url && /\.(mp4|mov|webm|m3u8)(\?|$)/i.test(url);
}

function hasMediaUrl(url: string | null | undefined): boolean {
  return typeof url === 'string' && url.trim().length > 0;
}

type DiscoverPostRow = {
  id: number | string;
  user_id: string;
  event_id?: number | null;
  title?: string | null;
  content?: string | null;
  media_url?: string | null;
  likes_count?: number | null;
  comments_count?: number | null;
  views_count?: number | null;
  created_at: string;
  profiles?:
    | { username: string | null; avatar_url: string | null; full_name: string | null }
    | { username: string | null; avatar_url: string | null; full_name: string | null }[]
    | null;
};

function profileFromRow(row: DiscoverPostRow) {
  const p = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  return {
    user_name: p?.full_name || p?.username || 'Anonymous',
    user_image: p?.avatar_url ?? null,
  };
}

async function fetchDiscoverPosts(): Promise<DiscoverContent[]> {
  const [postsRes, discoveryRes] = await Promise.all([
    supabase
      .from('forum_posts')
      .select(
        `id, user_id, event_id, title, content, media_url, likes_count, comments_count, views_count, created_at,
         profiles:user_id(username, avatar_url, full_name)`,
      )
      .not('media_url', 'is', null)
      .order('created_at', { ascending: false })
      .limit(300),
    supabase
      .from('discovery_posts' as any)
      .select(
        `id, user_id, event_id, title, media_url, created_at,
         profiles:user_id(username, avatar_url, full_name)`,
      )
      .order('created_at', { ascending: false })
      .limit(300),
  ]);

  if (postsRes.error) {
    console.error('[Discover] forum_posts query error:', postsRes.error);
  }

  let discoveryRows: DiscoverPostRow[] = (discoveryRes.data as DiscoverPostRow[]) || [];
  if (discoveryRes.error) {
    console.warn('[Discover] discovery_posts query error:', discoveryRes.error.message);
    const retry = await supabase
      .from('discovery_posts' as any)
      .select(
        `id, user_id, title, media_url, created_at,
         profiles:user_id(username, avatar_url, full_name)`,
      )
      .order('created_at', { ascending: false })
      .limit(300);
    if (retry.error) {
      console.warn('[Discover] discovery_posts retry failed:', retry.error.message);
      discoveryRows = [];
    } else {
      discoveryRows = (retry.data as DiscoverPostRow[]) || [];
    }
  }

  const posts: DiscoverContent[] = ((postsRes.data as DiscoverPostRow[]) || [])
    .filter((row) => hasMediaUrl(row.media_url))
    .map((row) => {
      const { user_name, user_image } = profileFromRow(row);
      return {
        id: row.id,
        type: 'post' as const,
        title: row.title || row.content?.slice(0, 70) || 'Post on WYA',
        content: row.content || row.title || '',
        media_url: row.media_url,
        media_type: isVideoMedia(row.media_url) ? 'video' : 'image',
        user_id: row.user_id,
        user_name,
        user_image,
        created_at: row.created_at,
        likes_count: row.likes_count || 0,
        comments_count: row.comments_count || 0,
        views_count: row.views_count || 0,
        event_id: row.event_id ?? undefined,
        engagementScore: getEngagementScore({
          likes_count: row.likes_count || 0,
          comments_count: row.comments_count || 0,
          views_count: row.views_count || 0,
          created_at: row.created_at,
        }),
      };
    });

  const discovery: DiscoverContent[] = discoveryRows
    .filter((row) => hasMediaUrl(row.media_url))
    .map((row) => {
      const { user_name, user_image } = profileFromRow(row);
      return {
        id: `discovery-${row.id}`,
        type: 'discovery' as const,
        title: row.title || 'On WYA',
        content: row.title || '',
        media_url: row.media_url,
        media_type: isVideoMedia(row.media_url) ? 'video' : 'image',
        user_id: row.user_id,
        user_name,
        user_image,
        created_at: row.created_at,
        likes_count: 0,
        comments_count: 0,
        views_count: 0,
        event_id: row.event_id ?? undefined,
        engagementScore: getEngagementScore({
          likes_count: 0,
          comments_count: 0,
          views_count: 0,
          created_at: row.created_at,
        }),
      };
    });

  // Dedupe by media URL so the same asset isn't shown twice
  const seenMedia = new Set<string>();
  return [...posts, ...discovery]
    .sort((a, b) => {
      if ((b.engagementScore || 0) !== (a.engagementScore || 0)) {
        return (b.engagementScore || 0) - (a.engagementScore || 0);
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    })
    .filter((item) => {
      const key = item.media_url || String(item.id);
      if (seenMedia.has(key)) return false;
      seenMedia.add(key);
      return true;
    });
}

const DiscoverFeed: React.FC<DiscoverFeedProps> = ({ className, onEventClick, onContentClick, targetContentId, onContentReady }) => {
  const queryClient = useQueryClient();

  const { data: events = [], isLoading: isLoadingEvents } = useQuery({
    queryKey: ['allEvents', 'discover-including-past'],
    queryFn: async () => {
      const result = await eventService.queryEvents({
        search: '',
        category: null,
        location: null,
        tags: [],
        featuredOnly: false,
        startDate: null,
        endDate: null,
        page: 1,
        pageSize: 500,
        sort: 'latest',
        includePast: true,
      });
      return result.events;
    },
    staleTime: 0,
    refetchInterval: 120_000,
    refetchOnWindowFocus: true,
  });

  // Discover = durable forum / discovery posts only. Home Stories never appear here.
  const { data: discoverContent = [], isLoading: isLoadingContent } = useQuery({
    queryKey: ['discoverPosts'],
    queryFn: fetchDiscoverPosts,
    staleTime: 0,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });

  const postBackedEventIds = useMemo(() => {
    const ids = discoverContent
      .map((c) => c.event_id)
      .map((id) => (typeof id === 'number' ? id : Number(id)))
      .filter((id): id is number => Number.isFinite(id));
    return [...new Set(ids)];
  }, [discoverContent]);

  const missingDiscoverEventIds = useMemo(() => {
    const inPage = new Set(events.map((e) => e.id).filter((id): id is number => id != null));
    return postBackedEventIds.filter((id) => !inPage.has(id));
  }, [events, postBackedEventIds]);

  const { data: discoverExtraEvents = [] } = useQuery({
    queryKey: ['discoverEventsByIds', missingDiscoverEventIds.sort((a, b) => a - b).join(',')],
    queryFn: () => eventService.getEventsByIds(missingDiscoverEventIds),
    enabled: missingDiscoverEventIds.length > 0,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const eventsForDiscover = useMemo(() => {
    const byId = new Map<number, (typeof events)[number]>();
    for (const e of events) {
      if (e.id != null) byId.set(e.id, e);
    }
    for (const e of discoverExtraEvents) {
      if (e.id != null && !byId.has(e.id)) byId.set(e.id, e);
    }
    return Array.from(byId.values());
  }, [events, discoverExtraEvents]);

  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const sectionsRef = useRef<(HTMLDivElement | null)[]>([]);
  const hasScrolledToTarget = useRef(false);

  const allContent = useMemo(() => {
    const eventMap = new Map<number, { id: number; title: string }>();
    eventsForDiscover.forEach((event) => {
      if (event.id) {
        eventMap.set(event.id, { id: event.id, title: event.title });
      }
    });

    return discoverContent.map((item) => ({
      ...item,
      event_title: item.event_id ? eventMap.get(item.event_id)?.title : item.event_title,
    }));
  }, [discoverContent, eventsForDiscover]);

  // Group content by event
  const eventGroups = useMemo(() => {
    const eventMap = new Map<
      number,
      {
        id: number;
        title: string;
        date: string;
        location: string;
        image_url?: string;
      }
    >();

    eventsForDiscover.forEach((event) => {
      if (event.id) {
        eventMap.set(event.id, {
          id: event.id,
          title: event.title,
          date: event.date,
          location: event.location,
          image_url: event.image_url,
        });
      }
    });

    const grouped = new Map<number | 'ungrouped', DiscoverContent[]>();

    allContent.forEach((item) => {
      if (item.event_id) {
        if (!grouped.has(item.event_id)) {
          grouped.set(item.event_id, []);
        }
        grouped.get(item.event_id)!.push(item);
      } else {
        if (!grouped.has('ungrouped')) {
          grouped.set('ungrouped', []);
        }
        grouped.get('ungrouped')!.push(item);
      }
    });

    const groups: EventDiscoverGroup[] = Array.from(grouped.entries())
      .map(([eventIdOrUngrouped, content]) => {
        if (eventIdOrUngrouped === 'ungrouped') {
          const sortedContent = content.sort((a, b) => {
            if ((b.engagementScore || 0) !== (a.engagementScore || 0)) {
              return (b.engagementScore || 0) - (a.engagementScore || 0);
            }
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
          });

          return {
            event: {
              id: 0,
              title: 'Community Discover',
              date: new Date().toISOString(),
              location: 'Various Locations',
            },
            content: sortedContent.slice(0, 60),
            totalContent: content.length,
          };
        }

        const eventId = eventIdOrUngrouped as number;
        let event = eventMap.get(eventId);

        if (!event) {
          const firstContent = content[0];
          event = {
            id: eventId,
            title: firstContent?.event_title || `Event #${eventId}`,
            date: firstContent?.created_at || new Date().toISOString(),
            location: 'Location TBD',
          };
          if (!isLoadingEvents) {
            console.warn(
              `Event ${eventId} not found in eventMap after events loaded. Events count: ${eventsForDiscover.length}`,
            );
          }
        }

        const sortedContent = content.sort((a, b) => {
          if ((b.engagementScore || 0) !== (a.engagementScore || 0)) {
            return (b.engagementScore || 0) - (a.engagementScore || 0);
          }
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });

        return {
          event,
          content: sortedContent,
          totalContent: content.length,
        };
      })
      .filter((group): group is EventDiscoverGroup => group !== null && group.content.length > 0)
      .sort((a, b) => {
        const aLatest = new Date(a.content[0]?.created_at || 0).getTime();
        const bLatest = new Date(b.content[0]?.created_at || 0).getTime();
        return bLatest - aLatest;
      });

    return groups;
  }, [allContent, eventsForDiscover, isLoadingEvents]);

  useEffect(() => {
    if (!targetContentId || hasScrolledToTarget.current || eventGroups.length === 0 || isLoadingContent) return;

    let targetGroupIndex = -1;

    for (let i = 0; i < eventGroups.length; i++) {
      const group = eventGroups[i];
      const contentIndex = group.content.findIndex(
        (c) => c.id === targetContentId || String(c.id) === String(targetContentId),
      );
      if (contentIndex !== -1) {
        targetGroupIndex = i;
        break;
      }
    }

    if (targetGroupIndex !== -1 && sectionsRef.current[targetGroupIndex]) {
      setTimeout(() => {
        const section = sectionsRef.current[targetGroupIndex];
        if (section) {
          section.scrollIntoView({ behavior: 'smooth', block: 'start' });
          hasScrolledToTarget.current = true;
        }
      }, 500);
    } else if (targetGroupIndex === -1) {
      hasScrolledToTarget.current = true;
    }
  }, [targetContentId, eventGroups, isLoadingContent]);

  const hasCalledContentReady = useRef(false);
  useEffect(() => {
    if (!onContentReady || targetContentId || isLoadingContent || eventGroups.length === 0) {
      return;
    }
    if (hasCalledContentReady.current) return;
    hasCalledContentReady.current = true;

    onContentReady();
    const t1 = requestAnimationFrame(() => onContentReady());
    const t2 = setTimeout(onContentReady, 100);
    const t3 = setTimeout(onContentReady, 400);
    return () => {
      cancelAnimationFrame(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onContentReady, targetContentId, isLoadingContent, eventGroups.length]);

  useEffect(() => {
    const observers = sectionsRef.current.map((section, index) => {
      if (!section) return null;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && entry.intersectionRatio > 0.5) {
              setActiveSectionIndex(index);
            }
          });
        },
        {
          threshold: 0.5,
          rootMargin: '-20% 0px -20% 0px',
        },
      );

      observer.observe(section);
      return observer;
    });

    return () => {
      observers.forEach((observer) => observer?.disconnect());
    };
  }, [eventGroups.length]);

  const handleLike = async (id: string | number) => {
    try {
      const contentItem = allContent.find((item) => item.id === id);
      if (!contentItem || contentItem.type !== 'post') {
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const postId = Number(id);
      if (!Number.isFinite(postId)) return;

      const { data: existing } = await supabase
        .from('post_likes')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', user.id)
        .maybeSingle();

      let liked = false;
      if (existing) {
        const { error } = await supabase
          .from('post_likes')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', user.id);
        if (error) throw error;
        liked = false;
      } else {
        const { error } = await supabase.from('post_likes').insert({
          post_id: postId,
          user_id: user.id,
        });
        if (error) throw error;
        liked = true;
      }

      queryClient.setQueryData(['discoverPosts'], (oldData: DiscoverContent[] | undefined) => {
        if (!oldData) return oldData;
        return oldData.map((item) => {
          if (item.id !== id) return item;
          const nextCount = liked
            ? (item.likes_count || 0) + 1
            : Math.max((item.likes_count || 0) - 1, 0);
          return { ...item, likes_count: nextCount };
        });
      });

      queryClient.invalidateQueries({ queryKey: ['discoverPosts'], refetchType: 'active' });

      if (liked) {
        playLikeSound();
        await sendLikeNotification(
          contentItem.user_id,
          'post',
          postId,
          contentItem.title || contentItem.content.slice(0, 50),
        );
      }
    } catch (error) {
      console.error('Error handling like:', error);
    }
  };

  const sendLikeNotification = async (
    creatorUserId: string,
    resourceType: string,
    resourceId: number,
    contentTitle: string,
  ) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || user.id === creatorUserId) {
        return;
      }

      const { data: likerProfile } = await supabase
        .from('profiles')
        .select('username, full_name')
        .eq('id', user.id)
        .single();

      const likerName = likerProfile?.full_name || likerProfile?.username || 'Someone';

      const { error } = await supabase.rpc('create_like_notification', {
        p_user_id: creatorUserId,
        p_type: 'system',
        p_title: 'New Like',
        p_message: `${likerName} liked your post: "${contentTitle.slice(0, 50)}${contentTitle.length > 50 ? '...' : ''}"`,
        p_resource_type: resourceType,
        p_resource_id: resourceId,
        p_link: `/discover/${resourceId}`,
        p_data: null,
      });

      if (error) {
        console.error('Error sending like notification:', error);
      }
    } catch (error) {
      console.error('Error sending like notification:', error);
    }
  };

  const handleShare = (id: string | number) => {
    if (navigator.share) {
      navigator
        .share({
          title: 'Check this out on WYA',
          url: window.location.href,
        })
        .catch(() => {});
    }
  };

  if (isLoadingContent) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center text-white/70">
          <p className="text-sm uppercase tracking-[0.3em] text-gradient-orange-accent">Loading Discover</p>
          <h2 className="mt-3 text-2xl font-semibold">Gathering the latest vibes...</h2>
        </div>
      </div>
    );
  }

  if (eventGroups.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center text-center text-white/70">
        <p className="text-sm uppercase tracking-[0.3em] text-gradient-orange-accent">Discover</p>
        <h2 className="mt-4 text-3xl font-semibold text-white">
          {allContent.length === 0 ? 'No content available yet.' : 'No content to display.'}
        </h2>
        <p className="mt-2 max-w-md text-sm text-white/60">
          {allContent.length === 0
            ? 'Check back soon for recaps, throwbacks, and the next wave of community highlights.'
            : 'Content is being processed. Please refresh the page.'}
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="space-y-0">
        {eventGroups.map((eventGroup, index) => {
          const targetContentIndex = targetContentId
            ? eventGroup.content.findIndex(
                (c) => c.id === targetContentId || String(c.id) === String(targetContentId),
              )
            : -1;
          const initialIndex = targetContentIndex !== -1 ? targetContentIndex : 0;

          return (
            <div
              key={eventGroup.event.id}
              ref={(el) => {
                sectionsRef.current[index] = el;
              }}
              className="snap-start snap-always"
            >
              <EventDiscoverSection
                eventGroup={eventGroup}
                isActive={activeSectionIndex === index}
                initialContentIndex={targetContentIndex !== -1 ? initialIndex : undefined}
                onContentChange={() => {}}
                onExpand={(contentId) => {
                  const content = eventGroup.content.find((c) => c.id === contentId);
                  if (content) {
                    onContentClick?.(contentId, content.type);
                  }
                }}
                onLike={handleLike}
                onShare={handleShare}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DiscoverFeed;
