import { supabase } from "@/integrations/supabase/client";
import { ChatConversation } from "./types";

type ProfileRow = {
  id: string;
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
};

type MessageRow = {
  id: string;
  content: string | null;
  sender_id: string | null;
  receiver_id: string | null;
  is_read: boolean | null;
  created_at: string | null;
  deleted_at: string | null;
  attachment_url: string | null;
};

const previewText = (message: MessageRow) => {
  const text = message.content?.trim();
  if (text) return text;
  if (message.attachment_url) return "Attachment";
  return "Message";
};

const displayName = (profile?: ProfileRow) =>
  profile?.full_name?.trim() || profile?.username?.trim() || "Member";

export const conversationsService = {
  getConversations: async (): Promise<ChatConversation[]> => {
    try {
      const { data: currentUser } = await supabase.auth.getUser();
      if (!currentUser?.user) return [];

      const { data: messages, error } = await supabase
        .from("messages")
        .select("id, content, sender_id, receiver_id, is_read, created_at, deleted_at, attachment_url")
        .or(`sender_id.eq.${currentUser.user.id},receiver_id.eq.${currentUser.user.id}`)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const rows = (messages || []) as MessageRow[];
      const partnerIds = new Set<string>();
      rows.forEach((message) => {
        const partnerId =
          message.sender_id === currentUser.user.id ? message.receiver_id : message.sender_id;
        if (partnerId) partnerIds.add(partnerId);
      });

      const profilesById = new Map<string, ProfileRow>();
      if (partnerIds.size > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, username, avatar_url")
          .in("id", [...partnerIds]);
        (profiles || []).forEach((profile) => {
          profilesById.set(profile.id, profile as ProfileRow);
        });
      }

      const conversations: { [key: string]: ChatConversation } = {};

      rows.forEach((message) => {
        const isUserSender = message.sender_id === currentUser.user.id;
        const partnerId = isUserSender ? message.receiver_id : message.sender_id;
        if (!partnerId || !message.created_at) return;

        const existing = conversations[partnerId];
        if (!existing) {
          const profile = profilesById.get(partnerId);
          conversations[partnerId] = {
            id: partnerId,
            participants: [
              {
                id: partnerId,
                name: displayName(profile),
                avatar_url: profile?.avatar_url || undefined,
              },
            ],
            last_message: {
              content: previewText(message),
              sender_id: message.sender_id || "",
              created_at: message.created_at,
            },
            unread_count: !isUserSender && !message.is_read ? 1 : 0,
            updated_at: message.created_at,
          };
          return;
        }

        if (!isUserSender && !message.is_read) {
          existing.unread_count += 1;
        }
      });

      return Object.values(conversations).sort(
        (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
    } catch (error) {
      console.error("Error fetching conversations:", error);
      return [];
    }
  },

  getUnreadCount: async (): Promise<number> => {
    try {
      const { data: currentUser } = await supabase.auth.getUser();
      if (!currentUser?.user) return 0;

      const { count, error } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("receiver_id", currentUser.user.id)
        .eq("is_read", false)
        .is("deleted_at", null);

      if (error) throw error;
      return count || 0;
    } catch (error) {
      console.error("Error fetching unread count:", error);
      return 0;
    }
  },
};
