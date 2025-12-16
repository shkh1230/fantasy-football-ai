import { NextRequest, NextResponse } from "next/server"

// Simple in-memory cache for players data
const playersCache = new Map<string, { data: any; expiresAt: number }>()

const getCachedPlayers = (key: string) => {
  const cached = playersCache.get(key)
  if (!cached) return null
  if (Date.now() > cached.expiresAt) {
    playersCache.delete(key)
    return null
  }
  return cached.data
}

const setCachedPlayers = (key: string, data: any, ttlMs: number) => {
  playersCache.set(key, { data, expiresAt: Date.now() + ttlMs })
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search") || ""
    const position = searchParams.get("position") || ""

    // If no search term, return all active players (for trade analyzer)
    if (!search || search.length < 2) {
      // Check cache for filtered active players first (faster)
      const activePlayersKey = `active_players_${position || 'all'}`
      let activePlayers = getCachedPlayers(activePlayersKey)
      
      if (activePlayers) {
        console.log(`Returning ${activePlayers.length} cached active players`)
        return NextResponse.json({ players: activePlayers })
      }

      // Check cache for all players
      const allPlayersKey = "all_players"
      let allPlayers = getCachedPlayers(allPlayersKey)
      
      if (!allPlayers) {
        const response = await fetch("https://api.sleeper.app/v1/players/nfl")
        if (!response.ok) {
          throw new Error(`Sleeper API error: ${response.status}`)
        }
        allPlayers = await response.json()
        setCachedPlayers(allPlayersKey, allPlayers, 6 * 60 * 60 * 1000) // 6 hours
      }

      // Return all active players with better filtering
      activePlayers = Object.values(allPlayers)
        .filter((player: any) => {
          // More comprehensive active player check
          const isActive = player.status === "Active" || 
                          player.status === "Injured Reserve" ||
                          player.status === "Practice Squad" ||
                          player.status === "Reserve/COVID-19"
          
          // Exclude clearly retired players
          const isNotRetired = player.status !== "Retired" && 
                              player.status !== "Inactive" &&
                              player.status !== "Suspended" &&
                              player.status !== "Reserve/Left Squad" &&
                              player.status !== "Reserve/Did Not Report" &&
                              player.status !== "Reserve/Future" &&
                              player.status !== "Reserve/PUP" &&
                              player.status !== "Reserve/Non-Football Injury" &&
                              player.status !== "Reserve/Non-Football Illness"
          
          // Must have a current team (not null/empty)
          const hasTeam = player.team && player.team !== "" && player.team !== null
          
          // Must have a valid position
          const hasPosition = player.position && 
                            ["QB", "RB", "WR", "TE", "K", "DEF"].includes(player.position)
          
          // Age check - exclude very old players (likely retired)
          const isReasonableAge = !player.age || (player.age >= 20 && player.age <= 45)
          
          const matchesPosition = !position || player.position === position
          
          return isActive && isNotRetired && hasTeam && hasPosition && isReasonableAge && matchesPosition
        })
        .map((player: any) => ({
          player_id: player.player_id,
          full_name: player.full_name,
          position: player.position,
          team: player.team || player.active_team || "",
          status: player.status,
          injury_status: player.injury_status || player.injury_status_recent || "",
          injury_body_part: player.injury_body_part || "",
          age: player.age,
          years_exp: player.years_exp,
          college: player.college,
        }))
        .sort((a: any, b: any) => {
          // Sort by position priority and then by name
          const positionOrder = { QB: 1, RB: 2, WR: 3, TE: 4, K: 5, DEF: 6 }
          const aOrder = positionOrder[a.position as keyof typeof positionOrder] || 7
          const bOrder = positionOrder[b.position as keyof typeof positionOrder] || 7
          
          if (aOrder !== bOrder) return aOrder - bOrder
          return a.full_name.localeCompare(b.full_name)
        })
        // Remove the 500 limit - return all valid players

      console.log(`Returning ${activePlayers.length} active players`)
      
      // Cache the filtered active players for 1 hour (much faster on subsequent requests)
      setCachedPlayers(activePlayersKey, activePlayers, 60 * 60 * 1000) // 1 hour
      
      return NextResponse.json({ players: activePlayers })
    }

    // Check cache first for search results
    const cacheKey = `players_${search}_${position}`
    const cached = getCachedPlayers(cacheKey)
    if (cached) {
      return NextResponse.json({ players: cached })
    }

    // Fetch all players from Sleeper (cached for 6 hours)
    const allPlayersKey = "all_players"
    let allPlayers = getCachedPlayers(allPlayersKey)
    
    if (!allPlayers) {
      const response = await fetch("https://api.sleeper.app/v1/players/nfl")
      if (!response.ok) {
        throw new Error(`Sleeper API error: ${response.status}`)
      }
      allPlayers = await response.json()
      setCachedPlayers(allPlayersKey, allPlayers, 6 * 60 * 60 * 1000) // 6 hours
    }

    // Filter players based on search term and position
    const searchLower = search.toLowerCase()
    const filteredPlayers = Object.values(allPlayers)
      .filter((player: any) => {
        const fullName = (player.full_name || "").toLowerCase()
        const firstName = (player.first_name || "").toLowerCase()
        const lastName = (player.last_name || "").toLowerCase()
        
        // Check if search term matches any part of the name
        const matchesSearch = fullName.includes(searchLower) || 
                            firstName.includes(searchLower) || 
                            lastName.includes(searchLower)
        
        // Check position filter
        const matchesPosition = !position || player.position === position
        
        // More comprehensive active player check (same as above)
        const isActive = player.status === "Active" || 
                        player.status === "Injured Reserve" ||
                        player.status === "Practice Squad" ||
                        player.status === "Reserve/COVID-19"
        
        const isNotRetired = player.status !== "Retired" && 
                            player.status !== "Inactive" &&
                            player.status !== "Suspended" &&
                            player.status !== "Reserve/Left Squad" &&
                            player.status !== "Reserve/Did Not Report" &&
                            player.status !== "Reserve/Future" &&
                            player.status !== "Reserve/PUP" &&
                            player.status !== "Reserve/Non-Football Injury" &&
                            player.status !== "Reserve/Non-Football Illness"
        
        const hasTeam = player.team && player.team !== "" && player.team !== null
        const hasPosition = player.position && 
                          ["QB", "RB", "WR", "TE", "K", "DEF"].includes(player.position)
        const isReasonableAge = !player.age || (player.age >= 20 && player.age <= 45)
        
        return matchesSearch && matchesPosition && isActive && isNotRetired && hasTeam && hasPosition && isReasonableAge
      })
      .map((player: any) => ({
        player_id: player.player_id,
        full_name: player.full_name,
        position: player.position,
        team: player.team || player.active_team || "",
        status: player.status,
        injury_status: player.injury_status || player.injury_status_recent || "",
        injury_body_part: player.injury_body_part || "",
      }))
      .sort((a: any, b: any) => {
        // Sort by relevance: exact matches first, then by name
        const aExact = a.full_name.toLowerCase().startsWith(searchLower)
        const bExact = b.full_name.toLowerCase().startsWith(searchLower)
        
        if (aExact && !bExact) return -1
        if (!aExact && bExact) return 1
        
        return a.full_name.localeCompare(b.full_name)
      })
      .slice(0, 20) // Limit to 20 results

    // Cache the filtered results for 5 minutes
    setCachedPlayers(cacheKey, filteredPlayers, 5 * 60 * 1000)

    return NextResponse.json({ players: filteredPlayers })
  } catch (error) {
    console.error("Players API error:", error)
    return NextResponse.json({ error: "Failed to fetch players" }, { status: 500 })
  }
}