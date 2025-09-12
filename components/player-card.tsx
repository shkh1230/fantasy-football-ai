import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"

interface PlayerCardProps {
  name: string
  position: string
  team: string
  projectedPoints: number
  trend: "up" | "down" | "stable"
  matchup: string
  status?: "healthy" | "questionable" | "doubtful" | "out"
}

export function PlayerCard({
  name,
  position,
  team,
  projectedPoints,
  trend,
  matchup,
  status = "healthy",
}: PlayerCardProps) {
  const getTrendIcon = () => {
    switch (trend) {
      case "up":
        return <TrendingUp className="h-4 w-4 text-green-500" />
      case "down":
        return <TrendingDown className="h-4 w-4 text-red-500" />
      default:
        return <Minus className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusColor = () => {
    switch (status) {
      case "healthy":
        return "bg-green-100 text-green-800"
      case "questionable":
        return "bg-yellow-100 text-yellow-800"
      case "doubtful":
        return "bg-orange-100 text-orange-800"
      case "out":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <Card className="p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-2">
        <div>
          <h3 className="font-semibold text-sm">{name}</h3>
          <p className="text-xs text-muted-foreground">
            {position} • {team}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {getTrendIcon()}
          <Badge variant="secondary" className={getStatusColor()}>
            {status}
          </Badge>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Projected</p>
          <p className="font-bold text-lg">{projectedPoints.toFixed(1)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">vs {matchup}</p>
        </div>
      </div>
    </Card>
  )
}
