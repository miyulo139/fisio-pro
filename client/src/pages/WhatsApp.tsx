import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { MessageCircle, Send, User, Phone, Clock, ArrowLeft } from "lucide-react";
import type { WhatsappConversation, WhatsappMessage } from "@shared/schema";

function formatTime(dateStr: string | Date | null) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleString("es-PE", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Lima",
  });
}

function intentLabel(intent: string | null) {
  const labels: Record<string, { text: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
    schedule: { text: "Agendar", variant: "default" },
    reschedule: { text: "Reagendar", variant: "secondary" },
    cancel: { text: "Cancelar", variant: "destructive" },
    payment: { text: "Pago", variant: "outline" },
    faq: { text: "Pregunta", variant: "secondary" },
    greeting: { text: "Saludo", variant: "outline" },
    unknown: { text: "Sin clasificar", variant: "outline" },
  };
  if (!intent) return null;
  return labels[intent] || { text: intent, variant: "outline" as const };
}

function ConversationList({
  conversations,
  selectedId,
  onSelect,
}: {
  conversations: WhatsappConversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-1">
      {conversations.map((conv) => {
        const intent = intentLabel(conv.intent);
        return (
          <div
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            className={`p-3 rounded-lg cursor-pointer border transition-colors ${
              selectedId === conv.id ? "bg-primary/10 border-primary/30" : "hover-elevate border-transparent"
            }`}
            data-testid={`conversation-item-${conv.id}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="p-1.5 rounded-full bg-green-100 dark:bg-green-900/30 shrink-0">
                  <User className="h-4 w-4 text-green-600 dark:text-green-400" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm truncate" data-testid={`text-conv-name-${conv.id}`}>
                    {conv.patientName || conv.whatsappNumber.replace("whatsapp:", "")}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{conv.lastMessage}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className="text-xs text-muted-foreground">{formatTime(conv.lastMessageAt)}</span>
                {intent && <Badge variant={intent.variant} className="text-xs">{intent.text}</Badge>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MessageView({
  conversationId,
  conversation,
  onBack,
}: {
  conversationId: string;
  conversation: WhatsappConversation;
  onBack: () => void;
}) {
  const { toast } = useToast();
  const [newMessage, setNewMessage] = useState("");

  const { data: messages = [] } = useQuery<WhatsappMessage[]>({
    queryKey: ["/api/whatsapp/conversations", conversationId, "messages"],
    refetchInterval: 5000,
  });

  const sendMutation = useMutation({
    mutationFn: (message: string) =>
      apiRequest("POST", "/api/whatsapp/send", { conversationId, message }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp/conversations", conversationId, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp/conversations"] });
      setNewMessage("");
    },
    onError: () => {
      toast({ title: "Error al enviar mensaje", variant: "destructive" });
    },
  });

  function handleSend() {
    if (!newMessage.trim()) return;
    sendMutation.mutate(newMessage.trim());
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 p-4 border-b">
        <Button size="icon" variant="ghost" onClick={onBack} className="md:hidden" data-testid="button-back-messages">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="p-2 rounded-full bg-green-100 dark:bg-green-900/30">
          <User className="h-5 w-5 text-green-600 dark:text-green-400" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold" data-testid="text-chat-name">
            {conversation.patientName || conversation.whatsappNumber.replace("whatsapp:", "")}
          </p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Phone className="h-3 w-3" />
            <span>{conversation.whatsappNumber.replace("whatsapp:", "")}</span>
            {conversation.intent && (
              <>
                <span>|</span>
                <span>Intención: {intentLabel(conversation.intent)?.text}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <p>No hay mensajes</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.direction === "outbound" ? "justify-end" : "justify-start"}`}
              data-testid={`message-${msg.id}`}
            >
              <div
                className={`max-w-[75%] rounded-lg px-4 py-2 ${
                  msg.direction === "outbound"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                {msg.mediaType && (
                  <Badge variant="outline" className="mt-1 text-xs">
                    {msg.mediaType === "image" ? "Imagen adjunta" : msg.mediaType === "audio" ? "Audio" : "Archivo"}
                  </Badge>
                )}
                <p className={`text-xs mt-1 ${msg.direction === "outbound" ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                  {formatTime(msg.createdAt)}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            placeholder="Escribe un mensaje..."
            data-testid="input-whatsapp-message"
          />
          <Button
            onClick={handleSend}
            disabled={sendMutation.isPending || !newMessage.trim()}
            data-testid="button-send-message"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function WhatsApp() {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

  const { data: conversations = [], isLoading } = useQuery<WhatsappConversation[]>({
    queryKey: ["/api/whatsapp/conversations"],
    refetchInterval: 10000,
  });

  const selectedConversation = conversations.find((c) => c.id === selectedConversationId);

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="mb-6">
        <h1 className="text-4xl font-bold" data-testid="text-whatsapp-title">WhatsApp</h1>
        <p className="text-muted-foreground mt-1">Conversaciones del chatbot con pacientes</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center flex-1">
          <p className="text-muted-foreground">Cargando conversaciones...</p>
        </div>
      ) : conversations.length === 0 ? (
        <div className="flex items-center justify-center flex-1">
          <div className="text-center">
            <MessageCircle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Sin conversaciones</h2>
            <p className="text-muted-foreground max-w-md">
              Las conversaciones aparecerán aquí cuando los pacientes envíen mensajes por WhatsApp
            </p>
          </div>
        </div>
      ) : (
        <Card className="flex-1 overflow-hidden">
          <div className="flex h-full">
            <div className={`w-full md:w-80 lg:w-96 border-r overflow-y-auto ${selectedConversationId ? "hidden md:block" : ""}`}>
              <div className="p-4 border-b">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-green-500" />
                  <h2 className="font-semibold">Conversaciones ({conversations.length})</h2>
                </div>
              </div>
              <div className="p-2">
                <ConversationList
                  conversations={conversations}
                  selectedId={selectedConversationId}
                  onSelect={setSelectedConversationId}
                />
              </div>
            </div>

            <div className={`flex-1 min-w-0 ${!selectedConversationId ? "hidden md:flex" : "flex"} flex-col`}>
              {selectedConversation ? (
                <MessageView
                  conversationId={selectedConversationId!}
                  conversation={selectedConversation}
                  onBack={() => setSelectedConversationId(null)}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>Selecciona una conversación</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
