import { DEFAULT_RADIUS_STAGES } from '@/constants/matching';
import { supabase } from '@/lib/supabase';
import type {
  AbuseReport,
  ApproxLocation,
  BlockedUserEntry,
  Conversation,
  GlobeActivityCluster,
  GuestSession,
  MatchingMode,
  ModerationLog,
  PartnerSummary,
  PlatformSettings,
  PlatformStats,
  ReportCategory,
} from '@/types';

export interface MatchmakeEnvelope {
  queueId?: string;
  result?: {
    matched: boolean;
    already_matched?: boolean;
    conversation_id?: string;
    stage?: number;
    stage_label?: string;
    reason?: string;
    partner?: {
      public_id: string;
      display_name: string;
      approx_region: string;
      country_code: string;
      distance_band: string;
      matched_stage: number;
      is_registered: boolean;
    };
  };
}

/**
 * Production Supabase adapter.
 * Every sensitive action runs through Edge Functions, RLS, or PostGIS RPCs —
 * never trusting client-supplied IDs or raw coordinates.
 */
export const supabaseAdapter = {
  async invokeEdge<T>(fnName: string, body: Record<string, unknown>, guestToken?: string): Promise<T> {
    if (!supabase) throw new Error('Supabase client is not configured.');
    const headers: Record<string, string> = {};
    if (guestToken) headers['x-guest-token'] = guestToken;

    const { data, error } = await supabase.functions.invoke<T>(fnName, {
      body,
      headers,
    });
    if (error) {
      throw new Error(error.message || `Backend call failed (${fnName})`);
    }
    return data as T;
  },

  async createGuestSession(turnstileToken?: string): Promise<GuestSession> {
    const res = await this.invokeEdge<{ session: GuestSession }>('guest-session', {
      turnstileToken,
    });
    return res.session;
  },

  async submitLocation(location: ApproxLocation, shareOnGlobe: boolean, guestToken?: string): Promise<ApproxLocation> {
    const res = await this.invokeEdge<{ ok: boolean; location: ApproxLocation }>(
      'submit-location',
      {
        lat: location.lat,
        lng: location.lng,
        city: location.city,
        country: location.country,
        countryCode: location.countryCode,
        source: location.source,
        shareOnGlobe,
      },
      guestToken
    );
    return res.location;
  },

  async enqueueMatchmake(
    params: {
      stage: number;
      language: string;
      matchingMode: MatchingMode;
      lastPartnerPublicId?: string;
    },
    guestToken?: string
  ): Promise<MatchmakeEnvelope> {
    return this.invokeEdge<MatchmakeEnvelope>(
      'matchmake',
      {
        action: 'enqueue',
        ...params,
      },
      guestToken
    );
  },

  async pollMatchmake(queueId: string, stage: number, guestToken?: string): Promise<MatchmakeEnvelope> {
    return this.invokeEdge<MatchmakeEnvelope>(
      'matchmake',
      {
        action: 'poll',
        queueId,
        stage,
      },
      guestToken
    );
  },

  async cancelMatchmake(guestToken?: string): Promise<void> {
    await this.invokeEdge('matchmake', { action: 'cancel' }, guestToken);
  },

  async getConversation(conversationId: string, guestToken?: string): Promise<{
    conversation: {
      id: string;
      status: 'active' | 'ended' | 'disconnected';
      matched_stage: number;
      matched_radius_label: string;
      started_at: string;
      ended_at?: string;
    } | null;
    partner: PartnerSummary | null;
    messages: {
      id: string;
      conversation_id: string;
      sender_public_id: string;
      content: string;
      created_at: string;
      client_temp_id?: string;
    }[];
  }> {
    return this.invokeEdge(
      'chat-actions',
      { action: 'get_conversation', conversationId },
      guestToken
    );
  },

  async endConversation(conversationId: string, reason: 'ended' | 'disconnected', guestToken?: string): Promise<void> {
    await this.invokeEdge(
      'chat-actions',
      { action: 'end_conversation', conversationId, reason },
      guestToken
    );
  },

  async blockUser(blockedPublicId: string, displayName: string, reason?: string, guestToken?: string): Promise<void> {
    await this.invokeEdge(
      'chat-actions',
      { action: 'block_user', blockedPublicId, displayName, reason },
      guestToken
    );
  },

  async unblockUser(blockedPublicId: string, guestToken?: string): Promise<void> {
    await this.invokeEdge(
      'chat-actions',
      { action: 'unblock_user', blockedPublicId },
      guestToken
    );
  },

  async listBlocks(guestToken?: string): Promise<BlockedUserEntry[]> {
    const res = await this.invokeEdge<{
      blocks: {
        id: string;
        blocked_public_id: string;
        blocked_display_name: string;
        reason?: string;
        created_at: string;
      }[];
    }>('chat-actions', { action: 'list_blocks' }, guestToken);
    return (res.blocks || []).map((b) => ({
      id: b.id,
      blockedPublicId: b.blocked_public_id,
      displayName: b.blocked_display_name,
      reason: b.reason,
      createdAt: b.created_at,
    }));
  },

  async convertGuestToAccount(guestToken: string): Promise<void> {
    await this.invokeEdge('chat-actions', { action: 'convert_guest' }, guestToken);
  },

  async getPlatformStats(): Promise<PlatformStats> {
    if (!supabase) throw new Error('Supabase unavailable');
    const { data, error } = await supabase.rpc('get_public_platform_stats');
    if (error || !data) {
      return {
        onlineUsers: null,
        activeConversations: null,
        countriesRepresented: null,
        isSampleData: false,
        updatedAt: new Date().toISOString(),
        note: 'Unable to fetch live metrics right now.',
      };
    }
    return {
      onlineUsers: Number(data.online_users ?? 0),
      activeConversations: Number(data.active_conversations ?? 0),
      countriesRepresented: Number(data.countries_represented ?? 0),
      isSampleData: false,
      updatedAt: String(data.updated_at || new Date().toISOString()),
    };
  },

  async getGlobeClusters(): Promise<GlobeActivityCluster[]> {
    if (!supabase) return [];
    const { data, error } = await supabase.rpc('get_public_globe_clusters');
    if (error || !Array.isArray(data)) return [];
    return data.map((row: Record<string, unknown>, i: number) => ({
      id: `cluster-${row.country_code}-${i}`,
      regionName: String(row.region_name || 'Region'),
      country: String(row.country_name || 'Global'),
      countryCode: String(row.country_code || 'WW'),
      lat: Number(row.lat ?? 0),
      lng: Number(row.lng ?? 0),
      activeUsers: Number(row.active_users ?? 0),
      activeConversations: 0,
      isSampleData: false,
    }));
  },

  async getPlatformSettings(): Promise<PlatformSettings> {
    if (!supabase) {
      return {
        radiusStages: DEFAULT_RADIUS_STAGES,
        guestSessionHours: 12,
        messagesPerMinute: 20,
        matchRequestsPerMinute: 6,
        minClusterSizeForGlobe: 3,
        turnstileEnabled: true,
      };
    }
    const { data } = await supabase.from('platform_settings').select('key, value');
    const stagesRow = data?.find((r) => r.key === 'radius_stages');
    const limitsRow = data?.find((r) => r.key === 'security_limits');
    return {
      radiusStages: Array.isArray(stagesRow?.value) ? stagesRow.value : DEFAULT_RADIUS_STAGES,
      guestSessionHours: Number(limitsRow?.value?.guestSessionHours ?? 12),
      messagesPerMinute: Number(limitsRow?.value?.messagesPerMinute ?? 20),
      matchRequestsPerMinute: Number(limitsRow?.value?.matchRequestsPerMinute ?? 6),
      minClusterSizeForGlobe: Number(limitsRow?.value?.minClusterSizeForGlobe ?? 3),
      turnstileEnabled: true,
    };
  },

  async updatePlatformSettings(next: PlatformSettings): Promise<void> {
    if (!supabase) throw new Error('Supabase unavailable');
    const { error: err1 } = await supabase
      .from('platform_settings')
      .upsert({ key: 'radius_stages', value: next.radiusStages, updated_at: new Date().toISOString() });
    const { error: err2 } = await supabase.from('platform_settings').upsert({
      key: 'security_limits',
      value: {
        guestSessionHours: next.guestSessionHours,
        messagesPerMinute: next.messagesPerMinute,
        matchRequestsPerMinute: next.matchRequestsPerMinute,
        minClusterSizeForGlobe: next.minClusterSizeForGlobe,
      },
      updated_at: new Date().toISOString(),
    });
    if (err1 || err2) throw new Error(err1?.message || err2?.message || 'Failed to update platform settings.');
  },

  async sendMessage(conversationId: string, content: string, clientTempId: string, guestToken?: string) {
    return this.invokeEdge<{
      ok: boolean;
      message?: {
        id: string;
        conversation_id: string;
        sender_public_id: string;
        content: string;
        created_at: string;
        client_temp_id?: string;
      };
      duplicate?: boolean;
    }>('send-message', { conversationId, content, clientTempId }, guestToken);
  },

  async submitReport(
    _reporterPublicId: string,
    reportedPublicId: string,
    category: ReportCategory,
    details: string,
    conversationId?: string,
    guestToken?: string
  ): Promise<void> {
    await this.invokeEdge(
      'chat-actions',
      {
        action: 'submit_report',
        reportedPublicId,
        category,
        details,
        conversationId,
      },
      guestToken
    );
  },

  async getSavedHistory(userId: string): Promise<Conversation[]> {
    if (!supabase) return [];
    const { data: myParts } = await supabase
      .from('conversation_participants')
      .select('conversation_id, conversations!inner(id, status, matched_stage, matched_radius_label, started_at, ended_at)')
      .eq('user_id', userId)
      .order('joined_at', { ascending: false })
      .limit(40);

    if (!myParts || myParts.length === 0) return [];
    const convIds = myParts.map((p) => p.conversation_id);

    const { data: otherParts } = await supabase
      .from('conversation_participants')
      .select('conversation_id, public_id, display_name, approx_region, country_code, distance_band, user_id')
      .in('conversation_id', convIds)
      .neq('user_id', userId);

    const partnerByConv = new Map<string, PartnerSummary>();
    (otherParts || []).forEach((op) => {
      partnerByConv.set(op.conversation_id, {
        publicId: op.public_id,
        displayName: op.display_name,
        approxRegion: op.approx_region,
        countryCode: op.country_code,
        distanceBand: op.distance_band,
        matchedStage: 1,
        isRegistered: Boolean(op.user_id),
      });
    });

    return myParts.map((row) => {
      const conv = row.conversations as unknown as {
        id: string;
        status: 'active' | 'ended' | 'disconnected';
        matched_stage: number;
        matched_radius_label: string;
        started_at: string;
        ended_at?: string;
      };
      const partner = partnerByConv.get(row.conversation_id) || {
        publicId: 'UNKNOWN',
        displayName: 'Former Stranger',
        approxRegion: 'Hidden',
        countryCode: 'WW',
        distanceBand: conv.matched_radius_label,
        matchedStage: conv.matched_stage,
        isRegistered: false,
      };
      return {
        id: conv.id,
        partner: { ...partner, matchedStage: conv.matched_stage },
        status: conv.status,
        startedAt: conv.started_at,
        endedAt: conv.ended_at,
        matchedRadiusLabel: conv.matched_radius_label,
        isSavedForRegisteredUser: true,
        messageCount: 0,
      };
    });
  },

  async getAdminReports(): Promise<AbuseReport[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('abuse_reports')
      .select('id, reporter_public_id, reported_public_id, conversation_id, category, details, severity, status, created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !data) throw new Error('Unauthorized or failed to load reports.');
    return data.map((r) => ({
      id: r.id,
      reporterPublicId: r.reporter_public_id,
      reportedPublicId: r.reported_public_id,
      conversationId: r.conversation_id ?? undefined,
      category: r.category,
      details: r.details,
      severity: r.severity,
      status: r.status,
      createdAt: r.created_at,
    }));
  },

  async updateAdminReportStatus(id: string, status: AbuseReport['status']): Promise<void> {
    if (!supabase) throw new Error('Supabase unavailable');
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase
      .from('abuse_reports')
      .update({
        status,
        reviewed_by: userData.user?.id ?? null,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id);
    if (error) throw new Error('Failed to update report status.');

    await supabase.from('moderation_actions').insert({
      actor_user_id: userData.user?.id ?? null,
      action: `Set report status to ${status}`,
      target_type: 'abuse_report',
      target_identifier: id,
      severity: 'info',
    });
  },

  async getModerationLogs(): Promise<ModerationLog[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('moderation_actions')
      .select('id, actor_user_id, action, target_identifier, severity, created_at')
      .order('created_at', { ascending: false })
      .limit(60);
    if (error || !data) return [];
    return data.map((l) => ({
      id: l.id,
      actor: l.actor_user_id ? `Staff (${l.actor_user_id.slice(0, 6)})` : 'System',
      action: l.action,
      target: l.target_identifier,
      createdAt: l.created_at,
      severity: l.severity as ModerationLog['severity'],
    }));
  },

  async suspendByPublicId(targetPublicId: string, reason: string, suspend = true): Promise<void> {
    await this.invokeEdge('admin-actions', {
      action: 'suspend_by_public_id',
      targetPublicId,
      reason,
      suspend,
    });
  },

  async signOutOtherSessions(): Promise<void> {
    if (!supabase) return;
    await supabase.auth.signOut({ scope: 'others' });
  },

  async deleteAccount(): Promise<void> {
    await this.invokeEdge<{ ok: boolean }>('delete-account', {});
  },
};
