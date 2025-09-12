import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const currentSeason = new Date().getFullYear()

    // Fetch season stats from Sleeper API
    const response = await fetch(
      `https://api.sleeper.app/v1/stats/nfl/regular/${currentSeason}`,
      { next: { revalidate: 3600 } }, // Cache for 1 hour
    )

    if (!response.ok) {
      throw new Error(`Failed to fetch ${currentSeason} season stats`)
    }

    const seasonStats = await response.json()

    // Transform the data to include fantasy points calculation
    const playersWithFantasyPoints = Object.entries(seasonStats).map(([playerId, stats]: [string, any]) => ({
      playerId,
      season: currentSeason,
      stats,
      fantasyPoints: calculateFantasyPoints(stats),
      gamesPlayed: stats.gp || 0,
      averagePerGame: stats.gp ? calculateFantasyPoints(stats) / stats.gp : 0,
    }))

    // Sort by fantasy points descending
    playersWithFantasyPoints.sort((a, b) => b.fantasyPoints - a.fantasyPoints)

    return NextResponse.json({
      season: currentSeason,
      players: playersWithFantasyPoints,
      totalPlayers: playersWithFantasyPoints.length,
      topPerformers: playersWithFantasyPoints.slice(0, 50),
    })
  } catch (error) {
    console.error("Error fetching season stats:", error)
    return NextResponse.json({ error: "Failed to fetch season stats" }, { status: 500 })
  }
}

function calculateFantasyPoints(stats: any): number {
  if (!stats) return 0

  let points = 0

  // Passing stats (1 point per 25 yards, 4 points per TD, -2 per INT)
  points += (stats.pass_yd || 0) * 0.04
  points += (stats.pass_td || 0) * 4
  points -= (stats.pass_int || 0) * 2

  // Rushing stats (1 point per 10 yards, 6 points per TD)
  points += (stats.rush_yd || 0) * 0.1
  points += (stats.rush_td || 0) * 6

  // Receiving stats (1 point per 10 yards, 6 points per TD, 1 point per reception in PPR)
  points += (stats.rec_yd || 0) * 0.1
  points += (stats.rec_td || 0) * 6
  points += (stats.rec || 0) * 1 // PPR scoring

  // Fumbles (-2 points)
  points -= (stats.fum_lost || 0) * 2

  // Kicker stats
  points += (stats.fgm || 0) * 3
  points += (stats.xpm || 0) * 1

  // Defense stats (simplified)
  if (stats.def_td) points += stats.def_td * 6
  if (stats.def_int) points += stats.def_int * 2
  if (stats.def_fr) points += stats.def_fr * 2
  if (stats.def_sack) points += stats.def_sack * 1

  return Math.round(points * 10) / 10
}
