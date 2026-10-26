import { supabase } from "@/integrations/supabase/client";
import { ChatMessage } from "./types";

export const realtimeService = {
  subscribeToMessages: (partnerId: string, onNewMessage: (message: ChatMessage) => void) => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    void supabase.auth.getUser().then(({ data }) => {
      const userId = data.user?.id;
      if (!userId || !active) return;

      channel = supabase
        .channel(`messages:${userId}:${partnerId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `receiver_id=eq.${userId}`,
          },
          (payload) => {
            const row = payload.new as {
              id?: string;
              content?: string | null;
              sender_id?: string | null;
              receiver_id?: string | null;
              is_read?: boolean | null;
              created_at?: string | null;
            };
            if (!row.id || row.sender_id !== partnerId) return;

            onNewMessage({
              id: row.id,
              content: row.content || "",
              sender_id: row.sender_id || "",
              receiver_id: row.receiver_id || "",
              is_read: Boolean(row.is_read),
              created_at: row.created_at || new Date().toISOString(),
            });
          }
        )
        .subscribe();
    });

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  },
};
