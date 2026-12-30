import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Send,
  Smile,
  Flag,
  Ban,
  RefreshCw,
  PhoneOff,
  Trash2,
  MapPin,
  Wifi,
  WifiOff,
  Clock,
  Shield,
  MessageSquare,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { ChatMessageBubble } from '@/components/chat/ChatMessageBubble';
import { EmojiPicker } from '@/components/chat/EmojiPicker';
import { ReportBlockModal } from '@/components/chat/ReportBlockModal';
import { MAX_MESSAGE_LENGTH } from '@/constants/safety';
import { countryCodeToFlag, formatDuration } from '@/lib/utils';
import { useChatStore } from '@/store/useChatStore';
import { useSessionStore } from '@/store/useSessionStore';
import { toast } from '@/components/ui/Toast';

export function ChatPage() {
  const navigate = useNavigate();
  const {
    activeConversation,
    messages,
    partnerTyping,
    connectionStatus,
    sendMessage,
    notifyTyping,
    reconnectRealtime,
    endConversation,
    startMatching,
    clearLocalMessages,
  } = useChatStore();
  const { user } = useSessionStore();
  const [browserOffline, setBrowserOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOffline = () => setBrowserOffline(true);
    const onOnline = () => {
      setBrowserOffline(false);
      reconnectRealtime();
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [reconnectRealtime]);

  const [draft, setDraft] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'end' | 'new' | null>(null);
  const [safetyModalOpen, setSafetyModalOpen] = useState(false);
  const [safetyMode, setSafetyMode] = useState<'report' | 'block'>('report');
  const [elapsedSec, setElapsedSec] = useState(0);

  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isActive = activeConversation?.status === 'active';

  // Auto-scroll to latest message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, partnerTyping]);

  // Conversation duration timer
  useEffect(() => {
    if (!activeConversation || !isActive) return;
    const startMs = new Date(activeConversation.startedAt).getTime();
    const tick = () => setElapsedSec(Math.floor((Date.now() - startMs) / 1000));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeConversation, isActive]);

  const submitDraft = async () => {
    const text = draft;
    if (!text.trim()) return;
    setDraft('');
    setEmojiOpen(false);
    const res = await sendMessage(text);
    if (!res.ok) {
      if (res.error) toast.warning(res.error);
      setDraft(text);
      return;
    }
    textareaRef.current?.focus();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitDraft();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitDraft();
    }
  };

  const requestLeave = (action: 'end' | 'new') => {
    if (isActive) {
      setPendingAction(action);
      setLeaveConfirmOpen(true);
    } else if (action === 'new') {
      startMatching();
      navigate('/matching');
    } else {
      navigate('/matching');
    }
  };

  const confirmLeave = () => {
    const act = pendingAction;
    setLeaveConfirmOpen(false);
    setPendingAction(null);
    endConversation('ended');
    if (act === 'new') {
      startMatching();
      navigate('/matching');
    }
  };

  if (!activeConversation) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16">
        <Card className="w-full text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 border border-cyan-400/20">
            <MessageSquare className="h-6 w-6 text-cyan-300" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">No Active Conversation</h1>
          <p className="text-sm text-slate-400">
            Start a new location-aware match to connect with a stranger nearby or anywhere in the world.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
            <Button onClick={() => navigate('/matching')}>Find a Stranger</Button>
            <Link to="/globe">
              <Button variant="secondary" className="w-full sm:w-auto">Explore Globe</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const { partner } = activeConversation;

  return (
    <div className="mx-auto flex h-[calc(100vh-4.1rem)] max-w-5xl flex-col px-2 py-3 sm:px-4 sm:py-4">
      <div className="flex flex-1 flex-col overflow-hidden rounded-2xl glass-panel border border-white/[0.09]">
        {/* CHAT HEADER */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-midnight-900/70 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/25 to-indigo-400/25 border border-cyan-300/25 text-base">
              {countryCodeToFlag(partner.countryCode)}
              <span
                className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-midnight-900 ${
                  isActive && connectionStatus === 'connected' ? 'bg-emerald-400' : 'bg-slate-500'
                }`}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate font-display text-sm sm:text-base font-semibold text-white">
                  {partner.displayName}
                </h1>
                {partner.isDemoBot && (
                  <Badge variant="amber" className="hidden sm:inline-flex text-[10px] py-0">
                    Demo Partner
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-cyan-300" />
                  {partner.distanceBand}
                </span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <Clock className="h-3 w-3" />
                  {formatDuration(elapsedSec)}
                </span>
                <span className="inline-flex items-center gap-1">
                  {connectionStatus === 'connected' && isActive ? (
                    <><Wifi className="h-3 w-3 text-emerald-300" /> Connected</>
                  ) : (
                    <><WifiOff className="h-3 w-3 text-rose-300" /> {isActive ? connectionStatus : 'Ended'}</>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              title="Clear local messages"
              aria-label="Clear local messages"
              onClick={() => {
                clearLocalMessages();
                toast.info('Chat cleared locally');
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Report stranger"
              aria-label="Report stranger"
              onClick={() => {
                setSafetyMode('report');
                setSafetyModalOpen(true);
              }}
            >
              <Flag className="h-4 w-4 text-rose-300" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Block stranger"
              aria-label="Block stranger"
              onClick={() => {
                setSafetyMode('block');
                setSafetyModalOpen(true);
              }}
            >
              <Ban className="h-4 w-4 text-amber-300" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => requestLeave('new')}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Stranger</span>
            </Button>
            {isActive && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => requestLeave('end')}
              >
                <PhoneOff className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">End</span>
              </Button>
            )}
          </div>
        </header>

        {/* EPHEMERAL PRIVACY NOTICE */}
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.04] bg-midnight-950/40 px-4 py-1.5 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5 truncate">
            <Shield className="h-3 w-3 text-teal-300 shrink-0" />
            {user
              ? 'Registered account: conversation metadata saved to your history when ended.'
              : 'Guest mode: this conversation is ephemeral and not saved permanently.'}
          </span>
          <span className="font-mono shrink-0 text-slate-500">ID: {partner.publicId}</span>
        </div>

        {(browserOffline || connectionStatus === 'reconnecting') && isActive && (
          <div className="flex items-center justify-between gap-3 border-b border-amber-400/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-100">
            <span className="inline-flex items-center gap-2">
              <WifiOff className="h-3.5 w-3.5 text-amber-300" />
              {browserOffline
                ? 'You appear to be offline. Messages will resume once connected.'
                : 'Realtime connection interrupted. Attempting to reconnect...'}
            </span>
            <button
              type="button"
              onClick={reconnectRealtime}
              className="font-semibold text-amber-200 underline hover:text-white shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* MESSAGES AREA */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3" aria-live="polite">
          {messages.map((msg) => (
            <ChatMessageBubble
              key={msg.id}
              message={msg}
              partnerName={partner.displayName}
            />
          ))}

          {/* Typing Indicator */}
          <AnimatePresence>
            {partnerTyping && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 text-xs text-slate-400"
              >
                <div className="inline-flex items-center gap-1 rounded-2xl rounded-bl-md bg-midnight-800/90 border border-white/[0.08] px-3.5 py-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-bounce" />
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-bounce" style={{ animationDelay: '0.15s' }} />
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-bounce" style={{ animationDelay: '0.3s' }} />
                </div>
                <span>{partner.displayName} is typing...</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div ref={endRef} />
        </div>

        {/* COMPOSER */}
        <footer className="relative border-t border-white/[0.07] bg-midnight-900/75 p-3">
          {emojiOpen && (
            <div className="absolute bottom-[calc(100%+8px)] left-3 z-20">
              <EmojiPicker
                onSelect={(emoji) => {
                  setDraft((d) => (d + emoji).slice(0, MAX_MESSAGE_LENGTH));
                  textareaRef.current?.focus();
                }}
              />
            </div>
          )}

          {isActive ? (
            <form onSubmit={handleSubmit} className="flex items-end gap-2">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Toggle emoji picker"
                onClick={() => setEmojiOpen((o) => !o)}
              >
                <Smile className="h-5 w-5 text-slate-300" />
              </Button>

              <div className="relative flex-1">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value.slice(0, MAX_MESSAGE_LENGTH));
                    if (e.target.value.trim()) notifyTyping();
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message… (Enter to send, Shift+Enter for new line)"
                  className="max-h-28 min-h-[42px] w-full resize-none rounded-xl border border-white/10 bg-midnight-950/75 px-3.5 py-2.5 pr-16 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
                />
                <span className="pointer-events-none absolute bottom-2 right-3 font-mono text-[10px] text-slate-500">
                  {draft.length}/{MAX_MESSAGE_LENGTH}
                </span>
              </div>

              <Button type="submit" size="icon" aria-label="Send message" disabled={!draft.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-1 px-2">
              <p className="text-sm text-slate-400">
                This conversation has ended. Ready to meet someone new?
              </p>
              <Button onClick={() => requestLeave('new')}>
                <RefreshCw className="h-4 w-4" />
                Find New Stranger
              </Button>
            </div>
          )}
        </footer>
      </div>

      {/* Confirm leave modal */}
      <Modal
        open={leaveConfirmOpen}
        onClose={() => setLeaveConfirmOpen(false)}
        title={pendingAction === 'new' ? 'Match with a new stranger?' : 'End this conversation?'}
        description={
          user
            ? 'This conversation will be moved to your registered chat history.'
            : 'Because you are chatting as a guest, this conversation will not be saved.'
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setLeaveConfirmOpen(false)}>
            Stay in Chat
          </Button>
          <Button variant="danger" onClick={confirmLeave}>
            {pendingAction === 'new' ? 'Leave & Rematch' : 'End Conversation'}
          </Button>
        </div>
      </Modal>

      {/* Report / Block modal */}
      <ReportBlockModal
        open={safetyModalOpen}
        onClose={() => setSafetyModalOpen(false)}
        partner={partner}
        conversationId={activeConversation.id}
        initialMode={safetyMode}
        onBlockedOrReported={() => endConversation('ended')}
      />
    </div>
  );
}
