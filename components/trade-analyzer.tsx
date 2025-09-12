"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  ArrowRightLeft,
  X,
  TrendingUp,
  TrendingDown,
  Equal,
  Activity,
  AlertTriangle,
  Loader2,
  Search,
} from "lucide-react"

interface Player {
  id: string
  name: string
  position: string
  team: string
  value: number
  projectedPoints: number
  recentGames: { week: number; points: number; opponent: string }[]
  injuryStatus: string
  injuryStartDate?: string | null
  injuryNotes?: string | null
  matchupDifficulty: "Easy" | "Medium" | "Hard"
  age?: number | null
  yearsExp?: number
  college?: string | null
  analytics: {
    targetShare: number
    redZoneTargets: number
    snapCount: number
    recentNews: string
    isTrending?: boolean
    searchTerms?: string
  }
  fantasyStats?: {
    recentAverage: number
    seasonFantasyPoints: number
    projectedSeasonPoints: number
    weeksPlayed: number
    recentWeeks: Array<{
      week: number
      fantasyPoints: number
      stats: any
    }>
  }
}

interface TradeAnalyzerProps {
  onClose: () => void
  onAnalyze: (tradeData: any) => void
}

export function TradeAnalyzer({ onClose, onAnalyze }: TradeAnalyzerProps) {
  const [givingPlayers, setGivingPlayers] = useState<Player[]>([])
  const [receivingPlayers, setReceivingPlayers] = useState<Player[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [activeTab, setActiveTab] = useState<"give" | "receive">("give")
  const [showAnalytics, setShowAnalytics] = useState<string | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [positionFilter, setPositionFilter] = useState<string>("ALL")
  const [filteredPlayers, setFilteredPlayers] = useState<Player[]>([])

  useEffect(() => {
    const fetchPlayers = async () => {
      try {
        setLoading(true)
        const response = await fetch("/api/players")
        if (!response.ok) {
          throw new Error("Failed to fetch players")
        }
        const data = await response.json()

        // Fetch fantasy stats for top players to improve performance
        const playersWithStats = await Promise.all(
          data.players.slice(0, 100).map(async (player: Player) => {
            try {
              const statsResponse = await fetch(`/api/player-fantasy-value/${player.id}`)
              if (statsResponse.ok) {
                const fantasyData = await statsResponse.json()
                return {
                  ...player,
                  value: fantasyData.fantasyValue || player.value,
                  projectedPoints: fantasyData.recentAverage || player.projectedPoints,
                  fantasyStats: {
                    recentAverage: fantasyData.recentAverage,
                    seasonFantasyPoints: fantasyData.seasonFantasyPoints,
                    projectedSeasonPoints: fantasyData.projectedSeasonPoints,
                    weeksPlayed: fantasyData.weeksPlayed,
                    recentWeeks: fantasyData.recentWeeks || [],
                  },
                  recentGames:
                    fantasyData.recentWeeks?.map((week: any) => ({
                      week: week.week,
                      points: week.fantasyPoints,
                      opponent: `Week ${week.week}`,
                    })) || player.recentGames,
                }
              }
              return player
            } catch (error) {
              console.error(`Error fetching stats for ${player.name}:`, error)
              return player
            }
          }),
        )

        // Add remaining players without detailed stats
        const remainingPlayers = data.players.slice(100)
        setPlayers([...playersWithStats, ...remainingPlayers])
        setError(null)
      } catch (err) {
        console.error("Error fetching players:", err)
        setError("Failed to load player data")
      } finally {
        setLoading(false)
      }
    }

    fetchPlayers()
  }, [])

  useEffect(() => {
    const filtered = players.filter((player) => {
      const nameMatch = player.name.toLowerCase().includes(searchTerm.toLowerCase())
      const positionMatch = positionFilter === "ALL" || player.position === positionFilter
      return nameMatch && positionMatch
    })
    setFilteredPlayers(filtered)
  }, [players, searchTerm, positionFilter])

  const getTotalValue = (players: Player[]) => {
    return players.reduce((sum, player) => sum + player.value, 0)
  }

  const getTotalPoints = (players: Player[]) => {
    return players.reduce((sum, player) => sum + player.projectedPoints, 0)
  }

  const getTradeVerdict = () => {
    const giveValue = getTotalValue(givingPlayers)
    const receiveValue = getTotalValue(receivingPlayers)
    const difference = receiveValue - giveValue

    if (Math.abs(difference) <= 5) return { verdict: "Fair Trade", color: "text-blue-600", icon: Equal }
    if (difference > 5) return { verdict: "Good for You", color: "text-green-600", icon: TrendingUp }
    return { verdict: "Favors Opponent", color: "text-red-600", icon: TrendingDown }
  }

  const handleAnalyze = () => {
    const tradeData = {
      giving: givingPlayers,
      receiving: receivingPlayers,
      giveValue: getTotalValue(givingPlayers),
      receiveValue: getTotalValue(receivingPlayers),
      givePoints: getTotalPoints(givingPlayers),
      receivePoints: getTotalPoints(receivingPlayers),
    }

    onAnalyze(tradeData)
  }

  const verdict = getTradeVerdict()
  const VerdictIcon = verdict.icon

  const getInjuryStatusColor = (status: string) => {
    const normalizedStatus = status.toLowerCase()
    switch (normalizedStatus) {
      case "healthy":
      case "":
        return "text-green-600 bg-green-50"
      case "questionable":
        return "text-yellow-600 bg-yellow-50"
      case "doubtful":
        return "text-orange-600 bg-orange-50"
      case "out":
        return "text-red-600 bg-red-50"
      default:
        return "text-gray-600 bg-gray-50"
    }
  }

  const getMatchupColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case "easy":
        return "text-green-600"
      case "medium":
        return "text-yellow-600"
      case "hard":
        return "text-red-600"
      default:
        return "text-gray-600"
    }
  }

  const renderPlayerCard = (player: Player, side: "give" | "receive") => (
    <div key={player.id} className={`p-3 ${side === "give" ? "bg-red-50" : "bg-green-50"} rounded-lg`}>
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-medium text-sm">{player.name}</p>
            {player.analytics.isTrending && (
              <Badge variant="outline" className="text-xs text-blue-600 border-blue-200">
                <TrendingUp className="h-3 w-3 mr-1" />
                Hot
              </Badge>
            )}
            {player.fantasyStats && (
              <Badge variant="outline" className="text-xs text-green-600 border-green-200">
                Live Stats
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {player.position} • {player.team}
            {player.age && ` • Age ${player.age}`}
            {player.yearsExp !== undefined && ` • ${player.yearsExp}yr exp`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{player.value}</Badge>
          <Button variant="ghost" size="sm" onClick={() => removePlayer(player.id, side)}>
            <X className="h-3 w-3" />
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-2 text-xs flex-wrap">
        <Badge className={getInjuryStatusColor(player.injuryStatus)}>{player.injuryStatus || "Healthy"}</Badge>
        <span className={`font-medium ${getMatchupColor(player.matchupDifficulty)}`}>
          {player.matchupDifficulty} Matchup
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-5 px-1 text-xs"
          onClick={() => setShowAnalytics(showAnalytics === player.id ? null : player.id)}
        >
          Analytics
        </Button>
      </div>
      {showAnalytics === player.id && (
        <div className="mt-3 p-2 bg-white rounded border">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <p className="font-medium mb-1">Recent Games:</p>
              {player.fantasyStats?.recentWeeks?.length > 0 ? (
                player.fantasyStats.recentWeeks.map((week, idx) => (
                  <p key={idx} className="text-muted-foreground">
                    W{week.week}: {week.fantasyPoints}pts
                  </p>
                ))
              ) : (
                <p className="text-muted-foreground text-xs italic">Real game data not available yet</p>
              )}
            </div>
            <div>
              <p className="font-medium mb-1">Fantasy Stats:</p>
              {player.fantasyStats ? (
                <>
                  <p className="text-muted-foreground">Season Total: {player.fantasyStats.seasonFantasyPoints}pts</p>
                  <p className="text-muted-foreground">Weekly Avg: {player.fantasyStats.recentAverage}pts</p>
                  <p className="text-muted-foreground">Projected: {player.fantasyStats.projectedSeasonPoints}pts</p>
                  <p className="text-muted-foreground">Games: {player.fantasyStats.weeksPlayed}</p>
                </>
              ) : (
                <>
                  <p className="text-muted-foreground">Projected: {player.projectedPoints}pts/game</p>
                  {player.position !== "QB" && (
                    <p className="text-muted-foreground">Target Share: {player.analytics.targetShare}%</p>
                  )}
                  <p className="text-muted-foreground">Red Zone: {player.analytics.redZoneTargets}</p>
                  <p className="text-muted-foreground">Snap %: {player.analytics.snapCount}%</p>
                </>
              )}
              {player.college && <p className="text-muted-foreground">College: {player.college}</p>}
            </div>
          </div>
          {player.injuryNotes && <p className="text-xs text-orange-600 mt-2 font-medium">⚠️ {player.injuryNotes}</p>}
          {player.analytics.recentNews && (
            <p className="text-xs text-blue-600 mt-2 font-medium">📰 {player.analytics.recentNews}</p>
          )}
        </div>
      )}
    </div>
  )

  const removePlayer = (playerId: string, side: "give" | "receive") => {
    if (side === "give") {
      setGivingPlayers(givingPlayers.filter((p) => p.id !== playerId))
    } else {
      setReceivingPlayers(receivingPlayers.filter((p) => p.id !== playerId))
    }
  }

  const addPlayer = (player: Player) => {
    if (activeTab === "give") {
      setGivingPlayers([...givingPlayers, player])
    } else {
      setReceivingPlayers([...receivingPlayers, player])
    }
    setSearchTerm("")
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <Card className="p-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading player data from Sleeper API...</p>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <Card className="p-8 text-center">
          <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={onClose}>Close</Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <ArrowRightLeft className="h-6 w-6 text-primary" />
              <h2 className="font-bold text-xl">Trade Analyzer</h2>
              <Badge variant="outline" className="text-green-600 border-green-200">
                <Activity className="h-3 w-3 mr-1" />
                Live Sleeper Data ({players.length} players)
              </Badge>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Giving Side */}
            <Card className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-lg text-red-600">You Give</h3>
                <Badge variant="outline" className="text-red-600 border-red-200">
                  Value: {getTotalValue(givingPlayers)}
                </Badge>
              </div>

              <div className="space-y-2 mb-4 min-h-[120px]">
                {givingPlayers.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <p className="text-sm">No players selected</p>
                    <p className="text-xs">Click "Add to Give" to add players</p>
                  </div>
                ) : (
                  givingPlayers.map((player) => renderPlayerCard(player, "give"))
                )}
              </div>

              <p className="text-sm text-muted-foreground">
                Projected Points: {getTotalPoints(givingPlayers).toFixed(1)}
              </p>
            </Card>

            {/* Receiving Side */}
            <Card className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-lg text-green-600">You Receive</h3>
                <Badge variant="outline" className="text-green-600 border-green-200">
                  Value: {getTotalValue(receivingPlayers)}
                </Badge>
              </div>

              <div className="space-y-2 mb-4 min-h-[120px]">
                {receivingPlayers.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <p className="text-sm">No players selected</p>
                    <p className="text-xs">Click "Add to Receive" to add players</p>
                  </div>
                ) : (
                  receivingPlayers.map((player) => renderPlayerCard(player, "receive"))
                )}
              </div>

              <p className="text-sm text-muted-foreground">
                Projected Points: {getTotalPoints(receivingPlayers).toFixed(1)}
              </p>
            </Card>
          </div>

          {(givingPlayers.length > 0 || receivingPlayers.length > 0) && (
            <Card className="p-4 mb-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <VerdictIcon className={`h-5 w-5 ${verdict.color}`} />
                  <span className={`font-semibold ${verdict.color}`}>{verdict.verdict}</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  Value Difference: {Math.abs(getTotalValue(receivingPlayers) - getTotalValue(givingPlayers))} points
                </div>
              </div>
            </Card>
          )}

          {/* Player Search and Selection */}
          <Card className="p-4">
            <div className="flex gap-2 mb-4">
              <Button
                variant={activeTab === "give" ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab("give")}
              >
                Add to Give
              </Button>
              <Button
                variant={activeTab === "receive" ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab("receive")}
              >
                Add to Receive
              </Button>
            </div>

            <div className="flex gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, team, or position..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <select
                value={positionFilter}
                onChange={(e) => setPositionFilter(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background text-sm"
              >
                <option value="ALL">All Positions</option>
                <option value="QB">QB</option>
                <option value="RB">RB</option>
                <option value="WR">WR</option>
                <option value="TE">TE</option>
                <option value="K">K</option>
                <option value="DEF">DEF</option>
              </select>
            </div>

            {searchTerm && (
              <p className="text-xs text-muted-foreground mb-2">
                Showing {filteredPlayers.length} results {positionFilter !== "ALL" && `for ${positionFilter}`}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
              {filteredPlayers.map((player) => (
                <Button
                  key={player.id}
                  variant="ghost"
                  className="justify-start p-2 h-auto"
                  onClick={() => addPlayer(player)}
                >
                  <div className="text-left w-full">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-sm">{player.name}</p>
                      <div className="flex items-center gap-1">
                        {player.analytics.isTrending && (
                          <Badge variant="outline" className="text-xs text-blue-600 border-blue-200 px-1">
                            🔥
                          </Badge>
                        )}
                        <Badge className={`text-xs ${getInjuryStatusColor(player.injuryStatus)}`}>
                          {(player.injuryStatus || "healthy").toLowerCase() === "healthy" ? "✓" : "!"}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {player.position} • {player.team} • Value: {player.value}
                      {player.age && ` • ${player.age}y`}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {player.matchupDifficulty} Matchup • Proj: {player.projectedPoints}pts/game
                      {player.fantasyStats && ` • Avg: ${player.fantasyStats.recentAverage}pts`}
                    </p>
                  </div>
                </Button>
              ))}
            </div>

            {filteredPlayers.length === 0 && searchTerm && (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">No players found matching "{searchTerm}"</p>
                <p className="text-xs">Try searching by name, team, or position</p>
              </div>
            )}
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-2 mt-6">
            <Button
              onClick={handleAnalyze}
              disabled={givingPlayers.length === 0 && receivingPlayers.length === 0}
              className="flex-1"
            >
              Get AI Analysis
            </Button>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
