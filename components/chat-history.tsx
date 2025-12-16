"use client"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  MessageSquare, 
  Plus, 
  Trash2, 
  ChevronRight,
  Clock
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface Conversation {
  id: string
  title: string
  messages: any[]
  createdAt: number
  updatedAt: number
}

interface ChatHistoryProps {
  conversations: Conversation[]
  currentConversationId: string | null
  onSelectConversation: (id: string) => void
  onDeleteConversation: (id: string) => void
  onNewConversation: () => void
  isOpen: boolean
  onToggle: () => void
}

export function ChatHistory({
  conversations,
  currentConversationId,
  onSelectConversation,
  onDeleteConversation,
  onNewConversation,
  isOpen,
  onToggle,
}: ChatHistoryProps) {
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (days === 0) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    } else if (days === 1) {
      return "Yesterday"
    } else if (days < 7) {
      return `${days} days ago`
    } else {
      return date.toLocaleDateString([], { month: "short", day: "numeric" })
    }
  }

  const getConversationTitle = (conv: Conversation) => {
    if (conv.title && conv.title !== "New Chat") return conv.title
    const firstUserMessage = conv.messages.find((m: any) => m.role === "user")
    if (firstUserMessage) {
      const preview = firstUserMessage.content.substring(0, 40)
      return preview.length < firstUserMessage.content.length ? preview + "..." : preview
    }
    return "New Chat"
  }

  return (
    <div className="relative h-full">
      <div className={cn(
        "border-r border-border/50 bg-card/50 backdrop-blur-sm transition-all duration-300 h-full",
        isOpen ? "w-64" : "w-0 overflow-hidden"
      )}>
        <div className="h-full flex flex-col">
          <div className="p-3 border-b border-border/50 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary" />
              <h3 className="font-semibold text-sm text-foreground">Chat History</h3>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggle}
              className="h-7 w-7"
            >
              <ChevronRight className={cn(
                "h-4 w-4 transition-transform",
                isOpen ? "rotate-180" : ""
              )} />
            </Button>
          </div>

          <div className="p-2 border-b border-border/50 shrink-0">
            <Button
              onClick={onNewConversation}
              className="w-full justify-start gap-2 h-9 text-sm"
              variant="outline"
            >
              <Plus className="h-4 w-4" />
              New Chat
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {conversations.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-xs">No conversations yet</p>
                <p className="text-xs mt-1">Start a new chat to begin</p>
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {conversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={cn(
                      "group relative p-2 rounded-lg cursor-pointer transition-all",
                      currentConversationId === conv.id
                        ? "bg-primary/10 border border-primary/20"
                        : "hover:bg-muted/50 border border-transparent"
                    )}
                    onClick={() => onSelectConversation(conv.id)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate mb-1">
                          {getConversationTitle(conv)}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>{formatDate(conv.updatedAt)}</span>
                          {conv.messages.length > 0 && (
                            <Badge variant="secondary" className="text-xs px-1 py-0 ml-auto">
                              {conv.messages.filter((m: any) => m.role === "user").length}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        onClick={(e) => {
                          e.stopPropagation()
                          onDeleteConversation(conv.id)
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {!isOpen && (
        <Button
          variant="outline"
          size="icon"
          onClick={onToggle}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-20 h-10 w-8 rounded-r-lg rounded-l-none border-l-0 shadow-lg bg-card/95 backdrop-blur-sm hover:bg-card transition-all"
          title="Show chat history"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      )}
    </div>
  )
}
