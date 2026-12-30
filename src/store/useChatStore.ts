import { create } from 'zustand';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { DEFAULT_RADIUS_STAGES } from '@/constants/matching';
import { MESSAGES_PER_MINUTE_LIMIT } from '@/constants/safety';
import { devAdapter } from '@/services/devAdapter';
import { supabaseAdapter } from '@/services/supabaseAdapter';
import { dataService } from '@/services/dataService';
import { APP_MODE, supabase } from '@/lib/supabase';
import { playMatchFoundChime, playMessageReceivedChime } from '@/lib/sound';
import type { ChatMessage, Conversation, MatchState, PartnerSummary, RadiusStage } from '@/types';
import { useSessionStore } from './useSessionStore';

interface ChatState {
  matchState: MatchState;
  stages: RadiusStage[];
  currentStageIndex: number;
  statusMessage: string;
  activeConversation: Conversation | null;
  messages: ChatMessage[];
  partnerTyping: boolean;
  connectionStatus: 'connected' | 'reconnecting' | 'disconnected';
  lastPartnerName?: string;
  lastPartnerPublicId?: string;
  activeQueueId?: string;
  recentSendTimestamps: number[];
  demoReplyQueue: string[];
  demoReplyCursor: number;

  loadStages: () => Promise<void>;
  startMatching: (turnstileToken?: string) => void;
  cancelMatching: () => void;
  sendMessage: (content: string) => Promise<{ ok: boolean; error?: string }>;
  notifyTyping: () => void;
  reconnectRealtime: () => void;
  endConversation: (reason?: 'ended' | 'disconnected') => void;
  clearLocalMessages: () => void;
  resetToIdle: () => void;
}

let matchTimers: number[] = [];
let pollInterval: number | null = null;
let typingTimer: number | null = null;
let replyTimer: number | null = null;
let lastTypingBroadcastAt = 0;
let activeChannel: RealtimeChannel | null = null;

function clearRealtimeChannel() {
  if (activeChannel && supabase) {
    void supabase.removeChannel(activeChannel);
  }
  activeChannel = null;
}

function clearAllTimers() {
  matchTimers.forEach((id) => window.clearTimeout(id));
  matchTimers = [];
  if (pollInterval) {
    window.clearInterval(pollInterval);
    pollInterval = null;
  }
  if (typingTimer) {
    window.clearTimeout(typingTimer);
    typingTimer = null;
  }
  if (replyTimer) {
    window.clearTimeout(replyTimer);
    replyTimer = null;
  }
}

