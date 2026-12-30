import { beforeEach, describe, expect, it } from 'vitest';
import { useChatStore } from '@/store/useChatStore';
import { useSessionStore } from '@/store/useSessionStore';
import { devAdapter } from '@/services/devAdapter';
import { MESSAGES_PER_MINUTE_LIMIT } from '@/constants/safety';

describe('Chat State Machine, Rate Limiting & Admin Settings', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    useSessionStore.setState({
      guestSession: null,
      user: null,
      blockedUsers: [],
      savedHistory: [],
    });
    useChatStore.getState().resetToIdle();
  });

  it('rejects empty messages and messages without an active conversation', async () => {
    const empty = await useChatStore.getState().sendMessage('   ');
    expect(empty.ok).toBe(false);

    const noChat = await useChatStore.getState().sendMessage('Hello!');
    expect(noChat.ok).toBe(false);
  });

  it('enforces per-minute message rate limit on active chat', async () => {
    useChatStore.setState({
      matchState: 'CHATTING',
      activeConversation: {
        id: 'conv-rate-test',
        partner: {
          publicId: 'DEMO-111',
          displayName: 'TestPartner',
          approxRegion: 'Khulna, Bangladesh',
          countryCode: 'BD',
          distanceBand: 'Within 25 km',
          matchedStage: 2,
          isRegistered: false,
          isDemoBot: false,
        },
        status: 'active',
        startedAt: new Date().toISOString(),
        matchedRadiusLabel: '25 km',
        isSavedForRegisteredUser: false,
        messageCount: 0,
      },
      recentSendTimestamps: Array.from({ length: MESSAGES_PER_MINUTE_LIMIT }, () => Date.now()),
    });

    const blocked = await useChatStore.getState().sendMessage('Spam burst');
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toMatch(/too quickly/i);
  });

  it('cancels matching cleanly and transitions to CANCELLED', () => {
    useChatStore.setState({ matchState: 'SEARCHING' });
    useChatStore.getState().cancelMatching();
    expect(useChatStore.getState().matchState).toBe('CANCELLED');
  });

  it('saves ended conversation ONLY when signed into a registered account', () => {
    const conv = {
      id: 'conv-persist-test',
      partner: {
        publicId: 'DEMO-222',
        displayName: 'SavedPartner',
        approxRegion: 'Dhaka, Bangladesh',
        countryCode: 'BD',
        distanceBand: 'In Bangladesh',
        matchedStage: 7,
        isRegistered: false,
      },
      status: 'active' as const,
      startedAt: new Date().toISOString(),
      matchedRadiusLabel: 'Entire Bangladesh',
      isSavedForRegisteredUser: false,
      messageCount: 2,
    };

    // Guest -> should NOT persist
    useChatStore.setState({ matchState: 'CHATTING', activeConversation: conv });
    useChatStore.getState().endConversation('ended');
    expect(useSessionStore.getState().savedHistory).toHaveLength(0);

    // Registered -> SHOULD persist
    useSessionStore.setState({
      user: {
        id: 'reg-123456',
        email: 'user@example.com',
        displayName: 'RegisteredUser',
        bio: '',
        role: 'user',
        preferredLanguage: 'en',
        createdAt: new Date().toISOString(),
        isSuspended: false,
        emailVerified: true,
        ageVerified: false,
      },
    });
    useChatStore.setState({ matchState: 'CHATTING', activeConversation: conv });
    useChatStore.getState().endConversation('ended');
    expect(useSessionStore.getState().savedHistory).toHaveLength(1);
    expect(useSessionStore.getState().savedHistory[0].id).toBe('conv-persist-test');
  });

  it('updates configurable radius stages via devAdapter settings', () => {
    const current = devAdapter.getPlatformSettings();
    const updatedStages = current.radiusStages.map((s) =>
      s.stage === 1 ? { ...s, radiusKm: 15, label: '15 km' } : s
    );
    const saved = devAdapter.updatePlatformSettings({ radiusStages: updatedStages });
    expect(saved.radiusStages[0].radiusKm).toBe(15);
    expect(saved.radiusStages[0].label).toBe('15 km');
  });
});
