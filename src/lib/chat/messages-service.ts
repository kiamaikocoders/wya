import { supabase } from "@/integrations/supabase/client";
import { ChatMessage } from "./types";

type ProfileRow = {
  id: string;
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
};

const displayName = (profile?: ProfileRow | null) =>
  profile?.full_name?.trim() || profile?.username?.trim() || "Member";

const toParticipant = (profile?: ProfileRow | null, id?: string | null) => {
  if (!id) return undefined;
  return {
    id,
    name: displayName(profile),
    avatar_url: profile?.avatar_url || undefined,
  };
};

async function profilesById(ids: string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  const map = new Map<string, ProfileRow>();
  if (unique.length === 0) return map;
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, username, avatar_url")
    .in("id", unique);
  (data || []).forEach((profile) => map.set(profile.id, profile as ProfileRow));
  return map;
}

export const messagesService = {
  getMessages: async (partnerId: string): Promise<ChatMessage[]> => {
    try {
      const { data: currentUser } = await supabase.auth.getUser();
      if (!currentUser?.user || !partnerId) return [];

      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(
          `and(sender_id.eq.${currentUser.user.id},receiver_id.eq.${partnerId}),` +
            `and(sender_id.eq.${partnerId},receiver_id.eq.${currentUser.user.id})`
        )
        .is("deleted_at", null)
        .order("created_at", { ascending: true });

      if (error) throw error;

      const rows = data || [];
      const profiles = await profilesById(
        rows.flatMap((message) => [message.sender_id, message.receiver_id].filter(Boolean) as string[])
      );

      return rows.map((message) => ({
        id: message.id,
        content: message.content || "",
        sender_id: message.sender_id || "",
        receiver_id: message.receiver_id || "",
        is_read: Boolean(message.is_read),
        created_at: message.created_at || new Date().toISOString(),
        updated_at: message.updated_at || undefined,
        sender: toParticipant(profiles.get(message.sender_id || ""), message.sender_id),
        receiver: toParticipant(profiles.get(message.receiver_id || ""), message.receiver_id),
      }));
    } catch (error) {
      console.error("Error fetching messages:", error);
      return [];
    }
  },

  sendMessage: async (partnerId: string, content: string): Promise<ChatMessage> => {
    const { data: currentUser } = await supabase.auth.getUser();
    if (!currentUser?.user) throw new Error("User not authenticated");
    if (!partnerId) throw new Error("No conversation selected");

    const { data, error } = await supabase
      .from("messages")
      .insert({
        content,
        sender_id: currentUser.user.id,
        receiver_id: partnerId,
        is_read: false,
        message_type: "plaintext_legacy",
      })
      .select("*")
      .single();

    if (error) throw error;

    const profiles = await profilesById(
      [data.sender_id, data.receiver_id].filter(Boolean) as string[]
    );

    return {
      id: data.id,
      content: data.content || content,
      sender_id: data.sender_id || currentUser.user.id,
      receiver_id: data.receiver_id || partnerId,
      is_read: Boolean(data.is_read),
      created_at: data.created_at || new Date().toISOString(),
      updated_at: data.updated_at || undefined,
      sender: toParticipant(profiles.get(data.sender_id || ""), data.sender_id),
      receiver: toParticipant(profiles.get(data.receiver_id || ""), data.receiver_id),
    };
  },

  markAsRead: async (messageId: string): Promise<void> => {
    try {
      const { error } = await supabase.from("messages").update({ is_read: true }).eq("id", messageId);

      if (error) throw error;
    } catch (error) {
      console.error("Error marking message as read:", error);
    }
  },
};