export const useChatStore = create<ChatState>((set, get) => {
  const subscribeToLiveConversation = (conversationId: string, myPublicId: string) => {
    clearRealtimeChannel();
    if (!supabase) return;

    const channel = supabase
      .channel(`chat:${conversationId}`, {
        config: { broadcast: { self: false } },
      })
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            conversation_id: string;
            sender_public_id: string;
            content: string;
            created_at: string;
            client_temp_id?: string;
          };

          const existing = get().messages;
          if (
            existing.some(
              (m) => m.id === row.id || (row.client_temp_id && m.clientTempId === row.client_temp_id)
            )
          ) {
            // Confirm optimistic message ID if it matches clientTempId
            if (row.client_temp_id) {
              set({
                messages: existing.map((m) =>
                  m.clientTempId === row.client_temp_id ? { ...m, id: row.id, status: 'sent' } : m
                ),
              });
            }
            return;
          }

          const isSelf = row.sender_public_id === myPublicId;
          const incoming: ChatMessage = {
            id: row.id,
            conversationId: row.conversation_id,
            senderType: isSelf ? 'self' : 'partner',
            senderPublicId: row.sender_public_id,
            content: row.content,
            createdAt: row.created_at,
            clientTempId: row.client_temp_id,
            status: 'sent',
          };

          set((s) => ({
            messages: [...s.messages, incoming],
            partnerTyping: isSelf ? s.partnerTyping : false,
            activeConversation: s.activeConversation
              ? {
                  ...s.activeConversation,
                  messageCount: s.activeConversation.messageCount + 1,
                  lastMessagePreview: row.content.slice(0, 80),
                }
              : null,
          }));

          if (!isSelf && useSessionStore.getState().preferences.soundEnabled) {
            playMessageReceivedChime();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'conversations',
          filter: `id=eq.${conversationId}`,
        },
        (payload) => {
          const updated = payload.new as { status?: string; ended_at?: string };
          if (
            (updated.status === 'ended' || updated.status === 'disconnected') &&
            get().activeConversation?.status === 'active'
          ) {
            get().endConversation(updated.status);
          }
        }
      )
      .on('broadcast', { event: 'typing' }, (event) => {
        if (event.payload?.senderPublicId === myPublicId) return;
        set({ partnerTyping: true });
        if (typingTimer) window.clearTimeout(typingTimer);
        typingTimer = window.setTimeout(() => set({ partnerTyping: false }), 2800);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          set({ connectionStatus: 'connected' });
        } else if (status === 'TIMED_OUT' || status === 'CHANNEL_ERROR') {
          set({ connectionStatus: 'reconnecting' });
        } else if (status === 'CLOSED') {
          set({ connectionStatus: 'disconnected' });
        }
      });

    activeChannel = channel;
  };

  const openLiveConversation = async (conversationId: string, stageLabel: string, guestToken?: string) => {
    const myPublicId = useSessionStore.getState().getActiveActorPublicId();
    set({
      matchState: 'CONNECTING',
      statusMessage: 'Establishing private conversation channel...',
    });

    const details = await supabaseAdapter.getConversation(conversationId, guestToken);
    if (!details.partner || !details.conversation) {
      set({
        matchState: 'DISCONNECTED',
        statusMessage: 'Partner disconnected before the chat started.',
      });
      return;
    }

    const conv: Conversation = {
      id: conversationId,
      partner: details.partner,
      status: details.conversation.status,
      startedAt: details.conversation.started_at,
      endedAt: details.conversation.ended_at,
      matchedRadiusLabel: details.conversation.matched_radius_label || stageLabel,
      isSavedForRegisteredUser: Boolean(useSessionStore.getState().user),
      messageCount: details.messages.length,
    };

    const sysMsg: ChatMessage = {
      id: `sys-${Date.now()}`,
      conversationId,
      senderType: 'system',
      senderPublicId: 'SYSTEM',
      content: `Connected with ${details.partner.displayName} · ${details.partner.distanceBand}. Never share passwords, OTPs, phone numbers, or financial details.`,
      createdAt: conv.startedAt,
      status: 'sent',
    };

    const hydratedMessages: ChatMessage[] = [
      sysMsg,
      ...details.messages.map((m) => ({
        id: m.id,
        conversationId: m.conversation_id,
        senderType: (m.sender_public_id === myPublicId ? 'self' : 'partner') as 'self' | 'partner',
        senderPublicId: m.sender_public_id,
        content: m.content,
        createdAt: m.created_at,
        clientTempId: m.client_temp_id,
        status: 'sent' as const,
      })),
    ];

    set({
      matchState: 'CHATTING',
      activeConversation: conv,
      messages: hydratedMessages,
      lastPartnerName: details.partner.displayName,
      lastPartnerPublicId: details.partner.publicId,
      activeQueueId: undefined,
      connectionStatus: 'connected',
      statusMessage: 'Connected',
    });

    if (useSessionStore.getState().preferences.soundEnabled) {
      playMatchFoundChime();
    }

    subscribeToLiveConversation(conversationId, myPublicId);
  };

  return {
    matchState: 'IDLE',
    stages: DEFAULT_RADIUS_STAGES,
    currentStageIndex: 0,
    statusMessage: 'Ready to find a stranger.',
    activeConversation: null,
    messages: [],
    partnerTyping: false,
    connectionStatus: 'connected',
    lastPartnerName: undefined,
    lastPartnerPublicId: undefined,
    activeQueueId: undefined,
    recentSendTimestamps: [],
    demoReplyQueue: [],
    demoReplyCursor: 0,

    loadStages: async () => {
      try {
        const settings = await dataService.getPlatformSettings();
        if (settings.radiusStages.length > 0) {
          set({ stages: settings.radiusStages });
        }
      } catch {
        // Fallback to DEFAULT_RADIUS_STAGES
      }
    },

    startMatching: (turnstileToken?: string) => {
      clearAllTimers();
      clearRealtimeChannel();
      const sessionStore = useSessionStore.getState();
      const location = sessionStore.currentLocation;
      const mode = sessionStore.preferences.matchingMode;
      const stages = get().stages;

      set({
        matchState: 'INITIALIZING',
        currentStageIndex: 0,
        statusMessage: sessionStore.user
          ? 'Preparing your account session...'
          : 'Preparing your anonymous guest session...',
        activeConversation: null,
        messages: [],
        partnerTyping: false,
        connectionStatus: 'connected',
      });

      const startIdx = mode === 'worldwide' ? stages.length - 1 : mode === 'national' ? Math.min(6, stages.length - 1) : 0;

      // ----------------------------------------------------------------------
      // LIVE SUPABASE POSTGIS MATCHMAKING FLOW
      // ----------------------------------------------------------------------
      if (APP_MODE === 'live') {
        void (async () => {
          try {
            const guest = sessionStore.user
              ? null
              : await sessionStore.ensureGuestSession(turnstileToken);
            const guestToken = guest?.token;

            set({ statusMessage: 'Syncing approximate region securely...' });
            await supabaseAdapter.submitLocation(
              location,
              sessionStore.preferences.shareApproxRegionOnGlobe,
              guestToken
            );

            let stageIdx = startIdx;
            set({
              matchState: 'SEARCHING',
              currentStageIndex: stageIdx,
              statusMessage:
                location.source === 'worldwide_only'
                  ? 'Searching worldwide...'
                  : `Searching within ${stages[stageIdx].label} of ${location.city}...`,
            });

            const enq = await supabaseAdapter.enqueueMatchmake(
              {
                stage: stages[stageIdx].stage,
                language: sessionStore.preferences.language,
                matchingMode: mode,
                lastPartnerPublicId: get().lastPartnerPublicId,
              },
              guestToken
            );

            if (get().matchState === 'CANCELLED') return;

            if (enq.result?.matched && enq.result.conversation_id) {
              set({ matchState: 'MATCH_FOUND', statusMessage: 'Match found!' });
              await openLiveConversation(
                enq.result.conversation_id,
                enq.result.stage_label || stages[stageIdx].label,
                guestToken
              );
              return;
            }

            const queueId = enq.queueId;
            if (!queueId) {
              set({ matchState: 'DISCONNECTED', statusMessage: 'Could not enter the live matching queue.' });
              return;
            }

            set({ activeQueueId: queueId });
            let stageEnteredAt = Date.now();

            pollInterval = window.setInterval(() => {
              void (async () => {
                const currentState = get().matchState;
                if (currentState === 'CANCELLED' || currentState === 'IDLE' || currentState === 'CHATTING') {
                  clearAllTimers();
                  return;
                }

                // Advance radius stage after configured waitSeconds
                const waitMs = Math.max(2, stages[stageIdx].waitSeconds) * 1000;
                if (stageIdx < stages.length - 1 && Date.now() - stageEnteredAt >= waitMs) {
                  stageIdx += 1;
                  stageEnteredAt = Date.now();
                  const nextStage = stages[stageIdx];
                  set({
                    matchState: 'EXPANDING_RADIUS',
                    currentStageIndex: stageIdx,
                    statusMessage:
                      nextStage.scope === 'country'
                        ? 'Nobody nearby right now. Searching across Bangladesh...'
                        : nextStage.scope === 'nearby_countries'
                          ? 'Expanding search to nearby countries...'
                          : nextStage.scope === 'worldwide'
                            ? 'Expanding search worldwide...'
                            : `Nobody within ${stages[stageIdx - 1].label}. Expanding to ${nextStage.label}...`,
                  });
                }

                try {
                  const polled = await supabaseAdapter.pollMatchmake(queueId, stages[stageIdx].stage, guestToken);
                  if (polled.result?.matched && polled.result.conversation_id) {
                    clearAllTimers();
                    set({ matchState: 'MATCH_FOUND', statusMessage: 'Match found!' });
                    await openLiveConversation(
                      polled.result.conversation_id,
                      polled.result.stage_label || stages[stageIdx].label,
                      guestToken
                    );
                  }
                } catch {
                  set({ connectionStatus: 'reconnecting' });
                }
              })();
            }, 2200);
          } catch (err) {
            set({
              matchState: 'CANCELLED',
              statusMessage: err instanceof Error ? err.message : 'Unable to reach live backend.',
            });
          }
        })();
        return;
      }

      // ----------------------------------------------------------------------
      // LOCAL DEVELOPMENT MODE SIMULATOR (clearly labeled demo partner)
      // ----------------------------------------------------------------------
      void sessionStore.ensureGuestSession(turnstileToken).catch(() => undefined);

      const targetMatchIdx =
        mode === 'worldwide'
          ? stages.length - 1
          : mode === 'national'
            ? Math.min(6, stages.length - 1)
            : Math.min(2, stages.length - 1);

      const initTimer = window.setTimeout(() => {
        set({
          matchState: 'SEARCHING',
          currentStageIndex: startIdx,
          statusMessage:
            location.source === 'worldwide_only'
              ? 'Searching worldwide...'
              : `Searching within ${stages[startIdx].label} of ${location.city}...`,
        });

        let elapsed = 0;
        for (let i = startIdx; i <= targetMatchIdx; i++) {
          const stage = stages[i];
          const delay = i === startIdx ? 1100 : elapsed + 1400;
          elapsed = delay;

          if (i > startIdx) {
            const expandTimer = window.setTimeout(() => {
              if (get().matchState === 'CANCELLED' || get().matchState === 'IDLE') return;
              set({
                matchState: 'EXPANDING_RADIUS',
                currentStageIndex: i,
                statusMessage:
                  stage.scope === 'country'
                    ? 'Nobody nearby right now. Searching across Bangladesh...'
                    : stage.scope === 'nearby_countries'
                      ? 'Expanding search to nearby countries...'
                      : stage.scope === 'worldwide'
                        ? 'Expanding search worldwide...'
                        : `Nobody within ${stages[i - 1].label}. Expanding to ${stage.label}...`,
              });
            }, delay - 450);
            matchTimers.push(expandTimer);
          }

          if (i === targetMatchIdx) {
            const foundTimer = window.setTimeout(() => {
              if (get().matchState === 'CANCELLED' || get().matchState === 'IDLE') return;
              const demo = devAdapter.pickDemoPartner(
                get().lastPartnerName,
                location.countryCode,
                stage.stage
              );
              const partner: PartnerSummary = demo.partner;

              set({
                matchState: 'MATCH_FOUND',
                statusMessage: `Match found! (${partner.distanceBand})`,
              });

              const connectTimer = window.setTimeout(() => {
                if (get().matchState === 'CANCELLED') return;
                set({
                  matchState: 'CONNECTING',
                  statusMessage: 'Establishing private conversation channel...',
                });

                const chatTimer = window.setTimeout(() => {
                  if (get().matchState === 'CANCELLED') return;
                  const convId = `conv-${Date.now()}`;
                  const nowIso = new Date().toISOString();
                  const conversation: Conversation = {
                    id: convId,
                    partner,
                    status: 'active',
                    startedAt: nowIso,
                    matchedRadiusLabel: stage.label,
                    isSavedForRegisteredUser: Boolean(useSessionStore.getState().user),
                    messageCount: 1,
                    lastMessagePreview: demo.greeting,
                  };

                  const sysMsg: ChatMessage = {
                    id: `sys-${Date.now()}`,
                    conversationId: convId,
                    senderType: 'system',
                    senderPublicId: 'SYSTEM',
                    content: `Connected with ${partner.displayName} · ${partner.distanceBand} (Development Mode simulated partner). Never share passwords, phone numbers, or financial details.`,
                    createdAt: nowIso,
                    status: 'sent',
                  };

                  const greetingMsg: ChatMessage = {
                    id: `msg-${Date.now() + 1}`,
                    conversationId: convId,
                    senderType: 'partner',
                    senderPublicId: partner.publicId,
                    content: demo.greeting,
                    createdAt: new Date(Date.now() + 250).toISOString(),
                    status: 'sent',
                  };

                  set({
                    matchState: 'CHATTING',
                    activeConversation: conversation,
                    messages: [sysMsg, greetingMsg],
                    lastPartnerName: partner.displayName,
                    lastPartnerPublicId: partner.publicId,
                    demoReplyQueue: demo.replies,
                    demoReplyCursor: 0,
                    connectionStatus: 'connected',
                    statusMessage: 'Connected',
                  });

                  if (useSessionStore.getState().preferences.soundEnabled) {
                    playMatchFoundChime();
                  }
                }, 700);
                matchTimers.push(chatTimer);
              }, 600);
              matchTimers.push(connectTimer);
            }, delay + 850);
            matchTimers.push(foundTimer);
          }
        }
      }, 600);

      matchTimers.push(initTimer);
    },

    cancelMatching: () => {
      clearAllTimers();
      if (APP_MODE === 'live') {
        void supabaseAdapter
          .cancelMatchmake(useSessionStore.getState().getActiveGuestToken())
          .catch(() => undefined);
      }
      set({
        matchState: 'CANCELLED',
        activeQueueId: undefined,
        statusMessage: 'Search cancelled.',
      });
    },

    notifyTyping: () => {
      if (APP_MODE !== 'live' || !activeChannel) return;
      const now = Date.now();
      if (now - lastTypingBroadcastAt < 1800) return;
      lastTypingBroadcastAt = now;
      void activeChannel.send({
        type: 'broadcast',
        event: 'typing',
        payload: { senderPublicId: useSessionStore.getState().getActiveActorPublicId() },
      });
    },

    reconnectRealtime: () => {
      const conv = get().activeConversation;
      if (APP_MODE !== 'live' || !conv || conv.status !== 'active') return;
      set({ connectionStatus: 'reconnecting' });
      subscribeToLiveConversation(conv.id, useSessionStore.getState().getActiveActorPublicId());
    },

    sendMessage: async (rawContent: string) => {
      const content = rawContent.trim();
      const state = get();
      if (!content) return { ok: false, error: 'Message cannot be empty.' };
      if (!state.activeConversation || state.activeConversation.status !== 'active') {
        return { ok: false, error: 'Conversation is not active.' };
      }

      const now = Date.now();
      const recent = state.recentSendTimestamps.filter((ts) => now - ts < 60_000);
      if (recent.length >= MESSAGES_PER_MINUTE_LIMIT) {
        return { ok: false, error: 'You are sending messages too quickly. Please wait a few seconds.' };
      }

      const tempId = `tmp-${now}-${Math.random().toString(36).slice(2, 6)}`;
      const senderPublicId = useSessionStore.getState().getActiveActorPublicId();
      const newMessage: ChatMessage = {
        id: tempId,
        clientTempId: tempId,
        conversationId: state.activeConversation.id,
        senderType: 'self',
        senderPublicId,
        content,
        createdAt: new Date(now).toISOString(),
        status: APP_MODE === 'live' ? 'sending' : 'sent',
      };

      const updatedConv: Conversation = {
        ...state.activeConversation,
        messageCount: state.activeConversation.messageCount + 1,
        lastMessagePreview: content.slice(0, 80),
      };

      set({
        messages: [...state.messages, newMessage],
        activeConversation: updatedConv,
        recentSendTimestamps: [...recent, now],
      });

      if (APP_MODE === 'live') {
        try {
          const res = await supabaseAdapter.sendMessage(
            state.activeConversation.id,
            content,
            tempId,
            useSessionStore.getState().getActiveGuestToken()
          );
          if (res.message?.id) {
            set((s) => ({
              messages: s.messages.map((m) =>
                m.clientTempId === tempId ? { ...m, id: res.message!.id, status: 'sent' } : m
              ),
            }));
          } else {
            set((s) => ({
              messages: s.messages.map((m) => (m.clientTempId === tempId ? { ...m, status: 'sent' } : m)),
            }));
          }
          return { ok: true };
        } catch (err) {
          set((s) => ({
            messages: s.messages.map((m) => (m.clientTempId === tempId ? { ...m, status: 'failed' } : m)),
          }));
          return {
            ok: false,
            error: err instanceof Error ? err.message : 'Message failed to send.',
          };
        }
      }

      // Development Mode simulated partner reply
      if (state.activeConversation.partner.isDemoBot) {
        if (typingTimer) window.clearTimeout(typingTimer);
        if (replyTimer) window.clearTimeout(replyTimer);

        typingTimer = window.setTimeout(() => {
          if (get().activeConversation?.id !== updatedConv.id) return;
          set({ partnerTyping: true });
        }, 650);

        replyTimer = window.setTimeout(() => {
          const current = get();
          if (!current.activeConversation || current.activeConversation.id !== updatedConv.id) return;
          if (current.activeConversation.status !== 'active') return;

          const cursor = current.demoReplyCursor;
          const replyText =
            cursor < current.demoReplyQueue.length
              ? current.demoReplyQueue[cursor]
              : 'I hear you! (Demo Mode reply) Once Supabase Realtime is configured, real strangers will respond here instantly.';

          const replyMsg: ChatMessage = {
            id: `msg-reply-${Date.now()}`,
            conversationId: updatedConv.id,
            senderType: 'partner',
            senderPublicId: current.activeConversation.partner.publicId,
            content: replyText,
            createdAt: new Date().toISOString(),
            status: 'sent',
          };

          set({
            partnerTyping: false,
            messages: [...current.messages, replyMsg],
            demoReplyCursor: cursor + 1,
            activeConversation: {
              ...current.activeConversation,
              messageCount: current.activeConversation.messageCount + 1,
              lastMessagePreview: replyText.slice(0, 80),
            },
          });

          if (useSessionStore.getState().preferences.soundEnabled) {
            playMessageReceivedChime();
          }
        }, 2000);
      }

      return { ok: true };
    },

    endConversation: (reason = 'ended') => {
      clearAllTimers();
      clearRealtimeChannel();
      const conv = get().activeConversation;
      if (!conv) {
        set({ matchState: 'IDLE', partnerTyping: false });
        return;
      }

      if (APP_MODE === 'live' && conv.status === 'active') {
        void supabaseAdapter
          .endConversation(conv.id, reason, useSessionStore.getState().getActiveGuestToken())
          .catch(() => undefined);
      }

      const endedConv: Conversation = {
        ...conv,
        status: reason,
        endedAt: new Date().toISOString(),
      };

      useSessionStore.getState().saveConversationToHistory(endedConv);

      const sysMsg: ChatMessage = {
        id: `sys-end-${Date.now()}`,
        conversationId: conv.id,
        senderType: 'system',
        senderPublicId: 'SYSTEM',
        content:
          reason === 'disconnected'
            ? 'Connection lost or partner left. The conversation has ended.'
            : 'Conversation ended. Start a new match whenever you are ready.',
        createdAt: new Date().toISOString(),
        status: 'sent',
      };

      set({
        matchState: 'DISCONNECTED',
        activeConversation: endedConv,
        partnerTyping: false,
        messages: [...get().messages, sysMsg],
        statusMessage: reason === 'disconnected' ? 'Disconnected' : 'Conversation ended',
      });
    },

    clearLocalMessages: () => {
      set({ messages: [] });
    },

    resetToIdle: () => {
      clearAllTimers();
      clearRealtimeChannel();
      set({
        matchState: 'IDLE',
        activeConversation: null,
        messages: [],
        partnerTyping: false,
        currentStageIndex: 0,
        activeQueueId: undefined,
        statusMessage: 'Ready to find a stranger.',
      });
    },
  };
});
