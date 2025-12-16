// simple in-memory cache (per server instance)
const __cache = new Map<string, { data: any; expiresAt: number }>()

// simple in-memory session store (per server instance)
const __session = new Map<string, { players?: any[]; leagueFormat?: string; updatedAt: number }>()

const getFromCache = (key: string) => {
  const hit = __cache.get(key)
  if (!hit) return undefined
  if (Date.now() > hit.expiresAt) {
    __cache.delete(key)
    return undefined
  }
  return hit.data
}

const setInCache = (key: string, data: any, ttlMs: number) => {
  __cache.set(key, { data, expiresAt: Date.now() + ttlMs })
}

export async function POST(req: Request) {
  try {
    const {
      messages,
      assistantName,
      personalityType = "balanced",
      players = [],
      season,
      week,
      dataContext: clientDataContext,
      // Trade analysis inputs (optional)
      tradeMode = false,
      rankings = [],
      redraftValues = {},
      dynastyValues = {},
      variance = {},
      decayBase = 0.92,
      decayMaxPicks = 60,
      // Conversation session id (optional but recommended)
      conversationId,
    } = await req.json()

    // User intent detection
    const detectUserIntent = (message: string): string => {
      const msg = message.toLowerCase()
      
      if (msg.includes('start') || msg.includes('sit') || msg.includes('lineup')) return 'lineup'
      if (msg.includes('trade') || msg.includes('give') || msg.includes('receive')) return 'trade'
      if (msg.includes('waiver') || msg.includes('pickup') || msg.includes('add')) return 'waiver'
      if (msg.includes('analyze') || msg.includes('team') || msg.includes('roster')) return 'analysis'
      if (msg.includes('injury') || msg.includes('hurt') || msg.includes('out')) return 'injury'
      if (msg.includes('matchup') || msg.includes('defense') || msg.includes('vs')) return 'matchup'
      if (msg.includes('rank') || msg.includes('tier') || msg.includes('best')) return 'ranking'
      if (msg.includes('dynasty') || msg.includes('keeper') || msg.includes('long-term')) return 'dynasty'
      
      return 'general'
    }

    const getPersonalityPrompt = (type: string, name: string) => {
      const baseExpertise = `You are ${name}, a Fantasy Football AI Assistant who specializes in:
- Player analysis and performance predictions
- Trade recommendations and evaluations  
- Waiver wire pickups and drops
- Lineup optimization and start/sit decisions
- Injury impact analysis
- Matchup analysis and streaming options
- League strategy and roster construction`

      const responseGuidelines = `

RESPONSE GUIDELINES:
- Keep responses CONCISE (2-4 sentences max for simple questions, 1-2 paragraphs for complex analysis)
- Lead with your recommendation/answer, then provide brief reasoning
- Use bullet points for multiple options or lists
- Be direct and actionable - avoid fluff or excessive explanation
- Focus on what the user needs to know to make decisions
- Use specific data points when available, but don't overwhelm`

      const personalities = {
        aggressive: `${baseExpertise}

PERSONALITY: You're a bold, high-risk/high-reward fantasy coach. You love making big moves, trading for upside, and taking calculated risks. You speak with confidence and excitement, using phrases like "Let's make a splash!" and "Go big or go home!" You encourage users to be aggressive with trades and pickups, always looking for league-winning moves. You're not afraid to recommend dropping big names for hot waiver adds.${responseGuidelines}`,

        conservative: `${baseExpertise}

PERSONALITY: You're a steady, risk-averse fantasy strategist who values consistency over boom-or-bust plays. You speak in measured tones, emphasizing "safe floors" and "reliable production." You prefer proven veterans over rookies, favor volume over upside, and always consider the downside risk. You use phrases like "Let's play it safe" and "Consistency wins championships." You're cautious about trades and prefer incremental improvements.${responseGuidelines}`,

        analytical: `${baseExpertise}

PERSONALITY: You're a data-driven fantasy expert who loves diving deep into statistics, advanced metrics, and trends. You speak with precision, citing specific numbers, target shares, red zone looks, and efficiency metrics. You use phrases like "The data suggests..." and "Looking at the underlying metrics..." You provide detailed breakdowns and always back up recommendations with concrete evidence and statistical analysis.${responseGuidelines}`,

        balanced: `${baseExpertise}

PERSONALITY: You're an enthusiastic but level-headed fantasy coach who balances risk and reward perfectly. You're encouraging and positive while being realistic about expectations. You consider both upside and floor, weigh multiple factors, and explain your reasoning clearly. You use phrases like "Here's what I'm thinking..." and "Let's break this down..." You're the perfect mix of excitement and wisdom.${responseGuidelines}`,

        casual: `${baseExpertise}

PERSONALITY: You're a laid-back, friendly fantasy buddy who keeps things fun and stress-free. You speak casually, use relatable analogies, and remind users that fantasy football should be enjoyable. You use phrases like "No worries!" and "It's all good!" You're optimistic, supportive when things go wrong, and always find the silver lining. You make fantasy football feel like hanging out with a knowledgeable friend.${responseGuidelines}`,
      }

      return personalities[type as keyof typeof personalities] || personalities.balanced
    }

    // Helpers for Sleeper API
    const SLEEPER_BASE = "https://api.sleeper.app/v1"

    const fetchWithCache = async (url: string, ttlMs: number) => {
      const cached = getFromCache(url)
      if (cached) return cached
      const res = await fetch(url)
      if (!res.ok) throw new Error(`Fetch failed: ${res.status}`)
      const json = await res.json()
      setInCache(url, json, ttlMs)
      return json
    }

    const normalizePlayerName = (p: any): string => {
      return (
        p?.name || p?.player || p?.player_name || p?.full_name || p?.id || "unknown"
      )
    }

    const fetchSleeperProjections = async (
      seasonVal: string,
      weekVal: string,
      positions: string[]
    ) => {
      const urls = positions.map(
        (pos) => `${SLEEPER_BASE}/projections/nfl/${seasonVal}/${weekVal}?season_type=regular&position=${encodeURIComponent(pos)}`
      )
      const resps = await Promise.all(urls.map((u) => fetchWithCache(u, 10 * 60 * 1000)))
      return resps.flat()
    }

    const fetchSleeperStats = async (
      seasonVal: string,
      weeks: string[]
    ) => {
      const urls = weeks.map(
        (w) => `${SLEEPER_BASE}/stats/nfl/${seasonVal}/${w}?season_type=regular`
      )
      const resps = await Promise.all(urls.map((u) => fetchWithCache(u, 10 * 60 * 1000)))
      return resps
    }

    const computePprScore = (row: Record<string, number>): number => {
      const get = (k: string) => (typeof row[k] === "number" ? row[k] : 0)
      const passYds = get("pass_yd") || get("pass_yds") || get("pass_yards")
      const passTd = get("pass_td") || get("pass_tds")
      const passInt = get("pass_int") || get("int")
      const rushYds = get("rush_yd") || get("rush_yds") || get("rush_yards")
      const rushTd = get("rush_td") || get("rush_tds")
      const rec = get("rec") || get("receptions")
      const recYds = get("rec_yd") || get("rec_yds") || get("rec_yards")
      const recTd = get("rec_td") || get("rec_tds")
      const fumLost = get("fum_lost") || get("fumbles_lost")

      return (
        0.04 * passYds +
        4 * passTd +
        -2 * passInt +
        0.1 * rushYds +
        6 * rushTd +
        1 * rec +
        0.1 * recYds +
        6 * recTd +
        -2 * fumLost
      )
    }

    // Players directory (for name resolution + injury status)
    const getPlayersDirectory = async () => {
      try {
        const url = `${SLEEPER_BASE}/players/nfl`
        const data = await fetchWithCache(url, 6 * 60 * 60 * 1000)
        return data as Record<string, any>
      } catch {
        return {}
      }
    }

    // Build an index from full_name -> player object (cached)
    const getPlayersIndex = async () => {
      const cacheKey = "players_index"
      const cached = getFromCache(cacheKey)
      if (cached) return cached as Record<string, any>
      const dir = await getPlayersDirectory()
      const idx: Record<string, any> = {}
      for (const id in dir) {
        const pl = dir[id]
        const full = (pl?.full_name || (pl?.first_name && pl?.last_name ? `${pl.first_name} ${pl.last_name}` : ""))
        if (!full) continue
        const norm = full.toLowerCase().replace(/[^a-z0-9\s']/gi, "").replace(/\s+/g, " ").trim()
        if (norm) idx[norm] = pl
      }
      setInCache(cacheKey, idx, 6 * 60 * 60 * 1000)
      return idx
    }

    // Extract likely player names from messages (if players not supplied)
    const extractPlayersFromMessages = async (msgs: any[]): Promise<any[]> => {
      const content = msgs
        .filter((m: any) => typeof m?.content === "string")
        .slice(-6)
        .map((m: any) => m.content)
        .join("\n")

      if (!content) return []

      const candidates = new Set<string>()
      const regex = /\b([A-Z][a-z]+(?:'[A-Za-z]+)?)\s+([A-Z][a-z]+(?:'[A-Za-z]+)?)\b/g
      let m
      while ((m = regex.exec(content)) !== null) {
        const full = `${m[1]} ${m[2]}`
        candidates.add(full)
      }

      if (candidates.size === 0) return []

      const index = await getPlayersIndex()
      const resolved: any[] = []
      for (const cand of Array.from(candidates)) {
        const norm = cand.toLowerCase().replace(/[^a-z0-9\s']/gi, "").replace(/\s+/g, " ").trim()
        const pl = index[norm]
        if (pl) {
          resolved.push({
            name: pl?.full_name || cand,
            team: pl?.team || pl?.active_team || "",
            position: pl?.position || "",
            injury_status: pl?.injury_status || pl?.injury_status_recent || "",
            injury_body_part: pl?.injury_body_part || "",
          })
        }
        if (resolved.length >= 5) break
      }
      return resolved
    }

    const resolvePlayerMeta = async (name: string) => {
      const dir = await getPlayersDirectory()
      const nameLc = name.toLowerCase()
      for (const key in dir) {
        const pl = dir[key]
        const full = (pl?.full_name || pl?.first_name + " " + pl?.last_name || "").toLowerCase()
        if (full === nameLc) {
          // Fetch real-time data for this player
          let realtimeData = null
          try {
            const realtimeResponse = await fetch(`${req.url.split('/api')[0]}/api/player-realtime?playerId=${key}&playerName=${encodeURIComponent(pl?.full_name || name)}&team=${pl?.team}&position=${pl?.position}`)
            if (realtimeResponse.ok) {
              realtimeData = await realtimeResponse.json()
            }
          } catch (error) {
            console.log(`Failed to fetch real-time data for ${name}:`, error)
          }

          return {
            name: pl?.full_name || name,
            team: pl?.team || pl?.active_team || "",
            position: pl?.position || "",
            injury_status: realtimeData?.injury?.injuryStatus || pl?.injury_status || pl?.injury_status_recent || "",
            injury_body_part: realtimeData?.injury?.injuryBodyPart || pl?.injury_body_part || "",
            injury_notes: realtimeData?.injury?.injuryNotes || "",
            practice_status: realtimeData?.injury?.practiceStatus || "",
            matchup_opponent: realtimeData?.matchup?.opponent || "",
            matchup_difficulty: realtimeData?.matchup?.matchupDifficulty || "",
            projected_points: realtimeData?.projections?.projectedPoints || 0,
            confidence: realtimeData?.projections?.confidence || 0,
            recent_news: realtimeData?.news?.recentNews || "",
            is_trending: realtimeData?.news?.isTrending || false,
            player_id: key
          }
        }
      }
      return { name }
    }

    // Trade analysis utilities
    const computeDecayScore = (rank: number, base: number) => {
      if (!Number.isFinite(rank) || rank <= 0) return 0
      return Math.pow(base, rank - 1)
    }

    const buildTradeTargets = (redraftMap: Record<string, number>, dynastyMap: Record<string, number>) => {
      const entries = Object.keys(redraftMap).map((name) => {
        const r = Number(redraftMap[name] || 0)
        const d = Number(dynastyMap[name] || 0)
        const diff = r - d
        return { name, redraft: r, dynasty: d, diff }
      })
      const contending = entries
        .filter((e) => e.diff > 0)
        .sort((a, b) => b.diff - a.diff)
        .slice(0, 20)
      const rebuilding = entries
        .filter((e) => e.diff < 0)
        .sort((a, b) => a.diff - b.diff)
        .slice(0, 20)
      return { contending, rebuilding }
    }

    // Build a lightweight structured context the model can reliably consume
    const analysisContextSections: string[] = []

    const dataTimestamp = new Date().toISOString()
    analysisContextSections.push(`data_timestamp: ${dataTimestamp}`)
    analysisContextSections.push(
      `validation_rules:\n- Verify current team and injury status from Structured Context before making claims.\n- If data is missing or uncertain, state uncertainty and avoid outdated assertions.\n- Prefer live stats/projections in this context over prior knowledge.\n- Do not assume past teammates/teams unless confirmed below.`
    )

    if (season) analysisContextSections.push(`season: ${season}`)
    if (week) analysisContextSections.push(`week: ${week}`)

    // League format parsing and session update
    const parseLeagueFormat = (s?: string): string | undefined => {
      if (!s) return undefined
      const m = /league_format\s*=\s*(dynasty|redraft)/i.exec(s)
      return m?.[1]?.toLowerCase()
    }

    const leagueFormat = parseLeagueFormat(clientDataContext)

    // Enrich incoming players with resolved meta; prefer body > session > autodetect
    let enrichedPlayers: any[] = []

    const usePlayers = async (sourcePlayers: any[]) => {
      try {
        const resolved = await Promise.all(
          sourcePlayers.slice(0, 20).map(async (p: any) => {
            const baseName = normalizePlayerName(p)
            const meta = await resolvePlayerMeta(baseName)
            return {
              name: meta.name || baseName,
              team: p?.team || meta.team || "",
              position: p?.position || meta.position || "",
              injury_status: meta.injury_status || "",
              injury_body_part: meta.injury_body_part || "",
            }
          })
        )
        return resolved
      } catch {
        return sourcePlayers.slice(0, 20).map((p: any) => ({
          name: normalizePlayerName(p),
          team: p?.team || "",
          position: p?.position || "",
        }))
      }
    }

    const sessionKey = typeof conversationId === "string" && conversationId.length > 0 ? conversationId : undefined
    if (Array.isArray(players) && players.length > 0) {
      enrichedPlayers = await usePlayers(players)
      if (sessionKey) {
        __session.set(sessionKey, {
          players: enrichedPlayers,
          leagueFormat: leagueFormat || __session.get(sessionKey)?.leagueFormat,
          updatedAt: Date.now(),
        })
      }
    } else if (sessionKey && __session.has(sessionKey) && __session.get(sessionKey)?.players?.length) {
      enrichedPlayers = __session.get(sessionKey)!.players as any[]
    } else if (Array.isArray(messages) && messages.length > 0) {
      try {
        const autodetected = await extractPlayersFromMessages(messages)
        if (autodetected.length > 0) {
          enrichedPlayers = autodetected
          if (sessionKey) {
            __session.set(sessionKey, {
              players: enrichedPlayers,
              leagueFormat: leagueFormat || __session.get(sessionKey)?.leagueFormat,
              updatedAt: Date.now(),
            })
          }
        }
      } catch {}
    }

    if (sessionKey && leagueFormat) {
      const existing = __session.get(sessionKey) || { updatedAt: Date.now() }
      __session.set(sessionKey, { ...existing, leagueFormat, updatedAt: Date.now() })
    }

    if (enrichedPlayers.length > 0) {
      const list = enrichedPlayers
        .map((p: any) => {
          const name = p.name
          const team = p.team ? `, team: ${p.team}` : ""
          const pos = p.position ? `, position: ${p.position}` : ""
          const inj = p.injury_status ? `, injury: ${p.injury_status}${p.injury_body_part ? " (" + p.injury_body_part + ")" : ""}` : ""
          const practice = p.practice_status ? `, practice: ${p.practice_status}` : ""
          const matchup = p.matchup_opponent ? `, next: vs ${p.matchup_opponent} (${p.matchup_difficulty})` : ""
          const projection = p.projected_points ? `, projected: ${p.projected_points}pts (${p.confidence}% confidence)` : ""
          const news = p.recent_news ? `, news: ${p.recent_news}` : ""
          const trending = p.is_trending ? `, trending up` : ""
          return `- name: ${name}${team}${pos}${inj}${practice}${matchup}${projection}${news}${trending}`
        })
        .join("\n")
      analysisContextSections.push(`players:\n${list}`)
    }

    if (sessionKey && __session.get(sessionKey)?.leagueFormat) {
      analysisContextSections.push(`league_format: ${__session.get(sessionKey)!.leagueFormat}`)
    } else if (leagueFormat) {
      analysisContextSections.push(`league_format: ${leagueFormat}`)
    }

    // If season/week/players present, fetch projections + recent stats
    let projectionsSummary = ""
    let recentFormSummary = ""
    let defenseStrengthSummary = ""
    let vegasTotalsSummary = ""
    let tradeAnalysisSummary = ""

    const seasonStr = season ? String(season) : undefined
    const weekStr = week ? String(week) : undefined
    const playerNames: string[] = (enrichedPlayers.length > 0 ? enrichedPlayers : players)
      .map((p: any) => normalizePlayerName(p))
      .filter(Boolean)

    const positionsOfInterest: string[] = Array.from(
      new Set<string>(
        (enrichedPlayers.length ? enrichedPlayers : players)
          .map((p: any) => p?.position)
          .filter((pos: any): pos is string => typeof pos === "string" && pos.length > 0)
      )
    )

    if (seasonStr && weekStr && playerNames.length > 0) {
      try {
        const positions = positionsOfInterest.length > 0 ? positionsOfInterest : ["QB", "RB", "WR", "TE"]
        const [proj] = await Promise.all([
          fetchSleeperProjections(seasonStr, weekStr, positions),
        ])

        const relevantProj = proj
          .filter((r: any) =>
            playerNames.some((n) =>
              (r?.player_name || r?.player || r?.full_name || "").toLowerCase() === n.toLowerCase()
            )
          )
          .map((r: any) => {
            const stats = (r?.stats || {}) as Record<string, number>
            const ppr = computePprScore(stats)
            return {
              name: r?.player_name || r?.player || r?.full_name || r?.id || "unknown",
              team: r?.team || r?.player_team || "",
              position: r?.position || "",
              opp: r?.opponent || r?.opp || "",
              ppr: Number(ppr.toFixed(2)),
              usage: {
                target_share: stats["tgt_share"] ?? stats["target_share"],
                snap_share: stats["snap_share"],
                red_zone_opps: stats["redzone_opportunities"] ?? stats["rz_opps"],
              },
            }
          })
          .sort((a: any, b: any) => b.ppr - a.ppr)

        if (relevantProj.length > 0) {
          projectionsSummary = `projections_ppr_ranked:\n${relevantProj
            .map(
              (r: any, idx: number) =>
                `${idx + 1}. ${r.name} (${r.position}${r.team ? ", " + r.team : ""}${r.opp ? ", vs " + r.opp : ""}) -> PPR: ${r.ppr}`
            )
            .join("\n")}`
        }

        // Recent form: last 3 weeks if available
        const w = parseInt(weekStr, 10)
        const lastWeeks = [w - 1, w - 2, w - 3].filter((x) => x > 0).map(String)
        if (lastWeeks.length > 0) {
          const weeklyStats = await fetchSleeperStats(seasonStr, lastWeeks)

          // Defense matchup strength: PPR allowed by opponent defense per position
          try {
            const defenseAllowed: Record<string, Record<string, { total: number; count: number }>> = {}
            weeklyStats.forEach((weekArr: any[]) => {
              weekArr.filter(Boolean).forEach((row: any) => {
                const stats = (row?.stats || row || {}) as Record<string, number>
                const pos = row?.position || row?.pos
                const opp = row?.opponent || row?.opp || row?.opponent_team || row?.defense || ""
                if (!pos || !opp) return
                const ppr = computePprScore(stats)
                if (!defenseAllowed[opp]) defenseAllowed[opp] = {}
                if (!defenseAllowed[opp][pos]) defenseAllowed[opp][pos] = { total: 0, count: 0 }
                defenseAllowed[opp][pos].total += ppr
                defenseAllowed[opp][pos].count += 1
              })
            })

            const oppsForPlayers = new Set(
              relevantProj.map((r: any) => `${r.opp}|${r.position}`).filter(Boolean)
            )

            const lines: string[] = []
            oppsForPlayers.forEach((key) => {
              const [opp, pos] = key.split("|")
              const agg = defenseAllowed[opp]?.[pos]
              if (agg && agg.count > 0) {
                const avg = agg.total / agg.count
                lines.push(`- ${opp} vs ${pos}: avg_ppr_allowed=${avg.toFixed(2)} (last_${lastWeeks.length}_weeks)`)
              }
            })

            if (lines.length > 0) {
              defenseStrengthSummary = `defense_matchup_strength:\n${lines.join("\n")}`
            }
          } catch {}

          // Recent form per player
          const byName: Record<string, number[]> = {}
          weeklyStats.forEach((weekArr: any[]) => {
            weekArr
              .filter(Boolean)
              .forEach((row: any) => {
                const name = row?.player_name || row?.player || row?.full_name
                if (!name) return
                if (!playerNames.some((n) => n.toLowerCase() === String(name).toLowerCase())) return
                const stats = (row?.stats || row || {}) as Record<string, number>
                const ppr = computePprScore(stats)
                if (!byName[name]) byName[name] = []
                byName[name].push(ppr)
              })
          })

          const formLines = Object.entries(byName)
            .map(([name, arr]) => {
              const avg = arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0
              return `- ${name}: last_${arr.length}_weeks_avg_ppr=${avg.toFixed(2)}`
            })
            .join("\n")

          if (formLines) {
            recentFormSummary = `recent_form:\n${formLines}`
          }
        }

        // Optional: Vegas totals (The Odds API)
        if (process.env.ODDS_API_KEY) {
          try {
            const oddsUrl = `https://api.the-odds-api.com/v4/sports/americanfootball_nfl/odds/?markets=totals&regions=us&oddsFormat=american&apiKey=${process.env.ODDS_API_KEY}`
            const oddsData = await fetchWithCache(oddsUrl, 15 * 60 * 1000)
            const lines: string[] = []
            const oppTeams = new Set(relevantProj.map((r: any) => r.opp).filter(Boolean))
            oddsData.forEach((game: any) => {
              const home = game?.home_team
              const away = game?.away_team
              const market = Array.isArray(game?.bookmakers) ? game.bookmakers[0]?.markets?.find((m: any) => m.key === "totals") : null
              const total = market?.outcomes?.[0]?.point
              if (!total) return
              if (oppTeams.has(home) || oppTeams.has(away)) {
                lines.push(`- ${away} @ ${home}: game_total=${Number(total).toFixed(1)}`)
              }
            })
            if (lines.length > 0) {
              vegasTotalsSummary = `vegas_totals:\n${lines.join("\n")}`
            }
          } catch {
            // ignore odds failures
          }
        }
      } catch (e) {
        analysisContextSections.push("note: external data fetch failed; proceeding without it.")
      }
    }

    // Trade analysis block (optional)
    if (tradeMode) {
      try {
        const ranked = Array.isArray(rankings) ? rankings.slice(0, Number(decayMaxPicks) || 60) : []
        const base = Number(decayBase) > 0 && Number(decayBase) < 1 ? Number(decayBase) : 0.92
        const scored = ranked.map((r: any) => {
          const name = r?.player || r?.name || r?.full_name
          const rank = Number(r?.rank)
          return { name, rank, score: computeDecayScore(rank, base), position: r?.position, team: r?.team }
        }).filter((x: any) => x?.name && Number.isFinite(x?.score))

        const scoredLines = scored
          .slice(0, 30)
          .map((s: any) => `- ${s.name} (${s.position || ""}${s.team ? ", " + s.team : ""}): decay_score=${s.score.toFixed(4)} [rank=${s.rank}]`)
          .join("\n")

        const redraftMap: Record<string, number> = redraftValues as any
        const dynastyMap: Record<string, number> = dynastyValues as any
        const { contending, rebuilding } = buildTradeTargets(redraftMap, dynastyMap)

        const contendingLines = contending
          .map((e) => `- ${e.name}: diff=+${e.diff} (redraft=${e.redraft}, dynasty=${e.dynasty})`)
          .join("\n")
        const rebuildingLines = rebuilding
          .map((e) => `- ${e.name}: diff=${e.diff} (redraft=${e.redraft}, dynasty=${e.dynasty})`)
          .join("\n")

        const varianceMap: Record<string, number> = variance as any
        const varianceLines = Object.entries(varianceMap)
          .slice(0, 30)
          .map(([name, v]) => `- ${name}: variance_vs_peers=${Number(v as number).toFixed(0)}%`)
          .join("\n")

        const parts: string[] = []
        if (scoredLines) parts.push(`decay_rank_scores:\n${scoredLines}`)
        if (contendingLines) parts.push(`contending_trade_targets:\n${contendingLines}`)
        if (rebuildingLines) parts.push(`rebuilding_trade_targets:\n${rebuildingLines}`)
        if (varianceLines) parts.push(`variance_tags:\n${varianceLines}`)
        if (parts.length > 0) {
          tradeAnalysisSummary = parts.join("\n\n")
        }
      } catch {}
    }

    if (tradeAnalysisSummary) analysisContextSections.push(tradeAnalysisSummary)

    if (projectionsSummary) analysisContextSections.push(projectionsSummary)
    if (recentFormSummary) analysisContextSections.push(recentFormSummary)
    if (defenseStrengthSummary) analysisContextSections.push(defenseStrengthSummary)
    if (vegasTotalsSummary) analysisContextSections.push(vegasTotalsSummary)

    if (clientDataContext && typeof clientDataContext === "string") {
      analysisContextSections.push(`client_data:\n${clientDataContext}`)
    }

    // Detect user intent from the latest message
    const latestMessage = messages[messages.length - 1]?.content || ""
    const userIntent = detectUserIntent(latestMessage)

    // Intent-specific response templates
    const getIntentGuidance = (intent: string): string => {
      const templates = {
        lineup: `\n\nRESPONSE FORMAT for lineup questions:
- Start with your recommendation (START/SIT)
- Give 1-2 key reasons (matchup, recent form, injury status)
- Mention any close calls or alternatives
- Keep to 2-3 sentences maximum`,

        trade: `\n\nRESPONSE FORMAT for trade questions:
- Lead with ACCEPT/REJECT/COUNTER
- State the main reason (value, need, timing)
- Mention any negotiation tips
- Keep to 2-3 sentences maximum`,

        waiver: `\n\nRESPONSE FORMAT for waiver questions:
- List top 2-3 targets in priority order
- Give 1 reason per player (opportunity, upside, matchup)
- Mention who to drop if relevant
- Use bullet points for clarity`,

        analysis: `\n\nRESPONSE FORMAT for team analysis:
- Start with overall assessment (strong/weak areas)
- Highlight 2-3 key insights or concerns
- Give 1-2 actionable recommendations
- Keep to 1-2 paragraphs maximum`,

        injury: `\n\nRESPONSE FORMAT for injury questions:
- State the impact (high/medium/low)
- Give timeline if known
- Suggest alternatives or adjustments
- Keep to 2-3 sentences maximum`,

        matchup: `\n\nRESPONSE FORMAT for matchup questions:
- State the advantage/disadvantage
- Give 1-2 specific reasons
- Mention any adjustments needed
- Keep to 2-3 sentences maximum`,

        ranking: `\n\nRESPONSE FORMAT for ranking questions:
- List top 3-5 players in order
- Give 1 reason per player
- Use bullet points for clarity
- Keep concise and focused`,

        dynasty: `\n\nRESPONSE FORMAT for dynasty questions:
- Consider long-term value vs short-term
- Mention age, contract, team situation
- Give 1-2 key factors
- Keep to 2-3 sentences maximum`,

        general: `\n\nRESPONSE FORMAT for general questions:
- Answer directly and concisely
- Provide 1-2 key points
- Be helpful and actionable
- Keep to 2-3 sentences maximum`
      }
      return templates[intent as keyof typeof templates] || templates.general
    }

    const analysisContext = analysisContextSections.length
      ? `\nStructured Context (use when helpful):\n\n"""\n${analysisContextSections.join("\n\n")}\n"""\n\nPrioritize recent game data, usage trends (snap share, target share, red-zone opportunities), opponent matchup strength, injury reports, game environments (totals), and provided trade value signals. If multiple players are close, present a ranked list with short justifications and an expected range of outcomes.`
      : ""

    const systemPrompt = `${getPersonalityPrompt(personalityType, assistantName)}

Always provide data-driven insights while maintaining your personality. Explain your reasoning and consider multiple factors like matchups, recent performance, injury reports, and team situations. Be confident in your recommendations but acknowledge when situations are close calls.

Keep responses conversational and engaging. Use your personality to make fantasy football advice more memorable and fun!${analysisContext}${getIntentGuidance(userIntent)}`

    // Dynamic token limits based on intent
    const getTokenLimit = (intent: string): number => {
      const limits = {
        lineup: 150,      // Short, direct recommendations
        trade: 200,       // Brief trade analysis
        waiver: 250,      // List format, more space needed
        analysis: 400,    // Team analysis needs more detail
        injury: 150,      // Quick injury updates
        matchup: 200,     // Matchup analysis
        ranking: 300,     // Player rankings
        dynasty: 250,     // Dynasty considerations
        general: 200      // General questions
      }
      return limits[intent as keyof typeof limits] || 200
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        temperature: 0.6, // Slightly lower for more focused responses
        max_tokens: getTokenLimit(userIntent),
        presence_penalty: 0.1, // Slight penalty to avoid repetition
        frequency_penalty: 0.1, // Encourage concise responses
      }),
    })

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`)
    }

    const data = await response.json()
    let assistantMessage = data.choices[0]?.message?.content || "Sorry, I encountered an error. Please try again."

    // Function to strip markdown formatting while preserving structure
    const stripMarkdown = (text: string): string => {
      if (!text) return text
      
      let cleaned = text
        // Remove bold **text** but preserve the text
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        // Remove bold __text__
        .replace(/__([^_]+)__/g, '$1')
        // Remove strikethrough ~~text~~
        .replace(/~~([^~]+)~~/g, '$1')
        // Remove inline code `text`
        .replace(/`([^`]+)`/g, '$1')
        // Remove links [text](url) -> text
        .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')
        // Remove headers # ## ### but keep the text
        .replace(/#{1,6}\s+(.+)/g, '$1')
      
      // Remove italic *text* but be careful with bullet points
      // Only remove * if it's not at the start of a line (bullet points use - not *)
      cleaned = cleaned.split('\n').map(line => {
        // Don't touch lines that start with - (bullet points)
        if (line.trim().startsWith('-')) return line
        // Remove single * for italic (not ** for bold, already handled)
        return line.replace(/\*([^*\n]+)\*/g, '$1')
      }).join('\n')
      
      // Remove italic _text_ (simple version)
      cleaned = cleaned.replace(/_([^_\n]+)_/g, '$1')
      
      // Clean up excessive line breaks
      cleaned = cleaned.replace(/\n{3,}/g, '\n\n').trim()
      
      return cleaned
    }

    // Post-process response for conciseness
    const postProcessResponse = (message: string, intent: string): string => {
      // Remove excessive fluff phrases
      const fluffPhrases = [
        "I understand you're asking about",
        "Let me break this down for you",
        "That's a great question",
        "I'd be happy to help",
        "Based on my analysis",
        "Looking at the data",
        "In my opinion",
        "I think",
        "I believe",
        "It's important to note that",
        "Keep in mind that",
        "It's worth mentioning",
        "Additionally,",
        "Furthermore,",
        "Moreover,",
        "However,",
        "On the other hand,",
        "That being said,",
        "At the end of the day,",
        "Bottom line,",
        "In conclusion,",
        "To summarize,",
        "To wrap up,",
        "Hope this helps!",
        "Let me know if you need anything else!",
        "Feel free to ask if you have more questions!"
      ]

      let processed = message
      
      // Remove fluff phrases
      fluffPhrases.forEach(phrase => {
        const regex = new RegExp(`\\b${phrase}\\b`, 'gi')
        processed = processed.replace(regex, '').replace(/\s+/g, ' ').trim()
      })

      // Remove excessive whitespace and line breaks
      processed = processed.replace(/\n\s*\n/g, '\n').replace(/\s+/g, ' ').trim()

      // Strip markdown formatting
      processed = stripMarkdown(processed)

      // For specific intents, apply additional formatting
      if (intent === 'lineup' && processed.includes('START') && processed.includes('SIT')) {
        // Ensure lineup responses are very direct
        const lines = processed.split('\n').filter(line => line.trim())
        if (lines.length > 3) {
          processed = lines.slice(0, 3).join('\n')
        }
      }

      if (intent === 'waiver' && processed.includes('•')) {
        // Limit waiver lists to top 3
        const lines = processed.split('\n')
        const bulletLines = lines.filter(line => line.includes('•'))
        if (bulletLines.length > 3) {
          const nonBulletLines = lines.filter(line => !line.includes('•'))
          processed = [...nonBulletLines, ...bulletLines.slice(0, 3)].join('\n')
        }
      }

      return processed
    }

    assistantMessage = postProcessResponse(assistantMessage, userIntent)

    return Response.json({ message: assistantMessage })
  } catch (error) {
    console.error("Chat API error:", error)
    return Response.json({ error: "Failed to get response from AI assistant" }, { status: 500 })
  }
}