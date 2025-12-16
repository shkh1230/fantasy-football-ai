"use client"

import { useState, useEffect } from "react"
import type React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Send, Settings, Trophy, ArrowRightLeft, Users, Target, TrendingUp, BarChart3, Zap, Shield, Scale, Coffee, MessageSquare } from "lucide-react"
import { AnalysisPanel } from "./analysis-panel"
import { PersonalitySelector } from "./personality-selector"
import { TradeAnalyzer } from "./trade-analyzer"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { PlayerAutocomplete } from "./player-autocomplete"
import { ChatHistory, type Conversation } from "./chat-history"

interface Message {
  id: string
  content: string
  role: "user" | "assistant"
  timestamp: Date
}

interface Player {
  player_id: string
  full_name: string
  position: string
  team: string
  status: string
  injury_status?: string
  injury_body_part?: string
}

const personalities = [
  {
    id: "aggressive",
    name: "Aggressive",
    icon: Zap,
    description: "Bold moves, high-risk/high-reward",
    color: "text-red-500",
    bgColor: "bg-red-50 dark:bg-red-950/20",
    borderColor: "border-red-200 dark:border-red-800"
  },
  {
    id: "conservative",
    name: "Conservative", 
    icon: Shield,
    description: "Steady, consistent approach",
    color: "text-blue-500",
    bgColor: "bg-blue-50 dark:bg-blue-950/20",
    borderColor: "border-blue-200 dark:border-blue-800"
  },
  {
    id: "analytical",
    name: "Analytical",
    icon: BarChart3,
    description: "Data-driven insights",
    color: "text-purple-500",
    bgColor: "bg-purple-50 dark:bg-purple-950/20", 
    borderColor: "border-purple-200 dark:border-purple-800"
  },
  {
    id: "balanced",
    name: "Balanced",
    icon: Scale,
    description: "Perfect mix of risk and reward",
    color: "text-green-500",
    bgColor: "bg-green-50 dark:bg-green-950/20",
    borderColor: "border-green-200 dark:border-green-800"
  },
  {
    id: "casual",
    name: "Casual",
    icon: Coffee,
    description: "Laid-back, fun approach",
    color: "text-orange-500",
    bgColor: "bg-orange-50 dark:bg-orange-950/20",
    borderColor: "border-orange-200 dark:border-orange-800"
  }
]

const quickActions = [
  { id: "team", label: "Analyze Team", icon: Users, description: "Get insights on your players" },
  { id: "trades", label: "Trade Ideas", icon: ArrowRightLeft, description: "Find trade opportunities" },
  { id: "waiver", label: "Waiver Wire", icon: Target, description: "Top available pickups" },
  { id: "lineup", label: "Optimize Lineup", icon: BarChart3, description: "Set your best lineup" }
]

