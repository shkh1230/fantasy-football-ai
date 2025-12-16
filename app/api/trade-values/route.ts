import { NextRequest, NextResponse } from "next/server"

// In-memory cache for trade values
const tradeValuesCache = new Map<string, { data: any; expiresAt: number }>()

const getCachedValue = (key: string) => {
  const cached = tradeValuesCache.get(key)
  if (!cached) return null
  if (Date.now() > cached.expiresAt) {
    tradeValuesCache.delete(key)
    return null
  }
  return cached.data
}

const setCachedValue = (key: string, data: any, ttlMs: number) => {
  tradeValuesCache.set(key, { data, expiresAt: Date.now() + ttlMs })
}

// Normalize player names for matching (handles variations like "DK Metcalf" vs "D.K. Metcalf")
const normalizePlayerName = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/\./g, '') // Remove periods
    .replace(/\s+/g, ' ') // Normalize whitespace
    .replace(/\s+iii$/i, '') // Remove "III" suffix
    .replace(/\s+ii$/i, '') // Remove "II" suffix
    .replace(/\s+jr\.?$/i, '') // Remove "Jr" suffix
    .replace(/\s+sr\.?$/i, '') // Remove "Sr" suffix
    .trim()
}

// Find matching player name with fuzzy matching
const findMatchingPlayer = (targetName: string, playerNames: string[]): string | null => {
  const normalizedTarget = normalizePlayerName(targetName)
  
  // Exact match first
  for (const name of playerNames) {
    if (normalizePlayerName(name) === normalizedTarget) {
      return name
    }
  }
  
  // Fuzzy match - check if names are similar (handles common variations)
  for (const name of playerNames) {
    const normalized = normalizePlayerName(name)
    // Check if first and last names match (handles middle initials, etc.)
    const targetParts = normalizedTarget.split(' ')
    const nameParts = normalized.split(' ')
    
    if (targetParts.length >= 2 && nameParts.length >= 2) {
      const targetFirst = targetParts[0]
      const targetLast = targetParts[targetParts.length - 1]
      const nameFirst = nameParts[0]
      const nameLast = nameParts[nameParts.length - 1]
      
      if (targetFirst === nameFirst && targetLast === nameLast) {
        return name
      }
    }
  }
  
  return null
}

// Fetch trade values from FantasyCalc API
const fetchFantasyCalcValues = async (isDynasty: boolean, numQbs: number = 1, numTeams: number = 12, ppr: number = 1) => {
  try {
    const url = `https://api.fantasycalc.com/values/current?isDynasty=${isDynasty}&numQbs=${numQbs}&numTeams=${numTeams}&ppr=${ppr}`
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
      },
    })
    
    if (!response.ok) {
      throw new Error(`FantasyCalc API error: ${response.status}`)
    }
    
    return await response.json()
  } catch (error) {
    console.error('Error fetching FantasyCalc values:', error)
    return null
  }
}

// Fetch ADP from FantasyFootballCalculator API
const fetchFFCADP = async (year: number = 2025, teams: number = 12, format: string = 'standard') => {
  try {
    const url = `https://fantasyfootballcalculator.com/api/v1/adp/${format}?teams=${teams}&year=${year}`
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
      },
    })
    
    if (!response.ok) {
      throw new Error(`FFC ADP API error: ${response.status}`)
    }
    
    return await response.json()
  } catch (error) {
    console.error('Error fetching FFC ADP:', error)
    return null
  }
}


// Get tier from value
const getTierFromValue = (value: number): string => {
  if (value >= 8000) return 'Elite'
  if (value >= 5000) return 'Tier 1'
  if (value >= 3000) return 'Tier 2'
  if (value >= 1500) return 'Tier 3'
  if (value >= 500) return 'Tier 4'
  return 'Tier 5+'
}

// Calculate variance from trend data
const calculateVarianceFromTrend = (trend30Day: number, value: number): number => {
  if (!trend30Day || !value) return 0
  const percentChange = Math.abs(trend30Day / value) * 100
  return Math.round(Math.min(percentChange, 50)) // Cap at 50%
}


