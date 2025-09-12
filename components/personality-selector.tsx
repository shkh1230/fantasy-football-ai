"use client"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Zap, Shield, BarChart3, Scale, Coffee } from "lucide-react"

interface PersonalitySelectorProps {
  selectedPersonality: string
  onPersonalityChange: (personality: string) => void
}

const personalities = [
  {
    id: "aggressive",
    name: "Aggressive",
    icon: Zap,
    description: "Bold moves, high-risk/high-reward strategies",
    traits: ["Big trades", "Upside plays", "Risk-taking"],
    color: "text-red-500",
  },
  {
    id: "conservative",
    name: "Conservative",
    icon: Shield,
    description: "Steady, consistent, low-risk approach",
    traits: ["Safe floors", "Proven players", "Stability"],
    color: "text-blue-500",
  },
  {
    id: "analytical",
    name: "Analytical",
    icon: BarChart3,
    description: "Data-driven insights and statistical analysis",
    traits: ["Advanced metrics", "Deep dives", "Evidence-based"],
    color: "text-purple-500",
  },
  {
    id: "balanced",
    name: "Balanced",
    icon: Scale,
    description: "Perfect mix of risk and reward",
    traits: ["Well-rounded", "Thoughtful", "Flexible"],
    color: "text-green-500",
  },
  {
    id: "casual",
    name: "Casual",
    icon: Coffee,
    description: "Laid-back, fun, stress-free approach",
    traits: ["Relaxed", "Friendly", "Enjoyable"],
    color: "text-orange-500",
  },
]

export function PersonalitySelector({ selectedPersonality, onPersonalityChange }: PersonalitySelectorProps) {
  return (
    <Card className="p-4">
      <h3 className="font-semibold text-sm text-card-foreground mb-3">Coaching Style</h3>
      <div className="space-y-2">
        {personalities.map((personality) => {
          const Icon = personality.icon
          const isSelected = selectedPersonality === personality.id

          return (
            <Button
              key={personality.id}
              variant={isSelected ? "default" : "ghost"}
              size="sm"
              className="w-full justify-start p-3 h-auto"
              onClick={() => onPersonalityChange(personality.id)}
            >
              <div className="flex items-start gap-3 w-full">
                <Icon
                  className={`h-4 w-4 mt-0.5 flex-shrink-0 ${isSelected ? "text-primary-foreground" : personality.color}`}
                />
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-xs">{personality.name}</span>
                    {isSelected && (
                      <Badge variant="secondary" className="text-xs px-1 py-0">
                        Active
                      </Badge>
                    )}
                  </div>
                  <p className={`text-xs ${isSelected ? "text-primary-foreground/80" : "text-muted-foreground"} mb-2`}>
                    {personality.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {personality.traits.map((trait) => (
                      <Badge
                        key={trait}
                        variant={isSelected ? "outline" : "secondary"}
                        className={`text-xs px-2 py-1 whitespace-nowrap ${
                          isSelected
                            ? "bg-background/90 text-foreground border-primary-foreground/30"
                            : "bg-secondary/80 text-secondary-foreground"
                        }`}
                      >
                        {trait}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </Button>
          )
        })}
      </div>
    </Card>
  )
}
