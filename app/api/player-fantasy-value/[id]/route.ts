import { type NextRequest, NextResponse } from "next/server"

const FANTASY_PLAYER_RANKINGS = {
  // Elite Tier (90-100)
  "4046": { name: "Christian McCaffrey", position: "RB", team: "SF", value: 100 },
  "4035": { name: "Josh Allen", position: "QB", team: "BUF", value: 95 },
  "5849": { name: "CeeDee Lamb", position: "WR", team: "DAL", value: 94 },
  "6797": { name: "Tyreek Hill", position: "WR", team: "MIA", value: 93 },
  "7564": { name: "Saquon Barkley", position: "RB", team: "PHI", value: 92 },
  "9226": { name: "Bijan Robinson", position: "RB", team: "ATL", value: 91 },
  "4984": { name: "Stefon Diggs", position: "WR", team: "HOU", value: 90 },

  // Tier 1 (80-89)
  "4017": { name: "Derrick Henry", position: "RB", team: "BAL", value: 89 },
  "6943": { name: "Ja'Marr Chase", position: "WR", team: "CIN", value: 88 },
  "4866": { name: "Davante Adams", position: "WR", team: "NYJ", value: 87 },
  "6945": { name: "Jonathan Taylor", position: "RB", team: "IND", value: 86 },
  "4881": { name: "Travis Kelce", position: "TE", team: "KC", value: 85 },
  "4039": { name: "Lamar Jackson", position: "QB", team: "BAL", value: 84 },
  "9493": { name: "Breece Hall", position: "RB", team: "NYJ", value: 83 },
  "7553": { name: "A.J. Brown", position: "WR", team: "PHI", value: 82 },
  "6955": { name: "Amon-Ra St. Brown", position: "WR", team: "DET", value: 81 },
  "4098": { name: "Aaron Jones", position: "RB", team: "MIN", value: 80 },

  // Tier 2 (70-79)
  "4983": { name: "Mike Evans", position: "WR", team: "TB", value: 79 },
  "6938": { name: "DK Metcalf", position: "WR", team: "SEA", value: 78 },
  "4029": { name: "Dak Prescott", position: "QB", team: "DAL", value: 77 },
  "9488": { name: "Kenneth Walker III", position: "RB", team: "SEA", value: 76 },
  "6826": { name: "DeVonta Smith", position: "WR", team: "PHI", value: 75 },
  "4962": { name: "Mark Andrews", position: "TE", team: "BAL", value: 74 },
  "9229": { name: "Drake London", position: "WR", team: "ATL", value: 73 },
  "6904": { name: "Tee Higgins", position: "WR", team: "CIN", value: 72 },
  "4040": { name: "Patrick Mahomes", position: "QB", team: "KC", value: 71 },
  "9491": { name: "Jaylen Waddle", position: "WR", team: "MIA", value: 70 },

  // Tier 3 (60-69)
  "4988": { name: "Chris Godwin", position: "WR", team: "TB", value: 69 },
  "6797": { name: "Terry McLaurin", position: "WR", team: "WAS", value: 68 },
  "4663": { name: "Alvin Kamara", position: "RB", team: "NO", value: 67 },
  "9238": { name: "Garrett Wilson", position: "WR", team: "NYJ", value: 66 },
  "4036": { name: "Joe Burrow", position: "QB", team: "CIN", value: 65 },
  "6945": { name: "D'Andre Swift", position: "RB", team: "CHI", value: 64 },
  "4951": { name: "George Kittle", position: "TE", team: "SF", value: 63 },
  "9240": { name: "Chris Olave", position: "WR", team: "NO", value: 62 },
  "4881": { name: "Cooper Kupp", position: "WR", team: "LAR", value: 61 },
  "9495": { name: "Isiah Pacheco", position: "RB", team: "KC", value: 60 },

  // Additional players (50-59)
  "6945": { name: "Najee Harris", position: "RB", team: "PIT", value: 59 },
  "9226": { name: "George Pickens", position: "WR", team: "PIT", value: 58 },
  "4035": { name: "Tua Tagovailoa", position: "QB", team: "MIA", value: 57 },
  "9488": { name: "Rachaad White", position: "RB", team: "TB", value: 56 },
  "6826": { name: "Amari Cooper", position: "WR", team: "CLE", value: 55 },
  "4962": { name: "T.J. Hockenson", position: "TE", team: "MIN", value: 54 },
  "9229": { name: "Jayden Reed", position: "WR", team: "GB", value: 53 },
  "6904": { name: "Calvin Ridley", position: "WR", team: "TEN", value: 52 },
  "4040": { name: "Jalen Hurts", position: "QB", team: "PHI", value: 51 },
  "9491": { name: "Tank Dell", position: "WR", team: "HOU", value: 50 },
}