export function ChatInterface() {
  const [assistantName, setAssistantName] = useState("Coach")
  const [personalityType, setPersonalityType] = useState("balanced")
  const [activePanel, setActivePanel] = useState<"team" | "trades" | "waiver" | "lineup" | null>(null)
  const [showTradeAnalyzer, setShowTradeAnalyzer] = useState(false)
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showChatHistory, setShowChatHistory] = useState(true)

  // Conversation management
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])

  // Load conversations from localStorage on mount
  useEffect(() => {
    const initializeConversations = () => {
      try {
        const stored = localStorage.getItem("ffai_conversations")
        if (stored) {
          const parsed = JSON.parse(stored)
          // Convert timestamp strings back to Date objects
          const conversationsWithDates = parsed.map((conv: Conversation) => ({
            ...conv,
            messages: conv.messages.map((msg: any) => ({
              ...msg,
              timestamp: new Date(msg.timestamp),
            })),
          }))
          setConversations(conversationsWithDates)
          
          // Load most recent conversation or create new one
          if (conversationsWithDates.length > 0) {
            const sorted = [...conversationsWithDates].sort((a, b) => b.updatedAt - a.updatedAt)
            const latest = sorted[0]
            setCurrentConversationId(latest.id)
            setMessages(latest.messages || [])
          } else {
            const id = typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `conv_${Math.random().toString(36).slice(2)}_${Date.now()}`
            
            const initialMessage: Message = {
              id: "1",
              content: `Hey there! I'm ${assistantName}, your Fantasy Football AI Assistant. I'm here to help you dominate your league with smart analysis, trade insights, and winning strategies. What would you like to tackle first?`,
              role: "assistant",
              timestamp: new Date(),
            }

            const newConv: Conversation = {
              id,
              title: "New Chat",
              messages: [initialMessage],
              createdAt: Date.now(),
              updatedAt: Date.now(),
            }

            setConversations([newConv])
            setCurrentConversationId(id)
            setMessages([initialMessage])
          }
        } else {
          const id = typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `conv_${Math.random().toString(36).slice(2)}_${Date.now()}`
          
          const initialMessage: Message = {
            id: "1",
            content: `Hey there! I'm ${assistantName}, your Fantasy Football AI Assistant. I'm here to help you dominate your league with smart analysis, trade insights, and winning strategies. What would you like to tackle first?`,
            role: "assistant",
            timestamp: new Date(),
          }

          const newConv: Conversation = {
            id,
            title: "New Chat",
            messages: [initialMessage],
            createdAt: Date.now(),
            updatedAt: Date.now(),
          }

          setConversations([newConv])
          setCurrentConversationId(id)
          setMessages([initialMessage])
        }
      } catch (error) {
        console.error("Error loading conversations:", error)
        const id = typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `conv_${Math.random().toString(36).slice(2)}_${Date.now()}`
        
        const initialMessage: Message = {
          id: "1",
          content: `Hey there! I'm ${assistantName}, your Fantasy Football AI Assistant. I'm here to help you dominate your league with smart analysis, trade insights, and winning strategies. What would you like to tackle first?`,
          role: "assistant",
          timestamp: new Date(),
        }

        const newConv: Conversation = {
          id,
          title: "New Chat",
          messages: [initialMessage],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }

        setConversations([newConv])
        setCurrentConversationId(id)
        setMessages([initialMessage])
      }
    }

    initializeConversations()
  }, [])

  // Save conversations to localStorage whenever they change
  useEffect(() => {
    if (conversations.length > 0) {
      try {
        // Convert Date objects to ISO strings for storage
        const serializable = conversations.map(conv => ({
          ...conv,
          messages: conv.messages.map(msg => ({
            ...msg,
            timestamp: msg.timestamp instanceof Date ? msg.timestamp.toISOString() : msg.timestamp,
          })),
        }))
        localStorage.setItem("ffai_conversations", JSON.stringify(serializable))
      } catch (error) {
        console.error("Error saving conversations:", error)
      }
    }
  }, [conversations])

  // Save current conversation messages whenever they change
  useEffect(() => {
    if (currentConversationId && messages.length > 0) {
      updateConversation(currentConversationId, { messages })
    }
  }, [messages, currentConversationId])

  const createNewConversation = () => {
    const id = typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `conv_${Math.random().toString(36).slice(2)}_${Date.now()}`
    
    const initialMessage: Message = {
      id: "1",
      content: `Hey there! I'm ${assistantName}, your Fantasy Football AI Assistant. I'm here to help you dominate your league with smart analysis, trade insights, and winning strategies. What would you like to tackle first?`,
      role: "assistant",
      timestamp: new Date(),
    }

    const newConv: Conversation = {
      id,
      title: "New Chat",
      messages: [initialMessage],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }

    setConversations(prev => [newConv, ...prev])
    setCurrentConversationId(id)
    setMessages([initialMessage])
  }

  const updateConversation = (id: string, updates: Partial<Conversation>) => {
    setConversations(prev => prev.map(conv => {
      if (conv.id === id) {
        const updated = { ...conv, ...updates, updatedAt: Date.now() }
        // Auto-generate title from first user message if still "New Chat"
        if (updated.title === "New Chat" && updated.messages) {
          const firstUserMsg = updated.messages.find((m: any) => m.role === "user")
          if (firstUserMsg) {
            const preview = firstUserMsg.content.substring(0, 40)
            updated.title = preview.length < firstUserMsg.content.length ? preview + "..." : preview
          }
        }
        return updated
      }
      return conv
    }))
  }

  const selectConversation = (id: string) => {
    const conv = conversations.find(c => c.id === id)
    if (conv) {
      setCurrentConversationId(id)
      setMessages(conv.messages || [])
    }
  }

  const deleteConversation = (id: string) => {
    setConversations(prev => prev.filter(conv => conv.id !== id))
    if (currentConversationId === id) {
      // Switch to most recent conversation or create new one
      const remaining = conversations.filter(conv => conv.id !== id)
      if (remaining.length > 0) {
        const sorted = [...remaining].sort((a, b) => b.updatedAt - a.updatedAt)
        selectConversation(sorted[0].id)
      } else {
        createNewConversation()
      }
    }
  }

  // League mode & roster state with player objects
  const [isDynasty, setIsDynasty] = useState(false)
  const [roster, setRoster] = useState({
    qb: { value: "", player: null as Player | null },
    rb1: { value: "", player: null as Player | null },
    rb2: { value: "", player: null as Player | null },
    wr1: { value: "", player: null as Player | null },
    wr2: { value: "", player: null as Player | null },
    te: { value: "", player: null as Player | null },
    flex: { value: "", player: null as Player | null },
    def: { value: "", player: null as Player | null },
    k: { value: "", player: null as Player | null },
  })

  const selectedPersonality = personalities.find(p => p.id === personalityType) || personalities[3]

  const buildPlayersFromRoster = () => {
    const players: any[] = []
    const addPlayer = (player: Player | null, position?: string) => {
      if (player) {
        players.push({
          name: player.full_name,
          position: position || player.position,
          team: player.team,
          injury_status: player.injury_status,
          injury_body_part: player.injury_body_part,
        })
      }
    }

    addPlayer(roster.qb.player, "QB")
    addPlayer(roster.rb1.player, "RB")
    addPlayer(roster.rb2.player, "RB")
    addPlayer(roster.wr1.player, "WR")
    addPlayer(roster.wr2.player, "WR")
    addPlayer(roster.te.player, "TE")
    addPlayer(roster.flex.player) // FLEX position resolved from player data
    addPlayer(roster.def.player, "DEF")
    addPlayer(roster.k.player, "K")

    return players
  }

  const handlePlayerSelect = (position: keyof typeof roster) => (player: Player | null) => {
    setRoster(prev => ({
      ...prev,
      [position]: {
        value: player ? player.full_name : "",
        player: player,
      }
    }))
  }

  const handlePlayerChange = (position: keyof typeof roster) => (value: string) => {
    setRoster(prev => ({
      ...prev,
      [position]: {
        ...prev[position],
        value: value,
        player: value === prev[position].player?.full_name ? prev[position].player : null,
      }
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input,
      role: "user",
      timestamp: new Date(),
    }

      setMessages((prev) => {
        const updated = [...prev, userMessage]
        // Update conversation with new messages
        if (currentConversationId) {
          updateConversation(currentConversationId, { messages: updated })
        }
        return updated
      })
      setInput("")
      setIsLoading(true)

    try {
      const players = buildPlayersFromRoster()
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          assistantName,
          personalityType,
          players: players.length > 0 ? players : undefined,
          dataContext: `league_format=${isDynasty ? "dynasty" : "redraft"}`,
          conversationId: currentConversationId || undefined,
        }),
      })

      const data = await response.json()

      if (data.error) {
        throw new Error(data.error)
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: data.message,
        role: "assistant",
        timestamp: new Date(),
      }

      setMessages((prev) => {
        const updated = [...prev, assistantMessage]
        // Update conversation with new messages
        if (currentConversationId) {
          updateConversation(currentConversationId, { messages: updated })
        }
        return updated
      })
    } catch (error) {
      console.error("Chat error:", error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: "Sorry, I'm having trouble connecting right now. Please try again in a moment!",
        role: "assistant",
        timestamp: new Date(),
      }
      setMessages((prev) => {
        const updated = [...prev, errorMessage]
        // Update conversation with new messages
        if (currentConversationId) {
          updateConversation(currentConversationId, { messages: updated })
        }
        return updated
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e as any)
    }
  }

  const handleQuickAction = (action: string) => {
    const actionMessages = {
      team: "Analyze my current team and give me insights on my players' performance and projections for this week.",
      trades: "What are some good trade opportunities I should consider? Show me players I should target or trade away.",
      waiver: "What are the best waiver wire pickups available this week? Who should I prioritize?",
      lineup: "Help me optimize my lineup for this week. Who should I start and sit?",
    }
    const actionMessage = actionMessages[action as keyof typeof actionMessages]
    if (actionMessage) {
      setInput(actionMessage)
    }
  }

  const handlePersonalityChange = (newPersonality: string) => {
    setPersonalityType(newPersonality)
    const personality = personalities.find(p => p.id === newPersonality)
    
    if (personality) {
      const newIntro = `I'm ${assistantName}, your ${personality.name.toLowerCase()} fantasy coach! ${personality.description}. What would you like to work on first?`
      
      const introMessage: Message = {
        id: "1",
        content: newIntro,
        role: "assistant",
        timestamp: new Date(),
      }
      
      setMessages([introMessage])
      if (currentConversationId) {
        updateConversation(currentConversationId, { messages: [introMessage] })
      }
    }
  }

  // Function to strip markdown formatting while preserving structure
  const stripMarkdown = (text: string): string => {
    if (!text) return text
    
    let cleaned = text
      // Remove bold **text** but preserve the text
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      // Remove bold __text__
      .replace(/__([^_]+)__/g, '$1')
      // Remove strikethrough ~~text~~
      .replace(/~~([^~]+)~~/g, '$1')
      // Remove inline code `text`
      .replace(/`([^`]+)`/g, '$1')
      // Remove links [text](url) -> text
      .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')
      // Remove headers # ## ### but keep the text
      .replace(/#{1,6}\s+(.+)/g, '$1')
    
    // Remove italic *text* but be careful with bullet points
    // Only remove * if it's not at the start of a line (bullet points use - not *)
    cleaned = cleaned.split('\n').map(line => {
      // Don't touch lines that start with - (bullet points)
      if (line.trim().startsWith('-')) return line
      // Remove single * for italic (not ** for bold, already handled)
      return line.replace(/\*([^*\n]+)\*/g, '$1')
    }).join('\n')
    
    // Remove italic _text_ (simple version)
    cleaned = cleaned.replace(/_([^_\n]+)_/g, '$1')
    
    // Clean up excessive line breaks
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n').trim()
    
    return cleaned
  }

  const handleTradeAnalysis = (tradeData: any) => {
    setShowTradeAnalyzer(false)

    const tradeMessage = `Analyze this trade for me:

