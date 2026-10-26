import React from 'react';
import { cn } from '@/lib/utils';
import { useDiscoverUI } from '@/contexts/DiscoverUIContext';

interface DiscoverHeaderProps {
  className?: string;
}

const DiscoverHeader: React.FC<DiscoverHeaderProps> = ({ className }) => {
  const { uiVisible } = useDiscoverUI();

  // Hide navbar on scroll (handled in DiscoverPage, this is just for redundancy)

  return (
    <>
      {/* Minimalist header overlay - TikTok style (fades on scroll) */}
      <div 
        className={cn(
          'absolute top-0 left-0 right-0 z-30 safe-area-top',
          'transition-opacity duration-300',
          uiVisible ? 'opacity-100' : 'opacity-0',
          className
        )}
      >
        <div className="flex items-center gap-3 px-4 py-3">
          <img
            src="/WYA_LOGO_2-180.webp"
            alt="WYA"
            className="h-9 w-auto shrink-0"
            decoding="async"
          />
          <button
            type="button"
            className="rounded-full bg-kenya-orange px-4 py-1.5 text-sm font-semibold text-white"
          >
            Discover
          </button>
        </div>
      </div>
    </>
  );
};

export default DiscoverHeader;
