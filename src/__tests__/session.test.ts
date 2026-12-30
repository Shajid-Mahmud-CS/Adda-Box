import { beforeEach, describe, expect, it } from 'vitest';
import { useSessionStore } from '@/store/useSessionStore';
import { devAdapter } from '@/services/devAdapter';

describe('Guest Session, Privacy & Safety Store', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    useSessionStore.setState({
      guestSession: null,
      user: null,
      blockedUsers: [],
      savedHistory: [],
    });
  });

  it('creates an anonymous guest session with future expiration', async () => {
    const session = await useSessionStore.getState().ensureGuestSession();
    expect(session.isGuest).toBe(true);
    expect(session.publicId).toMatch(/^STR-/);
    expect(new Date(session.expiresAt).getTime()).toBeGreaterThan(Date.now());
  });

  it('blocks and unblocks strangers cleanly', () => {
    const store = useSessionStore.getState();
    store.blockUser('STR-BAD111', 'Spammer_1', 'spam');
    expect(useSessionStore.getState().isBlocked('STR-BAD111')).toBe(true);
    store.unblockUser('STR-BAD111');
    expect(useSessionStore.getState().isBlocked('STR-BAD111')).toBe(false);
  });

  it('never permanently saves guest conversations to history', () => {
    useSessionStore.getState().saveConversationToHistory({
      id: 'conv-guest-1',
      partner: {
        publicId: 'STR-111',
        displayName: 'GuestPartner',
        approxRegion: 'Khulna, Bangladesh',
        countryCode: 'BD',
        distanceBand: 'Within 25 km',
        matchedStage: 2,
        isRegistered: false,
      },
      status: 'ended',
      startedAt: new Date().toISOString(),
      matchedRadiusLabel: '25 km',
      isSavedForRegisteredUser: false,
      messageCount: 3,
    });
    expect(useSessionStore.getState().savedHistory).toHaveLength(0);
  });

  it('submits and updates abuse reports in development adapter', () => {
    const report = devAdapter.submitReport('STR-REPORTER', 'STR-TARGET', 'spam', 'Sending repeated spam links.');
    expect(report.status).toBe('open');
    expect(report.severity).toBe('low');
    const updated = devAdapter.updateReportStatus(report.id, 'resolved');
    expect(updated.find((r) => r.id === report.id)?.status).toBe('resolved');
  });

  it('enforces k-anonymity minimum cluster size on globe data', () => {
    const clusters = devAdapter.getGlobeClusters();
    expect(clusters.length).toBeGreaterThan(0);
    clusters.forEach((c) => {
      expect(c.activeUsers).toBeGreaterThanOrEqual(3);
    });
  });
});
