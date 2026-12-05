import { createContext, useContext, type RefObject } from 'react';

export interface SeasideCtx {
  /** Root element that overlays (lightbox) are portalled into. */
  overlayRoot: RefObject<HTMLDivElement | null>;
  embedded: boolean;
  scrollToType: (type: string) => void;
}

export const SeasideContext = createContext<SeasideCtx | null>(null);
export const useSeaside = () => {
  const ctx = useContext(SeasideContext);
  if (!ctx) throw new Error('useSeaside must be used inside <SeasidePromiseSite>');
  return ctx;
};
