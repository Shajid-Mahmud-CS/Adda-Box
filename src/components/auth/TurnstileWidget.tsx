import { useEffect, useRef } from 'react';
import { TURNSTILE_SITE_KEY } from '@/lib/supabase';

interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  onExpire?: () => void;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: { sitekey: string; theme: 'dark'; callback: (t: string) => void; 'expired-callback'?: () => void }
      ) => string;
      remove: (id: string) => void;
    };
  }
}

/**
 * Cloudflare Turnstile bot-protection widget.
 * Renders only when VITE_TURNSTILE_SITE_KEY is configured.
 * Secret verification ALWAYS occurs inside Supabase Edge Functions (`_shared/turnstile.ts`).
 */
export function TurnstileWidget({ onVerify, onExpire }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !containerRef.current) return;

    const renderWidget = () => {
      if (!window.turnstile || !containerRef.current || widgetIdRef.current) return;
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'dark',
        callback: onVerify,
        'expired-callback': onExpire,
      });
    };

    const existingScript = document.querySelector('script[data-turnstile="true"]');
    if (existingScript) {
      renderWidget();
    } else {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = 'true';
      script.onload = renderWidget;
      document.head.appendChild(script);
    }

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [onVerify, onExpire]);

  if (!TURNSTILE_SITE_KEY) return null;

  return <div ref={containerRef} className="my-2 flex justify-center" aria-label="Human verification" />;
}
