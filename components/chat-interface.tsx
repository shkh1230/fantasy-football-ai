"use client"

import { useState } from "react"
import type React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Send, Settings, Trophy, ArrowRightLeft } from "lucide-react"
import { AnalysisPanel } from "./analysis-panel"
import { PersonalitySelector } from "./personality-selector"
import { TradeAnalyzer } from "./trade-analyzer"

interface Message {
  id: string
  content: string
  role: "user" | "assistant"
  timestamp: Date
}

export function ChatInterface() {
  const [assistantName, setAssistantName] = useState("Coach")
  const [personalityType, setPersonalityType] = useState("balanced")
  const [activePanel, setActivePanel] = useState<"team" | "trades" | "waiver" | "lineup" | null>(null)
  const [showTradeAnalyzer, setShowTradeAnalyzer] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      content: `Hey there! I'm your Fantasy Football AI Assistant. You can call me Coach! I'm here to help you dominate your league with trade analysis, player insights, and winning strategies. What would you like to discuss?`,
      role: "assistant",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input,
      role: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    try {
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

      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      console.error("Chat error:", error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: "Sorry, I'm having trouble connecting right now. Please try again in a moment!",
        role: "assistant",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handlePersonalityChange = (newPersonality: string) => {
    setPersonalityType(newPersonality)

    const personalityIntros = {
      aggressive: `What's up! I'm ${assistantName}, your aggressive fantasy coach! Ready to make some bold moves and chase those league-winning plays? Let's go big or go home! What position do you want to dominate first?`,
      conservative: `Hello! I'm ${assistantName}, your steady fantasy strategist. I'm here to help you build a consistent, championship-caliber team with smart, low-risk decisions. What would you like to analyze first?`,
      analytical: `Greetings! I'm ${assistantName}, your data-driven fantasy expert. I love diving deep into advanced metrics, target shares, and efficiency stats to find the best plays. What numbers should we crunch first?`,
      balanced: `Hey there! I'm ${assistantName}, your well-rounded fantasy coach. I'll help you balance risk and reward to build the perfect team. What aspect of your league would you like to tackle first?`,
      casual: `Hey! I'm ${assistantName}, your laid-back fantasy buddy! Let's keep this fun and stress-free while we build you an awesome team. What's on your mind today?`,
    }

    const newIntro = personalityIntros[newPersonality as keyof typeof personalityIntros] || personalityIntros.balanced

    setMessages([
      {
        id: "1",
        content: newIntro,
        role: "assistant",
        timestamp: new Date(),
      },
    ])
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
      trades:
        "What are some good trade opportunities I should consider? Show me players I should target or trade away.",
      waiver: "What are the best waiver wire pickups available this week? Who should I prioritize?",
      lineup: "Help me optimize my lineup for this week. Who should I start and sit?",
    }

    const actionMessage = actionMessages[action as keyof typeof actionMessages]
    if (actionMessage) {
      setInput(actionMessage)
    }
  }

  const handleTradeAnalysis = (tradeData: any) => {
    setShowTradeAnalyzer(false)

    const tradeMessage = `Analyze this trade for me:

**I Give:** ${tradeData.giving.map((p: any) => `${p.name} (${p.position})`).join(", ")}
**I Receive:** ${tradeData.receiving.map((p: any) => `${p.name} (${p.position})`).join(", ")}

**Trade Values:**
- Giving: ${tradeData.giveValue} points (${tradeData.givePoints.toFixed(1)} projected)
- Receiving: ${tradeData.receiveValue} points (${tradeData.receivePoints.toFixed(1)} projected)

Please provide a detailed analysis of this trade including positional needs, value assessment, and your recommendation.`

    setInput(tradeMessage)
  }

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <div className="w-64 bg-sidebar border-r border-sidebar-border p-4 flex flex-col">
        <div className="flex items-center gap-2 mb-6">
          <Trophy className="h-6 w-6 text-primary" />
          <h1 className="font-bold text-lg text-sidebar-foreground">Fantasy AI</h1>
        </div>

        <div className="space-y-4 flex-1">
          <Card className="p-4">
            <h3 className="font-semibold text-sm text-card-foreground mb-2">Assistant Name</h3>
            <Input
              value={assistantName}
              onChange={(e) => setAssistantName(e.target.value)}
              placeholder="Name your assistant..."
              className="text-sm"
            />
          </Card>

          <PersonalitySelector selectedPersonality={personalityType} onPersonalityChange={handlePersonalityChange} />

          <Card className="p-4">
            <h3 className="font-semibold text-sm text-card-foreground mb-2">Quick Actions</h3>
            <div className="space-y-2">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs"
                onClick={() => handleQuickAction("team")}
              >
                Analyze My Team
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs"
                onClick={() => handleQuickAction("trades")}
              >
                Trade Suggestions
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs"
                onClick={() => handleQuickAction("waiver")}
              >
                Waiver Wire Picks
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs"
                onClick={() => handleQuickAction("lineup")}
              >
                Lineup Optimizer
              </Button>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="font-semibold text-sm text-card-foreground mb-2">Trade Tools</h3>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-xs"
              onClick={() => setShowTradeAnalyzer(true)}
            >
              <ArrowRightLeft className="h-3 w-3 mr-2" />
              Trade Analyzer
            </Button>
          </Card>
        </div>

        <Button variant="ghost" size="sm" className="mt-auto">
          <Settings className="h-4 w-4 mr-2" />
          Settings
        </Button>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-border p-4 bg-card">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback className="bg-primary text-primary-foreground">
                {assistantName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="font-semibold text-card-foreground">{assistantName}</h2>
              <p className="text-sm text-muted-foreground">Fantasy Football AI Assistant</p>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div key={message.id} className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              {message.role === "assistant" && (
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                    {assistantName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              )}
              <div
                className={`max-w-[70%] rounded-lg p-3 ${
                  message.role === "user"
                    ? "bg-primary text-primary-foreground ml-auto"
                    : "bg-card text-card-foreground"
                }`}
              >
                <p className="text-sm leading-relaxed">{message.content}</p>
                <p className={`text-xs mt-1 opacity-70`}>
                  {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
              {message.role === "user" && (
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-secondary text-secondary-foreground text-sm">U</AvatarFallback>
                </Avatar>
              )}
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-3 justify-start">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                  {assistantName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="bg-card text-card-foreground rounded-lg p-3">
                <p className="text-sm text-muted-foreground">Thinking...</p>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="border-t border-border p-4 bg-card">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask about trades, players, or strategy..."
              className="flex-1"
              disabled={isLoading}
            />
            <Button type="submit" size="icon" className="shrink-0" disabled={isLoading}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
          <p className="text-xs text-muted-foreground mt-2 text-center">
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
