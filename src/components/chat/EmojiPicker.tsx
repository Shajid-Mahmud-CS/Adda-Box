import { QUICK_EMOJIS } from '@/constants/safety';

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
}

export function EmojiPicker({ onSelect }: EmojiPickerProps) {
  return (
    <div
      className="grid grid-cols-6 gap-1 rounded-2xl glass-panel border border-white/12 p-2 shadow-2xl w-56"
      role="listbox"
      aria-label="Emoji picker"
    >
      {QUICK_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onSelect(emoji)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-lg hover:bg-white/10 transition-colors focus-ring"
          aria-label={`Insert ${emoji}`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
