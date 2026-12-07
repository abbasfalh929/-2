import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { MessageSquare, Send, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type { DirectMessage, UserProfile } from '../types/gallery';

export interface ChatTarget {
  id: string;
  name: string;
}

interface DirectMessageDrawerProps {
  isOpen: boolean;
  initialTarget: ChatTarget | null;
  onClose: () => void;
  onUnreadCountChange?: (count: number) => void;
}

export function DirectMessageDrawer({
  isOpen,
  initialTarget,
  onClose,
  onUnreadCountChange,
}: DirectMessageDrawerProps) {
  const { user, profile, isBanned } = useAuth();
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [directoryUsers, setDirectoryUsers] = useState<UserProfile[]>([]);
  const [selectedPeer, setSelectedPeer] = useState<ChatTarget | null>(initialTarget);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && initialTarget) {
      setSelectedPeer(initialTarget);
    }
  }, [isOpen, initialTarget]);

  const loadMessages = useCallback(async () => {
    if (!supabase || !user || isBanned) return;
    setLoading(true);
    setErrorMsg(null);
    const { data, error } = await supabase
      .from('direct_messages')
      .select('id, sender_id, receiver_id, sender_name, receiver_name, body, is_read, created_at')
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order('created_at', { ascending: true });

    if (error) {
      setErrorMsg('تعذّر تحميل المحادثات المباشرة.');
    } else if (data) {
      setMessages(data as DirectMessage[]);
      const unread = (data as DirectMessage[]).filter(
        (m) => m.receiver_id === user.id && m.is_read === false
      ).length;
      onUnreadCountChange?.(unread);
    }
    setLoading(false);
  }, [user, isBanned, onUnreadCountChange]);

  const loadDirectory = useCallback(async () => {
    if (!supabase || !user || isBanned) return;
    const { data } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, status, avatar_url')
      .neq('id', user.id)
      .neq('status', 'banned')
      .order('full_name', { ascending: true })
      .limit(30);

    if (data) {
      setDirectoryUsers(data as UserProfile[]);
    }
  }, [user, isBanned]);

  // Fetch initial messages + subscribe to Realtime inserts for this user
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user || isBanned) {
      setMessages([]);
      onUnreadCountChange?.(0);
      return;
    }

    void loadMessages();
    if (isOpen) {
      void loadDirectory();
    }

    const channel = supabase
      .channel(`dm-user-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages',
        },
        (payload) => {
          const incoming = payload.new as DirectMessage;
          if (incoming.sender_id !== user.id && incoming.receiver_id !== user.id) {
            return;
          }
          setMessages((prev) => {
            // Idempotent duplicate guard
            if (prev.some((m) => m.id === incoming.id)) return prev;
            const next = [...prev, incoming];
            const unread = next.filter(
              (m) => m.receiver_id === user.id && m.is_read === false
            ).length;
            onUnreadCountChange?.(unread);
            return next;
          });
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [user, isBanned, isOpen, loadMessages, loadDirectory, onUnreadCountChange]);

  // Mark messages from active peer as read
  useEffect(() => {
    if (!isOpen || !supabase || !user || !selectedPeer) return;
    const unreadFromPeer = messages.filter(
      (m) => m.sender_id === selectedPeer.id && m.receiver_id === user.id && m.is_read === false
    );
    if (unreadFromPeer.length === 0) return;

    const ids = unreadFromPeer.map((m) => m.id);
    void supabase
      .from('direct_messages')
      .update({ is_read: true })
      .in('id', ids)
      .then(() => {
        setMessages((prev) => {
          const next = prev.map((m) => (ids.includes(m.id) ? { ...m, is_read: true } : m));
          const unread = next.filter(
            (m) => m.receiver_id === user.id && m.is_read === false
          ).length;
          onUnreadCountChange?.(unread);
          return next;
        });
      });
  }, [isOpen, selectedPeer, messages, user, onUnreadCountChange]);

  // Scroll chat to newest message
  useEffect(() => {
    if (isOpen && selectedPeer) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, selectedPeer, messages.length]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  // Build unique conversation threads sorted by latest timestamp
  const threads = useMemo(() => {
    if (!user) return [];
    const map = new Map<
      string,
      { peer: ChatTarget; lastMessage: DirectMessage; unreadCount: number }
    >();

    for (const msg of messages) {
      const isOutgoing = msg.sender_id === user.id;
      const peerId = isOutgoing ? msg.receiver_id : msg.sender_id;
      const peerName = isOutgoing
        ? msg.receiver_name || 'مصور الأرشيف'
        : msg.sender_name || 'عضو الأرشيف';

      const prev = map.get(peerId);
      const unreadInc = !isOutgoing && msg.is_read === false ? 1 : 0;

      if (!prev) {
        map.set(peerId, {
          peer: { id: peerId, name: peerName },
          lastMessage: msg,
          unreadCount: unreadInc,
        });
      } else {
        map.set(peerId, {
          peer: prev.peer,
          lastMessage:
            msg.created_at >= prev.lastMessage.created_at ? msg : prev.lastMessage,
          unreadCount: prev.unreadCount + unreadInc,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      b.lastMessage.created_at.localeCompare(a.lastMessage.created_at)
    );
  }, [messages, user]);

  const activeThreadMessages = useMemo(() => {
    if (!user || !selectedPeer) return [];
    return messages.filter(
      (m) =>
        (m.sender_id === user.id && m.receiver_id === selectedPeer.id) ||
        (m.sender_id === selectedPeer.id && m.receiver_id === user.id)
    );
  }, [messages, user, selectedPeer]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || isBanned || !selectedPeer) return;
    const text = draft.trim();
    if (!text) return;

    setSending(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase
        .from('direct_messages')
        .insert({
          sender_id: user.id,
          receiver_id: selectedPeer.id,
          sender_name: profile?.full_name || user.email?.split('@')[0] || 'عضو',
          receiver_name: selectedPeer.name,
          body: text,
          is_read: false,
        })
        .select('id, sender_id, receiver_id, sender_name, receiver_name, body, is_read, created_at')
        .single();

      if (error) {
        setErrorMsg('تعذّر إرسال الرسالة. يرجى المحاولة لاحقاً.');
      } else if (data) {
        const sentMsg = data as DirectMessage;
        setMessages((prev) => (prev.some((m) => m.id === sentMsg.id) ? prev : [...prev, sentMsg]));
        setDraft('');
      }
    } finally {
      setSending(false);
    }
  };

  if (!isOpen || !user || isBanned) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الرسائل المباشرة وصندوق الوارد"
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-3xl flex-col bg-white text-slate-900 shadow-2xl dark:border-r dark:border-slate-800 dark:bg-[#0E1620] dark:text-slate-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="h-5 w-5 text-emerald-800 dark:text-amber-300" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-950 dark:text-white">
                صندوق الرسائل والمراسلة المباشرة
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تواصل مباشر وخاص مع مصوري وأعضاء الأرشيف
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق صندوق الرسائل"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body: Split Inbox + Active Conversation */}
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[260px_1fr]">
          {/* Threads & Photographers List */}
          <aside className="flex flex-col overflow-y-auto border-b border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#0B1117]/80 md:border-b-0 md:border-l">
            <div className="border-b border-slate-200/80 px-4 py-2.5 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
              المحادثات الأخيرة ({threads.length})
            </div>

            {loading ? (
              <p className="p-4 text-xs text-slate-500 dark:text-slate-400">جارٍ تحميل الرسائل...</p>
            ) : threads.length === 0 ? (
              <p className="p-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                لا توجد محادثات بعد. اختر مصوراً من القائمة أدناه أو من بطاقة أي صورة لبدء المراسلة.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                {threads.map(({ peer, lastMessage, unreadCount }) => {
                  const isActive = selectedPeer?.id === peer.id;
                  return (
                    <li key={peer.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedPeer(peer)}
                        className={`flex w-full items-start justify-between gap-2 px-4 py-3 text-right transition-colors ${
                          isActive
                            ? 'bg-emerald-800/10 text-emerald-950 dark:bg-amber-400/10 dark:text-amber-200'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {peer.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {lastMessage.body}
                          </p>
                        </div>
                        {unreadCount > 0 && (
                          <span className="mt-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-800 px-1.5 font-mono text-[11px] font-bold text-white dark:bg-amber-500 dark:text-slate-950">
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Quick Member Directory to Start a New Chat */}
            {directoryUsers.length > 0 && (
              <div className="mt-auto border-t border-slate-200 dark:border-slate-800">
                <div className="px-4 py-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  بدء محادثة جديدة
                </div>
                <div className="max-h-40 overflow-y-auto px-2 pb-2">
                  {directoryUsers.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() =>
                        setSelectedPeer({ id: member.id, name: member.full_name || member.email })
                      }
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-right text-xs text-slate-700 transition-colors hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <UserIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="truncate">{member.full_name || member.email}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* Active Chat Stream */}
          <div className="flex min-h-0 flex-1 flex-col">
            {selectedPeer ? (
              <>
                <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {selectedPeer.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      مراسلة مباشرة ومشفّرة عبر الأرشيف
                    </p>
                  </div>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {activeThreadMessages.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                      ابدأ المحادثة مع {selectedPeer.name} بكتابة رسالتك الأولى أدناه.
                    </div>
                  ) : (
                    activeThreadMessages.map((msg) => {
                      const isMine = msg.sender_id === user.id;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-start' : 'items-end'}`}
                        >
                          <div
                            className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                              isMine
                                ? 'bg-emerald-800 text-white dark:bg-amber-500 dark:text-slate-950'
                                : 'border border-slate-200 bg-slate-100 text-slate-900 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                          </div>
                          <span className="mt-1 px-1 font-mono text-[10px] text-slate-400 tabular-nums">
                            {new Date(msg.created_at).toLocaleTimeString('ar-IQ', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={scrollEndRef} />
                </div>

                {errorMsg && (
                  <p className="px-4 pb-2 text-xs font-medium text-red-600 dark:text-red-400">
                    {errorMsg}
                  </p>
                )}

                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`اكتب رسالة إلى ${selectedPeer.name}...`}
                    maxLength={1000}
                    className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    aria-label="إرسال الرسالة"
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 disabled:opacity-50 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>إرسال</span>
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <MessageSquare className="h-9 w-9 text-slate-300 dark:text-slate-700" aria-hidden="true" />
                <p className="mt-3 font-display text-sm font-bold text-slate-700 dark:text-slate-200">
                  اختر محادثة لعرض الرسائل
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                  يمكنك أيضاً الضغط على زر «مراسلة مباشرة» بجانب اسم أي مصوّر للتواصل معه فوراً.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