I Give: ${tradeData.giving.map((p: any) => `${p.name} (${p.position})`).join(", ")}
I Receive: ${tradeData.receiving.map((p: any) => `${p.name} (${p.position})`).join(", ")}

Trade Values:
- Giving: ${tradeData.giveValue.toLocaleString()} points (${tradeData.givePoints.toFixed(1)} projected)
- Receiving: ${tradeData.receiveValue.toLocaleString()} points (${tradeData.receivePoints.toFixed(1)} projected)

Please provide a detailed analysis of this trade including positional needs, value assessment, and your recommendation.`

    setInput(tradeMessage)
  }

  return (
    <div className="flex h-screen bg-gradient-to-br from-background via-background to-muted/20 relative">
      {/* Chat History Sidebar */}
      <div className="relative">
        <ChatHistory
          conversations={conversations}
          currentConversationId={currentConversationId}
          onSelectConversation={selectConversation}
          onDeleteConversation={deleteConversation}
          onNewConversation={createNewConversation}
          isOpen={showChatHistory}
          onToggle={() => setShowChatHistory(!showChatHistory)}
        />
      </div>

      {/* Enhanced Sidebar */}
      <div className="w-72 bg-card/80 backdrop-blur-sm border-r border-border/50 flex flex-col">
        {/* Header */}
        <div className="p-3 border-b border-border/50">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 bg-primary/10 rounded-lg">
              <Trophy className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-foreground">Fantasy AI</h1>
              <p className="text-xs text-muted-foreground">Your winning edge</p>
            </div>
          </div>

          {/* Assistant Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Team Name</label>
            <Input
              value={assistantName}
              onChange={(e) => setAssistantName(e.target.value)}
              placeholder="Name your assistant..."
              className="bg-background/50 h-9 text-sm"
            />
          </div>
        </div>

        {/* Personality Selector */}
        <div className="p-3 border-b border-border/50">
          <h3 className="font-semibold text-xs text-foreground mb-2">Coaching Style</h3>
          <div className="space-y-1.5">
            {personalities.map((personality) => {
              const Icon = personality.icon
              const isSelected = personalityType === personality.id

              return (
                <button
                  key={personality.id}
                  onClick={() => handlePersonalityChange(personality.id)}
                  className={`w-full p-2 rounded-lg border transition-all text-left ${
                    isSelected 
                      ? `${personality.bgColor} ${personality.borderColor} shadow-sm border-2` 
                      : 'border-transparent hover:bg-muted/50 border'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <Icon className={`h-4 w-4 mt-0.5 ${personality.color} shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="font-medium text-xs">{personality.name}</span>
                        {isSelected && (
                          <Badge variant="secondary" className="text-xs px-1.5 py-0">
                            Active
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{personality.description}</p>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Roster & League Mode */}
        <div className="p-3 border-b border-border/50 overflow-y-auto custom-scrollbar max-h-[300px]">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-xs text-foreground">League Format</h3>
            <div className="flex items-center gap-1.5">
              <Label htmlFor="dynasty-switch" className="text-xs text-muted-foreground">Redraft</Label>
              <Switch id="dynasty-switch" checked={isDynasty} onCheckedChange={setIsDynasty} />
              <Label htmlFor="dynasty-switch" className="text-xs text-muted-foreground">Dynasty</Label>
            </div>
          </div>

          <h3 className="font-semibold text-xs text-foreground mb-2">My Team</h3>
          <div className="grid grid-cols-1 gap-2">
            <PlayerAutocomplete
              value={roster.qb.value}
              onChange={handlePlayerChange("qb")}
              onPlayerSelect={handlePlayerSelect("qb")}
              placeholder="e.g., Patrick Mahomes"
              label="QB"
              position="QB"
            />
            <div className="grid grid-cols-2 gap-2">
              <PlayerAutocomplete
                value={roster.rb1.value}
                onChange={handlePlayerChange("rb1")}
                onPlayerSelect={handlePlayerSelect("rb1")}
                placeholder="e.g., Bijan Robinson"
                label="RB1"
                position="RB"
              />
              <PlayerAutocomplete
                value={roster.rb2.value}
                onChange={handlePlayerChange("rb2")}
                onPlayerSelect={handlePlayerSelect("rb2")}
                placeholder="e.g., Rachaad White"
                label="RB2"
                position="RB"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <PlayerAutocomplete
                value={roster.wr1.value}
                onChange={handlePlayerChange("wr1")}
                onPlayerSelect={handlePlayerSelect("wr1")}
                placeholder="e.g., CeeDee Lamb"
                label="WR1"
                position="WR"
              />
              <PlayerAutocomplete
                value={roster.wr2.value}
                onChange={handlePlayerChange("wr2")}
                onPlayerSelect={handlePlayerSelect("wr2")}
                placeholder="e.g., Puka Nacua"
                label="WR2"
                position="WR"
              />
            </div>
            <PlayerAutocomplete
              value={roster.te.value}
              onChange={handlePlayerChange("te")}
              onPlayerSelect={handlePlayerSelect("te")}
              placeholder="e.g., Trey McBride"
              label="TE"
              position="TE"
            />
            <PlayerAutocomplete
              value={roster.flex.value}
              onChange={handlePlayerChange("flex")}
              onPlayerSelect={handlePlayerSelect("flex")}
              placeholder="e.g., James Cook"
              label="FLEX"
            />
            <div className="grid grid-cols-2 gap-2">
              <PlayerAutocomplete
                value={roster.def.value}
                onChange={handlePlayerChange("def")}
                onPlayerSelect={handlePlayerSelect("def")}
                placeholder="e.g., 49ers"
                label="DEF (optional)"
                position="DEF"
              />
              <PlayerAutocomplete
                value={roster.k.value}
                onChange={handlePlayerChange("k")}
                onPlayerSelect={handlePlayerSelect("k")}
                placeholder="e.g., Justin Tucker"
                label="K (optional)"
                position="K"
              />
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="p-3 flex-1 overflow-y-auto custom-scrollbar">
          <h3 className="font-semibold text-xs text-foreground mb-2">Quick Actions</h3>
          <div className="grid grid-cols-1 gap-2">
            {quickActions.map((action) => {
              const Icon = action.icon
              return (
                <button
                  key={action.id}
                  onClick={() => handleQuickAction(action.id)}
                  className="p-2 rounded-lg border border-border/50 hover:border-primary/50 hover:bg-primary/5 transition-all text-left group"
                >
                  <div className="flex items-start gap-2">
                    <div className="p-1.5 bg-primary/10 rounded-md group-hover:bg-primary/20 transition-colors shrink-0">
                      <Icon className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="font-medium text-xs text-foreground block">{action.label}</span>
                      <span className="text-xs text-muted-foreground line-clamp-1">{action.description}</span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Trade Analyzer */}
          <div className="mt-3">
            <h3 className="font-semibold text-xs text-foreground mb-2">Trade Tools</h3>
            <button 
              onClick={() => setShowTradeAnalyzer(true)}
              className="w-full p-2 rounded-lg border border-border/50 hover:border-primary/50 hover:bg-primary/5 transition-all text-left group"
            >
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-primary/10 rounded-md group-hover:bg-primary/20 transition-colors shrink-0">
                  <ArrowRightLeft className="h-3.5 w-3.5 text-primary" />
                </div>
                <div>
                  <span className="font-medium text-xs text-foreground">Trade Analyzer</span>
                  <p className="text-xs text-muted-foreground">Evaluate trade proposals</p>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Settings */}
        <div className="p-3 border-t border-border/50">
          <Button variant="ghost" size="sm" className="w-full justify-start h-8 text-xs">
            <Settings className="h-3.5 w-3.5 mr-2" />
            Settings
          </Button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Enhanced Header */}
        <div className="border-b border-border/50 p-3 bg-card/80 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            {/* Chat History Toggle - Always visible */}
            {!showChatHistory && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowChatHistory(true)}
                className="h-8 w-8 shrink-0"
                title="Show chat history"
              >
                <MessageSquare className="h-4 w-4" />
              </Button>
            )}
            <Avatar className="h-10 w-10">
              <AvatarFallback className={`${selectedPersonality.bgColor} ${selectedPersonality.color} font-semibold text-sm`}>
                {assistantName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-semibold text-base text-foreground truncate">{assistantName}</h2>
                <Badge variant="outline" className={`${selectedPersonality.color} border-current text-xs px-1.5 py-0`}>
                  {selectedPersonality.name}
                </Badge>
                <Badge variant="secondary" className="text-xs px-1.5 py-0">{isDynasty ? "Dynasty" : "Redraft"}</Badge>
              </div>
              <p className="text-xs text-muted-foreground truncate">Fantasy Football AI Assistant • Ready to help you win</p>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {messages.map((message) => (
            <div key={message.id} className={`flex gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              {message.role === "assistant" && (
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className={`${selectedPersonality.bgColor} ${selectedPersonality.color} font-semibold text-xs`}>
                    {assistantName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              )}
              <div className={`max-w-[75%] ${message.role === "user" ? "order-first" : ""}`}>
                <div className={`rounded-lg px-3 py-2 ${
                  message.role === "user"
                    ? "bg-primary text-primary-foreground ml-auto"
                    : "bg-card border border-border/50 shadow-sm"
                }`}>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                    {message.role === "assistant" ? stripMarkdown(message.content) : message.content}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground mt-1 px-1">
                  {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
              {message.role === "user" && (
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold text-xs">
                    U
                  </AvatarFallback>
                </Avatar>
              )}
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-2 justify-start">
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarFallback className={`${selectedPersonality.bgColor} ${selectedPersonality.color} font-semibold text-xs`}>
                  {assistantName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="bg-card border border-border/50 shadow-sm rounded-lg px-3 py-2">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 bg-muted-foreground/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-1.5 h-1.5 bg-muted-foreground/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-1.5 h-1.5 bg-muted-foreground/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                  <span className="text-xs text-muted-foreground">Thinking...</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Enhanced Input Area */}
        <div className="border-t border-border/50 p-3 bg-card/80 backdrop-blur-sm">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask about trades, players, lineups, or strategy..."
              className="flex-1 bg-background/50 border-border/50 focus:border-primary/50 rounded-lg h-9 text-sm"
              disabled={isLoading}
            />
            <Button 
              onClick={handleSubmit}
              size="icon" 
              className="shrink-0 h-9 w-9 rounded-lg" 
              disabled={isLoading || !input.trim()}
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-1.5">
            Press Enter to send • Shift+Enter for new line
          </p>
        </div>
      </div>

      {/* Analysis Panel */}
      {activePanel && <AnalysisPanel type={activePanel} onClose={() => setActivePanel(null)} />}

      {/* Trade Analyzer modal */}
      {showTradeAnalyzer && (
        <TradeAnalyzer onClose={() => setShowTradeAnalyzer(false)} onAnalyze={handleTradeAnalysis} />
      )}
    </div>
  )
}