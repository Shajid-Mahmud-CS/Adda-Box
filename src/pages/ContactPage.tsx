import { useState, type FormEvent } from 'react';
import { Mail, Send, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { contactSchema } from '@/lib/validation';
import { toast } from '@/components/ui/Toast';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = contactSchema.safeParse({ name, email, subject, message });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your message.');
      return;
    }
    setSent(true);
    toast.success('Message recorded locally', 'Connect an email webhook or Supabase function in production to deliver emails.');
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8 space-y-6">
      <div className="space-y-2 text-center">
        <Badge variant="cyan"><Mail className="h-3.5 w-3.5" /> Contact</Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Get in Touch</h1>
        <p className="text-sm text-slate-400">
          Questions about privacy, safety, bugs, or feedback for Two Strangers BD? Send a note below.
        </p>
      </div>

      <Card>
        {sent ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="h-10 w-10 text-emerald-300 mx-auto" />
            <h2 className="font-display text-xl font-semibold text-white">Thank you for reaching out!</h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Your message was validated locally. In production, wire this form to a Supabase Edge Function (e.g., Resend free tier) to forward messages to your inbox.
            </p>
            <Button variant="secondary" onClick={() => { setSent(false); setMessage(''); }}>
              Send another note
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <Input label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} required />
            <Textarea label="Message" value={message} onChange={(e) => setMessage(e.target.value)} required />
            {error && <p className="text-xs text-rose-300">{error}</p>}
            <Button type="submit" className="w-full" size="lg">
              <Send className="h-4 w-4" /> Send Message
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
