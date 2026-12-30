import { Link } from 'react-router-dom';
import { History, MessageSquare, Trash2, MapPin } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useSessionStore } from '@/store/useSessionStore';
import { countryCodeToFlag, formatRelativeDate } from '@/lib/utils';
import { toast } from '@/components/ui/Toast';

export function HistoryPage() {
  const { savedHistory, removeHistoryItem } = useSessionStore();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-medium uppercase tracking-wider mb-1">
            <History className="h-3.5 w-3.5" /> Registered Account Feature
          </div>
          <h1 className="font-display text-3xl font-bold text-white">Chat History</h1>
          <p className="text-sm text-slate-400 mt-1">
            Only conversations completed while signed in appear here. Guest conversations are never saved permanently by default.
          </p>
        </div>
        <Link to="/matching">
          <Button>Start New Chat</Button>
        </Link>
      </div>

      {savedHistory.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04] border border-white/[0.08]">
            <MessageSquare className="h-5 w-5 text-slate-400" />
          </div>
          <h2 className="font-display text-lg font-semibold text-white">No saved conversations yet</h2>
          <p className="text-sm text-slate-400 max-w-sm mx-auto">
            When you end a conversation while signed into your account, a summary appears here so you can track past encounters.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {savedHistory.map((conv) => (
            <Card key={conv.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base">{countryCodeToFlag(conv.partner.countryCode)}</span>
                  <h3 className="font-display font-semibold text-white">{conv.partner.displayName}</h3>
                  <Badge variant="cyan">{conv.partner.distanceBand}</Badge>
                  {conv.partner.isDemoBot && <Badge variant="amber">Demo</Badge>}
                </div>
                {conv.lastMessagePreview && (
                  <p className="text-sm text-slate-400 truncate max-w-xl">{conv.lastMessagePreview}</p>
                )}
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-mono">
                  <span>{formatRelativeDate(conv.startedAt)}</span>
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> Stage radius: {conv.matchedRadiusLabel}</span>
                  <span>{conv.messageCount} messages</span>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  removeHistoryItem(conv.id);
                  toast.info('Removed from history');
                }}
              >
                <Trash2 className="h-4 w-4 text-rose-300" /> Remove
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
