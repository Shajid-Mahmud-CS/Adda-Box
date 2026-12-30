import { useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check, Shield } from 'lucide-react';
import type { ChatMessage } from '@/types';
import { cn, formatTimeShort } from '@/lib/utils';

interface ChatMessageBubbleProps {
  message: ChatMessage;
  partnerName?: string;
}

export function ChatMessageBubble({ message, partnerName }: ChatMessageBubbleProps) {
  const [copied, setCopied] = useState(false);

  if (message.senderType === 'system') {
    return (
      <div className="my-3 flex justify-center px-2">
        <div className="inline-flex max-w-lg items-center gap-2 rounded-full border border-white/[0.08] bg-midnight-800/70 px-3.5 py-1.5 text-center text-xs text-slate-400">
          <Shield className="h-3.5 w-3.5 text-cyan-300/80 shrink-0" />
          <span>{message.content}</span>
        </div>
      </div>
    );
  }

  const isSelf = message.senderType === 'self';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={cn('group flex flex-col gap-1', isSelf ? 'items-end' : 'items-start')}
    >
      {!isSelf && partnerName && (
        <span className="px-1 text-[11px] font-medium text-slate-400">{partnerName}</span>
      )}

      <div className={cn('flex items-end gap-1.5 max-w-[85%] sm:max-w-[72%]', isSelf && 'flex-row-reverse')}>
        <div
          className={cn(
            'rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm',
            isSelf
              ? 'bg-gradient-to-br from-cyan-400 to-teal-300 text-midnight-950 rounded-br-md font-medium'
              : 'bg-midnight-800/90 text-slate-100 border border-white/[0.08] rounded-bl-md'
          )}
        >
          {message.content}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy message"
          className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity rounded-lg p-1 text-slate-500 hover:bg-white/[0.06] hover:text-slate-200"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      </div>

      <span className="px-1 font-mono text-[10px] text-slate-500">
        {formatTimeShort(message.createdAt)}
        {isSelf && message.status === 'sending' && ' · Sending...'}
        {isSelf && message.status === 'failed' && ' · Failed'}
      </span>
    </motion.div>
  );
}
