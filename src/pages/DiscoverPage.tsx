import React, { useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import DiscoverFeed from '@/components/discover/DiscoverFeed';
import DiscoverHeader from '@/components/discover/DiscoverHeader';
import DiscoverSwipeHint from '@/components/discover/DiscoverSwipeHint';
import { useDiscoverUI } from '@/contexts/DiscoverUIContext';
import { isNativeApp } from '@/lib/post-auth-navigation';

const DiscoverPage = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { id } = useParams<{ id?: string }>();
  const { uiVisible, setUiVisible } = useDiscoverUI();
  const nativeApp = isNativeApp();
  // Bottom menu is a fixed overlay. Keep each reel in the space above it so
  // "Tap to unmute" is not trapped under the bar.
  const menuOffset =
    nativeApp && uiVisible
      ? 'calc(5.5rem + env(safe-area-inset-bottom, 0px))'
      : '0px';

  const scrollToTop = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, []);

  // Scroll to top on mount and when navigating to a specific content id
  useEffect(() => {
    scrollToTop();
    const t1 = setTimeout(scrollToTop, 100);
    const t2 = setTimeout(scrollToTop, 500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [id, scrollToTop]);

  // Prevent browser from restoring previous scroll position when navigating back
  useEffect(() => {
    const prev = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    return () => {
      history.scrollRestoration = prev;
    };
  }, []);

  // Handle scroll to hide navbar only (content info stays visible)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      // Hide navbar on scroll (content info stays visible)
      setUiVisible(false);
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', handleScroll);
    };
  }, [setUiVisible]);

  return (
    <div 
      ref={containerRef}
      data-discover-container
      className={
        nativeApp
          ? 'fixed inset-x-0 top-0 z-10 overflow-y-auto bg-background'
          : 'relative h-dvh overflow-y-auto bg-background'
      }
      style={{
        scrollSnapType: 'y mandatory',
        ...(nativeApp ? { bottom: menuOffset } : {}),
        ['--discover-slide' as string]: `calc(100dvh - ${menuOffset})`,
      }}
    >
      {/* Transparent header overlay */}
      <DiscoverHeader />

      {/* One-time coachmark: horizontal swipe hint */}
      <DiscoverSwipeHint />
      
      {/* Content feed - full viewport height sections */}
      <DiscoverFeed
        targetContentId={id ? Number(id) : undefined}
        onContentReady={scrollToTop}
      />
    </div>
  );
};

export default DiscoverPage;
