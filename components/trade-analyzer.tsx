"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/theme-toggle"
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
  Sparkles,
  BarChart3,
  Target,
} from "lucide-react"

interface Player {
  id: string
  name: string
  position: string
  team: string
  value: number
  dynastyValue?: number
  variance?: number
  tier?: string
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
  const [leagueType, setLeagueType] = useState<'redraft' | 'dynasty'>('redraft')

  useEffect(() => {
    const fetchPlayers = async () => {
      try {
        setLoading(true)
        
        // Fetch players from Sleeper
        console.log("Fetching players from /api/players")
        const playersResponse = await fetch("/api/players")
        if (!playersResponse.ok) {
          throw new Error(`Failed to fetch players: ${playersResponse.status}`)
        }
        const playersData = await playersResponse.json()
        console.log("Players data received:", playersData.players?.length || 0, "players")

        // Fetch trade values for all players (increased limit)
        console.log("Fetching trade values from /api/trade-values")
        const tradeValuesResponse = await fetch(`/api/trade-values?leagueType=${leagueType}&limit=1000&year=2025`)
        if (!tradeValuesResponse.ok) {
          throw new Error(`Failed to fetch trade values: ${tradeValuesResponse.status}`)
        }
        const tradeValuesData = await tradeValuesResponse.json()
        console.log("Trade values data received:", tradeValuesData.players?.length || 0, "players")
        console.log("Sample trade values:", tradeValuesData.players?.slice(0, 3))
        console.log("Trade values API response structure:", Object.keys(tradeValuesData))
        
        // Debug: Check for specific players
        const ceedeeLamb = playersData.players.find((p: any) => p.full_name?.toLowerCase().includes('ceedee') || p.full_name?.toLowerCase().includes('lamb'))
        console.log("CeeDee Lamb found:", ceedeeLamb)
        
        const jasonWitten = playersData.players.find((p: any) => p.full_name?.toLowerCase().includes('jason') && p.full_name?.toLowerCase().includes('witten'))
        console.log("Jason Witten found:", jasonWitten)

        // Normalize player name for matching
        const normalizeName = (name: string): string => {
          return name?.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim() || ''
        }

        // Create a map of trade values by name for faster lookup
        const tradeValueMap = new Map<string, any>()
        tradeValuesData.players.forEach((tv: any) => {
          if (tv.name) {
            const normalizedName = normalizeName(tv.name)
            tradeValueMap.set(normalizedName, tv)
            // Also store by player_id if available
            if (tv.player_id) {
              tradeValueMap.set(`id_${tv.player_id}`, tv)
            }
            if (tv.playerId) {
              tradeValueMap.set(`id_${tv.playerId}`, tv)
            }
          }
        })

        // Combine player data with trade values (removed real-time API calls for speed)
        const playersWithTradeValues = playersData.players.map((player: any) => {
          // Try to match by player_id first
          let tradeValue = tradeValueMap.get(`id_${player.player_id}`)
          
          // If no match by ID, try matching by name
          if (!tradeValue && player.full_name) {
            const normalizedPlayerName = normalizeName(player.full_name)
            tradeValue = tradeValueMap.get(normalizedPlayerName)
          }
          
          return {
            id: player.player_id,
            name: player.full_name,
            position: player.position,
            team: player.team || player.active_team || '',
            value: leagueType === 'dynasty' ? (tradeValue?.dynastyValue || 0) : (tradeValue?.redraftValue || 0),
            dynastyValue: tradeValue?.dynastyValue || 0,
            variance: tradeValue?.variance || 0,
            tier: tradeValue?.tier || 'Unknown',
            projectedPoints: Math.floor(Math.random() * 20) + 5,
            recentGames: Array.from({ length: 4 }, (_, i) => ({
              week: 17 - i,
              points: Math.floor(Math.random() * 25) + 5,
              opponent: `Week ${17 - i}`
            })),
            injuryStatus: player.injury_status || 'Healthy',
            injuryStartDate: null,
            injuryNotes: null,
            matchupDifficulty: ['Easy', 'Medium', 'Hard'][Math.floor(Math.random() * 3)] as "Easy" | "Medium" | "Hard",
            age: player.age,
            yearsExp: player.years_exp,
            college: player.college,
            analytics: {
              targetShare: Math.floor(Math.random() * 30) + 5,
              redZoneTargets: Math.floor(Math.random() * 10),
              snapCount: Math.floor(Math.random() * 40) + 40,
              recentNews: '',
              isTrending: Math.random() > 0.9, // Reduced frequency for better performance
              searchTerms: player.full_name.toLowerCase()
            },
            fantasyStats: {
              recentAverage: Math.floor(Math.random() * 15) + 8,
              seasonFantasyPoints: Math.floor(Math.random() * 200) + 50,
              projectedSeasonPoints: Math.floor(Math.random() * 300) + 100,
              weeksPlayed: Math.floor(Math.random() * 16) + 1,
              recentWeeks: Array.from({ length: 4 }, (_, i) => ({
                week: 17 - i,
                fantasyPoints: Math.floor(Math.random() * 25) + 5,
                stats: {}
              }))
            },
            realtimeData: null // Removed for performance - can be fetched on-demand if needed
          }
        })

        console.log("Final players array length:", playersWithTradeValues.length)
        setPlayers(playersWithTradeValues)
        setError(null)
      } catch (err) {
        console.error("Error fetching players:", err)
        setError(`Failed to load player data: ${err instanceof Error ? err.message : 'Unknown error'}`)
      } finally {
        setLoading(false)
      }
    }

    fetchPlayers()
  }, [leagueType])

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
        return "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800"
      case "questionable":
        return "text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950 border-yellow-200 dark:border-yellow-800"
      case "doubtful":
        return "text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950 border-orange-200 dark:border-orange-800"
      case "out":
        return "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800"
      default:
        return "text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-950 border-gray-200 dark:border-gray-800"
    }
  }

  const getMatchupColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case "easy":
        return "text-green-600 dark:text-green-400"
      case "medium":
        return "text-yellow-600 dark:text-yellow-400"
      case "hard":
        return "text-red-600 dark:text-red-400"
      default:
        return "text-gray-600 dark:text-gray-400"
    }
  }

  const renderPlayerCard = (player: Player, side: "give" | "receive") => (
    <div 
      key={player.id} 
      className={`p-2 rounded-lg border transition-all duration-200 hover:shadow-sm ${
        side === "give" 
          ? "bg-destructive/5 dark:bg-destructive/10 border-destructive/20 dark:border-destructive/30 hover:border-destructive/40" 
          : "bg-secondary/5 dark:bg-secondary/10 border-secondary/20 dark:border-secondary/30 hover:border-secondary/40"
      }`}
    >
      <div className="flex items-start justify-between mb-1.5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <p className="font-bold text-sm text-foreground truncate">{player.name}</p>
            {player.analytics.isTrending && (
              <Badge variant="outline" className="text-xs bg-primary/10 border-primary/30 text-primary animate-pulse px-1 py-0 shrink-0">
                <TrendingUp className="h-2.5 w-2.5 mr-0.5" />
                Hot
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <Badge variant="outline" className="text-xs font-semibold px-1 py-0">
              {player.position}
            </Badge>
            <span className="text-muted-foreground">•</span>
            <span className="font-medium text-foreground">{player.team}</span>
            {player.age && (
              <>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground">{player.age}y</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 ml-2 shrink-0">
          <div className="flex flex-col items-end gap-0.5">
            <Badge className="text-xs font-bold bg-primary text-primary-foreground shadow-sm px-1.5 py-0">
              {leagueType === 'dynasty' ? 'Dyn' : 'Red'}: {player.value.toLocaleString()}
            </Badge>
            {leagueType === 'redraft' && player.dynastyValue && player.dynastyValue > 0 && (
              <Badge variant="outline" className="text-xs text-muted-foreground border-muted px-1 py-0">
                Dyn: {player.dynastyValue.toLocaleString()}
              </Badge>
            )}
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => removePlayer(player.id, side)}
            className="h-6 w-6 hover:bg-destructive/10 hover:text-destructive transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-1.5 text-xs flex-wrap pt-1.5 border-t border-border/50">
        <Badge className={`${getInjuryStatusColor(player.injuryStatus)} font-medium text-xs px-1 py-0`}>
          {player.injuryStatus || "Healthy"}
        </Badge>
        <span className={`font-semibold ${getMatchupColor(player.matchupDifficulty)}`}>
          {player.matchupDifficulty}
        </span>
        {player.variance && player.variance > 0 && (
          <Badge variant="outline" className={`text-xs font-medium px-1 py-0 ${
            player.variance > 20 
              ? 'text-orange-600 dark:text-orange-400 border-orange-300 dark:border-orange-700' 
              : 'text-green-600 dark:text-green-400 border-green-300 dark:border-green-700'
          }`}>
            {player.variance}% vol
          </Badge>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="h-5 px-1.5 text-xs hover:bg-accent ml-auto"
          onClick={() => setShowAnalytics(showAnalytics === player.id ? null : player.id)}
        >
          <BarChart3 className="h-3 w-3 mr-0.5" />
          Stats
        </Button>
      </div>
      {showAnalytics === player.id && (
        <div className="mt-2 p-2 bg-muted/50 dark:bg-muted/30 rounded-lg border border-border animate-in slide-in-from-top-2">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <p className="font-medium mb-1">Recent Games:</p>
              {player.fantasyStats?.recentWeeks && player.fantasyStats.recentWeeks.length > 0 ? (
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
      <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <Card className="p-8 text-center border-2 shadow-2xl max-w-md w-full bg-card/95 backdrop-blur">
          <div className="relative">
            <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
            <Sparkles className="h-6 w-6 absolute top-0 right-0 text-secondary animate-pulse" />
          </div>
          <p className="text-lg font-semibold text-foreground">Loading player data...</p>
          <p className="text-sm text-muted-foreground mt-2">Fetching from FantasyCalc & Sleeper APIs</p>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <Card className="p-8 text-center border-2 shadow-2xl max-w-md w-full bg-card/95 backdrop-blur">
          <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4 animate-pulse" />
          <p className="text-lg font-semibold text-destructive mb-2">Error Loading Data</p>
          <p className="text-sm text-muted-foreground mb-6">{error}</p>
          <Button onClick={onClose} variant="destructive">Close</Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50 p-2 animate-in fade-in duration-200">
      <div className="bg-card rounded-xl shadow-2xl border-2 max-w-7xl w-full max-h-[95vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
        {/* Header with gradient */}
        <div className="bg-gradient-to-r from-primary/10 via-secondary/10 to-primary/10 dark:from-primary/20 dark:via-secondary/20 dark:to-primary/20 border-b p-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10 dark:bg-primary/20">
                <ArrowRightLeft className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h2 className="font-bold text-xl bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  Trade Analyzer
                </h2>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Badge variant="outline" className="text-xs border-primary/30 bg-primary/5 px-1.5 py-0">
                    <Activity className="h-2.5 w-2.5 mr-1 animate-pulse" />
                    {players.length}
                  </Badge>
                  <Badge variant="outline" className="text-xs border-secondary/30 bg-secondary/5 px-1.5 py-0">
                    <Sparkles className="h-2.5 w-2.5 mr-1" />
                    FantasyCalc
                  </Badge>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-background/50 dark:bg-background/30 px-3 py-1.5 rounded-lg border">
                <Target className="h-4 w-4 text-muted-foreground" />
                <label className="text-sm font-medium text-foreground">League:</label>
                <select
                  value={leagueType}
                  onChange={(e) => setLeagueType(e.target.value as 'redraft' | 'dynasty')}
                  className="px-2 py-1 border-0 rounded-md bg-transparent text-sm font-semibold focus:outline-none focus:ring-0 cursor-pointer"
                >
                  <option value="redraft">Redraft</option>
                  <option value="dynasty">Dynasty</option>
                </select>
              </div>
              <ThemeToggle />
              <Button variant="ghost" size="icon" onClick={onClose} className="hover:bg-destructive/10 hover:text-destructive">
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-3">
            {/* Giving Side */}
            <Card className="p-3 border-2 border-destructive/20 dark:border-destructive/30 bg-gradient-to-br from-destructive/5 to-background dark:from-destructive/10 dark:to-background shadow-lg hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <div className="p-1.5 rounded-lg bg-destructive/10 dark:bg-destructive/20">
                    <TrendingDown className="h-4 w-4 text-destructive" />
                  </div>
                  <h3 className="font-bold text-lg text-destructive">You Give</h3>
                </div>
                <Badge variant="outline" className="text-destructive border-destructive/30 bg-destructive/10 font-semibold text-sm px-2 py-0.5">
                  {getTotalValue(givingPlayers).toLocaleString()}
                </Badge>
              </div>

              <div className="space-y-2 mb-2 min-h-[100px] max-h-[200px] overflow-y-auto custom-scrollbar">
                {givingPlayers.length === 0 ? (
                  <div className="text-center text-muted-foreground py-6 border-2 border-dashed border-destructive/20 rounded-lg bg-destructive/5 dark:bg-destructive/10">
                    <TrendingDown className="h-6 w-6 mx-auto mb-1 opacity-50" />
                    <p className="text-xs font-medium">No players selected</p>
                    <p className="text-xs mt-0.5">Click "Add to Give" to add players</p>
                  </div>
                ) : (
                  givingPlayers.map((player) => renderPlayerCard(player, "give"))
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-destructive/10">
                <div className="flex items-center gap-1.5">
                  <BarChart3 className="h-3.5 w-3.5 text-muted-foreground" />
                  <p className="text-xs font-medium text-foreground">
                    Proj: <span className="text-destructive font-bold">{getTotalPoints(givingPlayers).toFixed(1)}</span>
                  </p>
                </div>
              </div>
            </Card>

            {/* Receiving Side */}
            <Card className="p-3 border-2 border-secondary/20 dark:border-secondary/30 bg-gradient-to-br from-secondary/5 to-background dark:from-secondary/10 dark:to-background shadow-lg hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <div className="p-1.5 rounded-lg bg-secondary/10 dark:bg-secondary/20">
                    <TrendingUp className="h-4 w-4 text-secondary" />
                  </div>
                  <h3 className="font-bold text-lg text-secondary">You Receive</h3>
                </div>
                <Badge variant="outline" className="text-secondary border-secondary/30 bg-secondary/10 font-semibold text-sm px-2 py-0.5">
                  {getTotalValue(receivingPlayers).toLocaleString()}
                </Badge>
              </div>

              <div className="space-y-2 mb-2 min-h-[100px] max-h-[200px] overflow-y-auto custom-scrollbar">
                {receivingPlayers.length === 0 ? (
                  <div className="text-center text-muted-foreground py-6 border-2 border-dashed border-secondary/20 rounded-lg bg-secondary/5 dark:bg-secondary/10">
                    <TrendingUp className="h-6 w-6 mx-auto mb-1 opacity-50" />
                    <p className="text-xs font-medium">No players selected</p>
                    <p className="text-xs mt-0.5">Click "Add to Receive" to add players</p>
                  </div>
                ) : (
                  receivingPlayers.map((player) => renderPlayerCard(player, "receive"))
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-secondary/10">
                <div className="flex items-center gap-1.5">
                  <BarChart3 className="h-3.5 w-3.5 text-muted-foreground" />
                  <p className="text-xs font-medium text-foreground">
                    Proj: <span className="text-secondary font-bold">{getTotalPoints(receivingPlayers).toFixed(1)}</span>
                  </p>
                </div>
              </div>
            </Card>
          </div>

          {(givingPlayers.length > 0 || receivingPlayers.length > 0) && (
            <Card className={`p-3 mb-3 border-2 ${
              verdict.verdict === "Good for You" 
                ? "border-secondary/30 bg-gradient-to-r from-secondary/10 to-secondary/5" 
                : verdict.verdict === "Favors Opponent"
                ? "border-destructive/30 bg-gradient-to-r from-destructive/10 to-destructive/5"
                : "border-primary/30 bg-gradient-to-r from-primary/10 to-primary/5"
            } shadow-lg animate-in slide-in-from-bottom-4 duration-500`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg ${
                    verdict.verdict === "Good for You" 
                      ? "bg-secondary/20" 
                      : verdict.verdict === "Favors Opponent"
                      ? "bg-destructive/20"
                      : "bg-primary/20"
                  }`}>
                    <VerdictIcon className={`h-5 w-5 ${verdict.color} animate-pulse`} />
                  </div>
                  <div>
                    <span className={`font-bold text-lg ${verdict.color} block`}>{verdict.verdict}</span>
                    <span className="text-xs text-muted-foreground">Trade Analysis</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground mb-0.5">Value Difference</div>
                  <div className={`text-xl font-bold ${
                    getTotalValue(receivingPlayers) - getTotalValue(givingPlayers) > 0
                      ? "text-secondary"
                      : getTotalValue(receivingPlayers) - getTotalValue(givingPlayers) < 0
                      ? "text-destructive"
                      : "text-primary"
                  }`}>
                    {getTotalValue(receivingPlayers) - getTotalValue(givingPlayers) > 0 ? "+" : ""}
                    {(getTotalValue(receivingPlayers) - getTotalValue(givingPlayers)).toLocaleString()}
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Player Search and Selection */}
          <Card className="p-3 border-2 shadow-lg">
            <div className="flex gap-2 mb-2">
              <Button
                variant={activeTab === "give" ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab("give")}
                className={`transition-all text-xs h-8 ${
                  activeTab === "give" 
                    ? "bg-destructive hover:bg-destructive/90 shadow-md" 
                    : "hover:bg-destructive/10 hover:border-destructive/30"
                }`}
              >
                <TrendingDown className="h-3.5 w-3.5 mr-1.5" />
                Add to Give
              </Button>
              <Button
                variant={activeTab === "receive" ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab("receive")}
                className={`transition-all text-xs h-8 ${
                  activeTab === "receive" 
                    ? "bg-secondary hover:bg-secondary/90 shadow-md" 
                    : "hover:bg-secondary/10 hover:border-secondary/30"
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5 mr-1.5" />
                Add to Receive
              </Button>
            </div>

            <div className="flex gap-2 mb-2">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search by name, team, or position..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 h-9 border-2 focus:border-primary transition-colors text-sm"
                />
              </div>
              <select
                value={positionFilter}
                onChange={(e) => setPositionFilter(e.target.value)}
                className="px-3 py-2 border-2 rounded-md bg-background text-xs font-medium focus:outline-none focus:border-primary transition-colors cursor-pointer h-9"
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
              <p className="text-xs text-muted-foreground mb-1.5">
                Showing {filteredPlayers.length} results {positionFilter !== "ALL" && `for ${positionFilter}`}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-[200px] overflow-y-auto custom-scrollbar">
              {filteredPlayers.map((player) => (
                <Button
                  key={player.id}
                  variant="ghost"
                  className="justify-start p-2 h-auto hover:bg-accent/50 border border-transparent hover:border-primary/20 transition-all rounded-lg text-left"
                  onClick={() => addPlayer(player)}
                >
                  <div className="text-left w-full">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="font-semibold text-xs truncate flex-1">{player.name}</p>
                      <div className="flex items-center gap-0.5 shrink-0 ml-1">
                        {player.analytics.isTrending && (
                          <Badge variant="outline" className="text-xs text-primary border-primary/30 px-0.5 py-0">
                            🔥
                          </Badge>
                        )}
                        <Badge className={`text-xs px-0.5 py-0 ${getInjuryStatusColor(player.injuryStatus)}`}>
                          {(player.injuryStatus || "healthy").toLowerCase() === "healthy" ? "✓" : "!"}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {player.position} • {player.team} • <span className="font-semibold text-foreground">{player.value.toLocaleString()}</span>
                      {player.age && ` • ${player.age}y`}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {player.matchupDifficulty} • Proj: {player.projectedPoints}pts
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
          <div className="flex gap-2 mt-3 pt-3 border-t sticky bottom-0 bg-card">
            <Button
              onClick={handleAnalyze}
              disabled={givingPlayers.length === 0 && receivingPlayers.length === 0}
              className="flex-1 bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 text-white font-semibold shadow-lg hover:shadow-xl transition-all h-10 text-sm"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Get AI Analysis
            </Button>
            <Button variant="outline" onClick={onClose} className="px-4 h-10 border-2 text-sm">
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