let DYNAMIC_RANKINGS_CACHE = null
let CACHE_TIMESTAMP = null
const CACHE_DURATION = 30 * 60 * 1000 // 30 minutes

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const playerId = params.id

    console.log(`[v0] Getting value for player ID: ${playerId}`)

    const dynamicPlayer = await getDynamicPlayerValue(playerId)
    if (dynamicPlayer) {
      console.log(`[v0] Dynamic value for ${playerId}: ${dynamicPlayer.fantasyValue}`)
      return NextResponse.json({
        ...dynamicPlayer,
        dataSource: "Dynamic Rankings",
        usingFallback: false,
      })
    }

    // Fall back to static rankings
    const playerData = FANTASY_PLAYER_RANKINGS[playerId as keyof typeof FANTASY_PLAYER_RANKINGS]

    if (playerData) {
      console.log(`[v0] Static value for ${playerId} (${playerData.name}): ${playerData.value}`)
      return NextResponse.json({
        playerId,
        playerName: playerData.name,
        position: playerData.position,
        team: playerData.team,
        fantasyValue: playerData.value,
        usingFallback: false,
        dataSource: "Static 2024 Consensus Rankings",
        tier: getTierName(playerData.value),
      })
    }

    const fallbackValue = getFallbackValueByPosition(playerId)
    console.log(`[v0] Fallback value for ${playerId}: ${fallbackValue}`)

    return NextResponse.json({
      playerId,
      fantasyValue: fallbackValue,
      usingFallback: true,
      fallbackReason: "Player not in top rankings",
      dataSource: "Position-based estimate",
    })
  } catch (error) {
    console.error("Error getting player value:", error)

    return NextResponse.json({
      playerId: params.id,
      fantasyValue: 25,
      usingFallback: true,
      fallbackReason: "API error",
    })
  }
}

async function getDynamicPlayerValue(playerId: string) {
  const now = Date.now()
  if (!DYNAMIC_RANKINGS_CACHE || !CACHE_TIMESTAMP || now - CACHE_TIMESTAMP > CACHE_DURATION) {
    // Try to fetch fresh rankings
    try {
      console.log(`[v0] Fetching fresh dynamic rankings for player ${playerId}`)
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/rankings/update`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ source: "fantasypros" }),
        },
      )

      if (response.ok) {
        const data = await response.json()
        DYNAMIC_RANKINGS_CACHE = data.data.rankings
        CACHE_TIMESTAMP = now
        console.log(`[v0] Updated dynamic rankings cache with ${Object.keys(DYNAMIC_RANKINGS_CACHE).length} players`)
      } else {
        console.log(`[v0] Dynamic rankings fetch failed with status: ${response.status}`)
      }
    } catch (error) {
      console.log("[v0] Failed to fetch dynamic rankings, using cache or static fallback:", error)
    }
  }

  if (DYNAMIC_RANKINGS_CACHE && DYNAMIC_RANKINGS_CACHE[playerId]) {
    const player = DYNAMIC_RANKINGS_CACHE[playerId]
    console.log(`[v0] Found dynamic ranking for ${playerId}: ${player.name} = ${player.value}`)
    return {
      playerId,
      playerName: player.name,
      fantasyValue: player.value,
      rank: player.rank,
      tier: getTierName(player.value),
      lastUpdated: CACHE_TIMESTAMP,
    }
  }

  console.log(`[v0] No dynamic ranking found for player ${playerId}`)
  return null
}

function getTierName(value: number): string {
  if (value >= 90) return "Elite"
  if (value >= 80) return "Tier 1"
  if (value >= 70) return "Tier 2"
  if (value >= 60) return "Tier 3"
  if (value >= 50) return "Tier 4"
  return "Tier 5+"
}

function getFallbackValueByPosition(playerId: string): number {
  // Simple position-based estimates for unranked players
  const positionEstimates = {
    QB: 35,
    RB: 30,
    WR: 25,
    TE: 20,
    K: 10,
    DEF: 15,
  }

  // Default to WR value if position unknown
  return positionEstimates.WR
}
