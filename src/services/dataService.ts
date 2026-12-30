import { APP_MODE } from '@/lib/supabase';
import { devAdapter } from './devAdapter';
import { supabaseAdapter } from './supabaseAdapter';
import type {
  ApproxLocation,
  GlobeActivityCluster,
  GuestSession,
  PlatformSettings,
  PlatformStats,
  ReportCategory,
} from '@/types';

/**
 * Single facade used by React components and stores.
 * Transparently routes to Live Supabase in production and honest Dev Mode locally.
 */
export const dataService = {
  isLive(): boolean {
    return APP_MODE === 'live';
  },

  async createGuestSession(location?: ApproxLocation, turnstileToken?: string): Promise<GuestSession> {
    if (APP_MODE === 'live') {
      return supabaseAdapter.createGuestSession(turnstileToken);
    }
    return devAdapter.createGuestSession(location);
  },

  async getPlatformStats(): Promise<PlatformStats> {
    if (APP_MODE === 'live') {
      return supabaseAdapter.getPlatformStats();
    }
    return devAdapter.getPlatformStats();
  },

  async getGlobeClusters(): Promise<GlobeActivityCluster[]> {
    if (APP_MODE === 'live') {
      return supabaseAdapter.getGlobeClusters();
    }
    return devAdapter.getGlobeClusters();
  },

  async getPlatformSettings(): Promise<PlatformSettings> {
    if (APP_MODE === 'live') {
      return supabaseAdapter.getPlatformSettings();
    }
    return devAdapter.getPlatformSettings();
  },

  async submitReport(
    reporterPublicId: string,
    reportedPublicId: string,
    category: ReportCategory,
    details: string,
    conversationId?: string,
    guestToken?: string
  ): Promise<void> {
    if (APP_MODE === 'live') {
      await supabaseAdapter.submitReport(
        reporterPublicId,
        reportedPublicId,
        category,
        details,
        conversationId,
        guestToken
      );
      return;
    }
    devAdapter.submitReport(reporterPublicId, reportedPublicId, category, details, conversationId);
  },
};
