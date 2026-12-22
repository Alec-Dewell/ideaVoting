import { useEffect, useRef } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';
import { usePageTitle } from './usePageTitle.ts';

/**
 * The main heading of a page. When someone moves to the page, it takes the
 * focus, which is how a screen reader learns that the page has changed.
 */
export function PageHeading({ children }: { children: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const firstPage = useLocation().key === 'default';
  const wentBack = useNavigationType() === NavigationType.Pop;
  usePageTitle(children);

  useEffect(() => {
    if (firstPage) return;
    heading.current?.focus({ preventScroll: true });
    if (!wentBack) window.scrollTo(0, 0);
    // Only when the page appears, not each time its address changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <h1 ref={heading} tabIndex={-1}>
      {children}
    </h1>
  );
}
