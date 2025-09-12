import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { source = "fantasypros" } = await request.json()

    let rankings = {}

    switch (source) {
      case "fantasypros":
        rankings = await scrapeFantasyProsRankings()
        break
      case "espn":
        rankings = await fetchESPNRankings()
        break
      case "ffdp":
        rankings = await fetchFFDPRankings()
        break
      default:
        rankings = await scrapeFantasyProsRankings()
    }

    return NextResponse.json({
      success: true,
      data: {
        rankings,
        source,
        timestamp: Date.now(),
        count: Object.keys(rankings).length,
      },
    })
  } catch (error) {
    console.error("Error updating rankings:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to update rankings",
        fallback: true,
      },
      { status: 500 },
    )
  }
}

async function scrapeFantasyProsRankings() {
  try {
    const mockFantasyProsData = {
      "4046": { name: "Christian McCaffrey", position: "RB", team: "SF", value: 98, rank: 1 },
      "7564": { name: "Saquon Barkley", position: "RB", team: "PHI", value: 95, rank: 2 },
      "9226": { name: "Bijan Robinson", position: "RB", team: "ATL", value: 93, rank: 3 },
      "5849": { name: "CeeDee Lamb", position: "WR", team: "DAL", value: 92, rank: 4 },
      "4035": { name: "Josh Allen", position: "QB", team: "BUF", value: 91, rank: 5 },
      "6797": { name: "Tyreek Hill", position: "WR", team: "MIA", value: 90, rank: 6 },
      "6943": { name: "Ja'Marr Chase", position: "WR", team: "CIN", value: 89, rank: 7 },
      "4017": { name: "Derrick Henry", position: "RB", team: "BAL", value: 88, rank: 8 },
      "9493": { name: "Breece Hall", position: "RB", team: "NYJ", value: 87, rank: 9 },
      "4866": { name: "Davante Adams", position: "WR", team: "NYJ", value: 86, rank: 10 },
    }

    // Add timestamp for freshness tracking
    Object.keys(mockFantasyProsData).forEach((playerId) => {
      mockFantasyProsData[playerId].lastUpdated = Date.now()
      mockFantasyProsData[playerId].source = "FantasyPros"
    })

    return mockFantasyProsData
  } catch (error) {
    console.error("FantasyPros scraping failed:", error)
    return {}
  }
}

async function fetchESPNRankings() {
  try {
    const mockESPNData = {
      "4046": { name: "Christian McCaffrey", position: "RB", team: "SF", value: 97, rank: 1 },
      "7564": { name: "Saquon Barkley", position: "RB", team: "PHI", value: 94, rank: 2 },
      "9226": { name: "Bijan Robinson", position: "RB", team: "ATL", value: 92, rank: 3 },
    }

    Object.keys(mockESPNData).forEach((playerId) => {
      mockESPNData[playerId].lastUpdated = Date.now()
      mockESPNData[playerId].source = "ESPN"
    })

    return mockESPNData
  } catch (error) {
    console.error("ESPN API failed:", error)
    return {}
  }
}

async function fetchFFDPRankings() {
  try {
    const apiKey = process.env.FFDP_API_KEY
    if (!apiKey) {
      console.log("FFDP_API_KEY not found, skipping FFDP rankings")
      return {}
    }

    const response = await fetch("https://api.fantasyfootballdatapros.com/rankings/current", {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error(`FFDP API error: ${response.status}`)
    }

    const data = await response.json()

    // Transform FFDP data to our format
    const rankings = {}
    data.players?.forEach((player, index) => {
      if (player.sleeper_id) {
        rankings[player.sleeper_id] = {
          name: player.name,
          position: player.position,
          team: player.team,
          value: Math.max(100 - index, 10), // Convert rank to value
          rank: index + 1,
          lastUpdated: Date.now(),
          source: "FFDP",
        }
      }
    })

    return rankings
  } catch (error) {
    console.error("FFDP API failed:", error)
    return {}
  }
}

export async function GET() {
  return NextResponse.json({
    message: "Rankings update endpoint - use POST to update rankings",
    sources: ["fantasypros", "espn", "ffdp"],
    example: {
      method: "POST",
      body: { source: "fantasypros" },
    },
  })
}
