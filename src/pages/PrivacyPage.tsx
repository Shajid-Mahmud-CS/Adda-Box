import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { motion } from 'framer-motion';

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-6">

      {/* HEADER */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, ease: 'easeInOut' }}
        className="space-y-6"
      >
        <Badge variant="cyan">Legal &amp; Privacy</Badge>

        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-100">
          Privacy Policy
        </h1>

        <p className="text-xs font-mono text-slate-500">
          Last updated: December 2026
        </p>
      </motion.div>

      {/* PRIVACY CONTENT */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, delay: 0.2, ease: 'easeInOut' }}
      >
        <Card className="space-y-6 text-sm leading-relaxed text-slate-300">

          {[
            {
              title: '1. Anonymous Access & Data Collection',
              content: (
                <p>
                  ADDA BOX BD allows users to start conversations anonymously without creating an account. Guest users receive a randomly generated STR identifier and a temporary session token issued by our server. Session tokens are stored as SHA-256 hashes on the backend. Users can optionally register using an email and password to access additional features, including persistent chat history. Registered profiles may contain information such as display name, bio, and preferences.
                </p>
              ),
            },
            {
              title: '2. Location Privacy & Nearby Matching',
              content: (
                <p>
                  Location access is optional and requested only after user permission. Users can also manually select their city instead of sharing browser location. For location-based matching, coordinates are coarsened to approximately 10 km precision and stored in the private <code className="font-mono text-xs text-cyan-200">user_locations</code> table, protected by PostgreSQL Row Level Security (RLS). Our PostGIS-based matching system gradually expands the search radius when nearby users are unavailable. Other users do not receive your exact GPS coordinates.
                </p>
              ),
            },
            {
              title: '3. Chat Messages & Conversation Retention',
              content: (
                <p>
                  ADDA BOX BD supports real-time conversations between matched strangers. Guest conversations are designed to be temporary and are scheduled for automatic deletion after their expiration period. Registered users can access their chat history across sessions. Conversation data is retained according to the applicable retention policy and may be removed when the associated account or conversation data is deleted.
                </p>
              ),
            },
            {
              title: '4. Account Control & Data Deletion',
              content: (
                <p>
                  Creating an account is optional. Guest users can use the platform without providing an email address or password. Users can optionally convert their guest experience into a registered account to access additional features. Registered users can permanently delete their accounts through the Profile page. Account deletion is designed to remove associated profile information, preferences, locations, blocks, and other linked records, subject to applicable retention requirements.
                </p>
              ),
            },
            {
              title: '5. Aggregated Globe Metrics & Public Visibility',
              content: (
                <p>
                  The ADDA BOX BD interactive globe displays aggregated activity across different geographical regions. Individual user locations are not displayed as public GPS markers. Regions containing fewer than 3 active participants are hidden using a configurable k-anonymity threshold. This helps prevent individual users from being identified through small geographical activity groups.
                </p>
              ),
            },
          ].map((section, index) => (
            <motion.section
              key={section.title}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                duration: 0.9,
                delay: 0.35 + index * 0.16,
                ease: 'easeInOut',
              }}
              className="space-y-2 text-justify px-5"
            >
              <h2 className="font-display text-lg font-semibold text-white">
                {section.title}
              </h2>

              {section.content}
            </motion.section>
          ))}

        </Card>
      </motion.div>

    </div>
  );
}