export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const playerId = searchParams.get('playerId')
    const leagueType = (searchParams.get('leagueType') as 'redraft' | 'dynasty') || 'redraft'
    const position = searchParams.get('position')
    const limit = parseInt(searchParams.get('limit') || '1000')
    const year = parseInt(searchParams.get('year') || '2025')

    // Get multiple players' trade values
    const cacheKey = `trade_values_${leagueType}_${position || 'all'}_${limit}_${year}`
    const cached = getCachedValue(cacheKey)
    if (cached) {
      return NextResponse.json(cached)
    }

    // Fetch trade values from FantasyCalc
    const isDynasty = leagueType === 'dynasty'
    const tradeValuesData = await fetchFantasyCalcValues(isDynasty, 1, 12, 1)
    
    if (!tradeValuesData || !Array.isArray(tradeValuesData)) {
      console.error('Failed to fetch FantasyCalc data or invalid format')
      return NextResponse.json({ 
        error: 'Failed to fetch trade values from FantasyCalc',
        players: [],
        leagueType,
        lastUpdated: Date.now()
      }, { status: 500 })
    }

    // Fetch ADP from FantasyFootballCalculator
    const adpData = await fetchFFCADP(year, 12, 'standard')
    
    // Create ADP map for quick lookup
    const adpMap = new Map<string, number>()
    if (adpData && adpData.players && Array.isArray(adpData.players)) {
      for (const player of adpData.players) {
        if (player.name && player.adp !== undefined) {
          adpMap.set(player.name, player.adp)
        }
      }
    }

    // Get all players from Sleeper API for additional metadata
    let sleeperPlayers: Record<string, any> = {}
    try {
      const allPlayersResponse = await fetch("https://api.sleeper.app/v1/players/nfl")
      if (allPlayersResponse.ok) {
        sleeperPlayers = await allPlayersResponse.json()
      }
    } catch (error) {
      console.warn('Failed to fetch Sleeper players, continuing without metadata:', error)
    }

    // Process trade values and match with Sleeper data
    const processedPlayers = tradeValuesData
      .map((tv: any) => {
        const player = tv.player || {}
        const playerName = player.name || ''
        
        // Find matching Sleeper player
        let sleeperPlayer: any = null
        for (const [sleeperId, sleeperData] of Object.entries(sleeperPlayers)) {
          const sleeperName = (sleeperData as any).full_name || ''
          if (normalizePlayerName(sleeperName) === normalizePlayerName(playerName)) {
            sleeperPlayer = sleeperData
            break
          }
        }

        // Get ADP if available
        const matchedAdpName = findMatchingPlayer(playerName, Array.from(adpMap.keys()))
        const adp = matchedAdpName ? adpMap.get(matchedAdpName) : undefined

        // Calculate variance from trend
        const variance = calculateVarianceFromTrend(tv.trend30Day || 0, tv.value || 0)

        // Determine trade value based on league type
        const redraftValue = isDynasty ? (tv.redraftValue || tv.value || 0) : (tv.value || 0)
        const dynastyValue = isDynasty ? (tv.value || 0) : (tv.combinedValue ? Math.round(tv.combinedValue / 2) : 0)

        return {
          playerId: sleeperPlayer?.player_id || player.id?.toString() || '',
          player_id: sleeperPlayer?.player_id || player.id?.toString() || '',
          name: playerName,
          position: player.position || sleeperPlayer?.position || 'UNKNOWN',
          team: player.maybeTeam || sleeperPlayer?.team || sleeperPlayer?.active_team || '',
          age: player.maybeAge || sleeperPlayer?.age || null,
          redraftValue: Math.round(redraftValue),
          dynastyValue: Math.round(dynastyValue),
          value: Math.round(isDynasty ? dynastyValue : redraftValue), // For backward compatibility
          overallRank: tv.overallRank || 999,
          positionRank: tv.positionRank || 999,
          variance: variance,
          tier: getTierFromValue(isDynasty ? dynastyValue : redraftValue),
          adp: adp,
          adpDifference: adp !== undefined && tv.overallRank ? (tv.overallRank - adp) : undefined,
          trend30Day: tv.trend30Day || 0,
          lastUpdated: Date.now(),
          dataSource: 'FantasyCalc + FFC ADP'
        }
      })
      .filter((p: any) => {
        // Filter by position if specified
        if (position && p.position !== position) return false
        // Filter out players without valid values
        return (p.redraftValue > 0 || p.dynastyValue > 0)
      })
      .slice(0, limit)

    // Sort by value (descending)
    processedPlayers.sort((a: any, b: any) => {
      const aValue = leagueType === 'dynasty' ? a.dynastyValue : a.redraftValue
      const bValue = leagueType === 'dynasty' ? b.dynastyValue : b.redraftValue
      return bValue - aValue
    })

    // If specific playerId requested, find and return that player
    if (playerId) {
      // First try to find in processed players
      let player = processedPlayers.find((p: any) => p.playerId === playerId || p.player_id === playerId)
      
      // If not found, try to get player from Sleeper and match by name
      if (!player) {
        try {
          const sleeperPlayerResponse = await fetch(`https://api.sleeper.app/v1/players/nfl/${playerId}`)
          if (sleeperPlayerResponse.ok) {
            const sleeperPlayer = await sleeperPlayerResponse.json()
            const sleeperPlayerName = sleeperPlayer.full_name || ''
            
            // Find matching trade value by name
            const matchingTv = tradeValuesData.find((tv: any) => {
              const tvName = tv.player?.name || ''
              return normalizePlayerName(tvName) === normalizePlayerName(sleeperPlayerName)
            })
            
            if (matchingTv) {
              const tv = matchingTv
              const playerData = tv.player || {}
              const matchedAdpName = findMatchingPlayer(playerData.name || '', Array.from(adpMap.keys()))
              const adp = matchedAdpName ? adpMap.get(matchedAdpName) : undefined
              const variance = calculateVarianceFromTrend(tv.trend30Day || 0, tv.value || 0)
              const redraftValue = isDynasty ? (tv.redraftValue || tv.value || 0) : (tv.value || 0)
              const dynastyValue = isDynasty ? (tv.value || 0) : (tv.combinedValue ? Math.round(tv.combinedValue / 2) : 0)
              
              player = {
                playerId: playerId,
                player_id: playerId,
                name: playerData.name || sleeperPlayerName,
                position: playerData.position || sleeperPlayer.position || 'UNKNOWN',
                team: playerData.maybeTeam || sleeperPlayer.team || sleeperPlayer.active_team || '',
                age: playerData.maybeAge || sleeperPlayer.age || null,
                redraftValue: Math.round(redraftValue),
                dynastyValue: Math.round(dynastyValue),
                value: Math.round(isDynasty ? dynastyValue : redraftValue),
                overallRank: tv.overallRank || 999,
                positionRank: tv.positionRank || 999,
                variance: variance,
                tier: getTierFromValue(isDynasty ? dynastyValue : redraftValue),
                adp: adp,
                adpDifference: adp !== undefined && tv.overallRank ? (tv.overallRank - adp) : undefined,
                trend30Day: tv.trend30Day || 0,
                lastUpdated: Date.now(),
                dataSource: 'FantasyCalc + FFC ADP'
              }
            }
          }
        } catch (error) {
          console.warn(`Failed to fetch Sleeper player ${playerId}:`, error)
        }
      }
      
      if (player) {
        return NextResponse.json(player)
      }
      return NextResponse.json({ error: 'Player not found in trade values' }, { status: 404 })
    }

    const result = {
      players: processedPlayers,
      leagueType,
      position: position || 'all',
      totalCount: processedPlayers.length,
      year,
      lastUpdated: Date.now(),
      dataSource: 'FantasyCalc + FFC ADP'
    }

    setCachedValue(cacheKey, result, 30 * 60 * 1000) // Cache for 30 minutes
    return NextResponse.json(result)

  } catch (error) {
    console.error('Trade values API error:', error)
    return NextResponse.json({ 
      error: 'Failed to fetch trade values',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

// Calculate trade targets (rebuilding/contending)
export async function POST(request: NextRequest) {
  try {
    const { leagueType = 'redraft', position } = await request.json()

    // Get trade values for all players
    const response = await fetch(`${request.url.split('/api')[0]}/api/trade-values?leagueType=${leagueType}&limit=200`)
    const data = await response.json()
    
    if (!data.players) {
      return NextResponse.json({ error: 'No player data available' }, { status: 500 })
    }

    // Calculate differences between redraft and dynasty values
    const playersWithDiff = data.players.map((player: any) => ({
      ...player,
      valueDiff: player.redraftValue - player.dynastyValue
    }))

    // Rebuilding targets (higher dynasty value)
    const rebuildingTargets = playersWithDiff
      .filter((p: any) => p.valueDiff < 0) // Dynasty value > Redraft value
      .sort((a: any, b: any) => a.valueDiff - b.valueDiff) // Most negative first
      .slice(0, 20)

    // Contending targets (higher redraft value)
    const contendingTargets = playersWithDiff
      .filter((p: any) => p.valueDiff > 0) // Redraft value > Dynasty value
      .sort((a: any, b: any) => b.valueDiff - a.valueDiff) // Most positive first
      .slice(0, 20)

    // High variance players (volatile market)
    const highVariancePlayers = playersWithDiff
      .filter((p: any) => p.variance > 20)
      .sort((a: any, b: any) => b.variance - a.variance)
      .slice(0, 15)

    // Low variance players (stable market)
    const lowVariancePlayers = playersWithDiff
      .filter((p: any) => p.variance < 10)
      .sort((a: any, b: any) => a.variance - b.variance)
      .slice(0, 15)

    return NextResponse.json({
      rebuildingTargets,
      contendingTargets,
      highVariancePlayers,
      lowVariancePlayers,
      leagueType,
      lastUpdated: Date.now()
    })

  } catch (error) {
    console.error('Trade targets API error:', error)
    return NextResponse.json({ error: 'Failed to calculate trade targets' }, { status: 500 })
  }
}
