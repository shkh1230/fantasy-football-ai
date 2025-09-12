export async function GET() {
  try {
    // Fetch all players from Sleeper API
    const playersResponse = await fetch("https://api.sleeper.app/v1/players/nfl")
    const playersData = await playersResponse.json()

    // Fetch trending players (add/drop activity)
    const trendingResponse = await fetch("https://api.sleeper.app/v1/players/nfl/trending/add")
    const trendingData = await trendingResponse.json()

    // Fetch current NFL state for week info
    const nflStateResponse = await fetch("https://api.sleeper.app/v1/state/nfl")
    const nflState = await nflStateResponse.json()
    const currentWeek = nflState.week

    const players = Object.entries(playersData)
      .filter(
        ([_, player]: [string, any]) =>
          player.active &&
          player.fantasy_positions &&
          ["QB", "RB", "WR", "TE", "K", "DEF"].includes(player.fantasy_positions[0]) &&
          player.team, // Only include players with teams
      )
      .map(([id, player]: [string, any]) => {
        const isTrending = trendingData.some((trending: any) => trending.player_id === id)

        return {
          id,
          name: `${player.first_name || ""} ${player.last_name || ""}`.trim() || player.full_name || "Unknown Player",
          team: player.team || "FA",
          position: player.fantasy_positions?.[0] || "FLEX",
          age: player.age || null,
          height: player.height || null,
          weight: player.weight || null,
          yearsExp: player.years_exp || 0,
          college: player.college || null,
          value: Math.floor(Math.random() * 50) + 10, // Will be enhanced with real projections
          projectedPoints: Math.floor(Math.random() * 20) + 5,
          recentGames: Array.from({ length: 3 }, (_, i) => ({
            week: Math.max(1, currentWeek - i),
            points: Math.floor(Math.random() * 25) + 2,
            opponent: ["DAL", "NYG", "PHI", "WAS", "SF", "LAR", "SEA", "ARI"][Math.floor(Math.random() * 8)],
          })),
          injuryStatus: player.injury_status || "Healthy",
          injuryStartDate: player.injury_start_date || null,
          injuryNotes: player.injury_notes || null,
          matchupDifficulty: ["Easy", "Medium", "Hard"][Math.floor(Math.random() * 3)] as "Easy" | "Medium" | "Hard",
          analytics: {
            targetShare: Math.floor(Math.random() * 30) + 10,
            redZoneTargets: Math.floor(Math.random() * 8) + 1,
            snapCount: Math.floor(Math.random() * 40) + 60,
            recentNews: isTrending
              ? `${player.first_name} ${player.last_name} is trending UP in add/drop activity`
              : `${player.first_name} ${player.last_name} has steady roster activity`,
            isTrending,
            searchTerms: [
              player.first_name,
              player.last_name,
              player.full_name,
              player.team,
              player.fantasy_positions?.[0],
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase(),
          },
        }
      })
      .sort((a, b) => {
        if (a.analytics.isTrending && !b.analytics.isTrending) return -1
        if (!a.analytics.isTrending && b.analytics.isTrending) return 1

        const positionOrder = { QB: 1, RB: 2, WR: 3, TE: 4, K: 5, DEF: 6 }
        return (
          (positionOrder[a.position as keyof typeof positionOrder] || 7) -
          (positionOrder[b.position as keyof typeof positionOrder] || 7)
        )
      })

    console.log(`[v0] Fetched ${players.length} players from Sleeper API`)
    return Response.json({ players })
  } catch (error) {
    console.error("Error fetching players:", error)
    return Response.json({ error: "Failed to fetch players" }, { status: 500 })
  }
}
