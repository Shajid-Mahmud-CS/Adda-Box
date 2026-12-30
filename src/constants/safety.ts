import type { ReportCategory } from '@/types';

export const MAX_MESSAGE_LENGTH = 1000;
export const MESSAGES_PER_MINUTE_LIMIT = 20;
export const MATCH_REQUESTS_PER_MINUTE_LIMIT = 6;
export const GUEST_SESSION_TTL_HOURS = 12;
export const MIN_GLOBE_CLUSTER_SIZE = 3; // K-anonymity privacy threshold

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা' },
  { code: 'en-bn', label: 'English / Banglish', nativeLabel: 'English / বাংলিশ' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية' },
  { code: 'any', label: 'Any Language', nativeLabel: 'Any' },
] as const;

export const REPORT_CATEGORIES: {
  id: ReportCategory;
  label: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
}[] = [
  { id: 'harassment', label: 'Harassment or Bullying', description: 'Insults, threats, or targeted abuse.', severity: 'high' },
  { id: 'minor_safety', label: 'Minor Safety Concern', description: 'Any harmful or exploitative behavior involving minors.', severity: 'high' },
  { id: 'inappropriate_content', label: 'Inappropriate Content', description: 'Explicit, violent, or hateful messages.', severity: 'medium' },
  { id: 'scam_or_phishing', label: 'Scam or Phishing', description: 'Suspicious links, money requests, or fraud.', severity: 'high' },
  { id: 'spam', label: 'Spam or Flooding', description: 'Repetitive messages, ads, or bot behavior.', severity: 'low' },
  { id: 'impersonation', label: 'Impersonation', description: 'Pretending to be someone else or platform staff.', severity: 'medium' },
  { id: 'other', label: 'Other Safety Issue', description: 'Something else that violates community guidelines.', severity: 'low' },
];

export const QUICK_EMOJIS = [
  '👋', '😊', '😄', '🤣', '😅', '🤔', '😎', '🙌',
  '👏', '🔥', '✨', '💡', '🌟', '🌍', '🇧🇩', '☕',
  '🎧', '📚', '🎮', '⚽', '🌙', '❤️', '🙏', '👍',
];

export const GUEST_ADJECTIVES = [
  'Night', 'Quiet', 'River', 'Cloud', 'Star', 'Coastal', 'Wander', 'Echo',
  'Lunar', 'Calm', 'Silver', 'Harbor', 'Amber', 'Mist', 'Monsoon', 'Orbit',
];

export const GUEST_NOUNS = [
  'Traveler', 'Listener', 'Owl', 'Compass', 'Spark', 'Lantern', 'Drifter', 'Signal',
  'Voyager', 'Wave', 'Reader', 'Sketch', 'Breeze', 'Atlas', 'Falcon', 'Beacon',
];
