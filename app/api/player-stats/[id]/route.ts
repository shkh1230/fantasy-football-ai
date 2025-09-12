export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const playerId = params.id

    // Fetch specific player data from Sleeper
    const playerResponse = await fetch(`https://api.sleeper.app/v1/players/nfl`)
    const playersData = await playerResponse.json()
    const player = playersData[playerId]

    if (!player) {
      return Response.json({ error: "Player not found" }, { status: 404 })
    }

    // Fetch current week stats (you'd need to get current NFL week)
    const currentWeek = 15 // This should be dynamic
    const statsResponse = await fetch(
      `https://api.sleeper.app/v1/stats/nfl/regular/${new Date().getFullYear()}/${currentWeek}`,
    )
    const statsData = await statsResponse.json()

    const playerStats = statsData[playerId] || {}

    return Response.json({
      player: {
        id: playerId,
        name: `${player.first_name} ${player.last_name}`,
        team: player.team,
        position: player.fantasy_positions?.[0],
        stats: playerStats,
        injuryStatus: player.injury_status || "Healthy",
        age: player.age,
        yearsExp: player.years_exp,
      },
    })
  } catch (error) {
    console.error("Error fetching player stats:", error)
    return Response.json({ error: "Failed to fetch player stats" }, { status: 500 })
  }
}
