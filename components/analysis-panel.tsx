"use client"

import { Badge } from "@/components/ui/badge"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { PlayerCard } from "./player-card"
import { BarChart3, Users, Target, TrendingUp } from "lucide-react"

interface AnalysisPanelProps {
  type: "team" | "trades" | "waiver" | "lineup"
  onClose: () => void
}

export function AnalysisPanel({ type, onClose }: AnalysisPanelProps) {
  const getContent = () => {
    switch (type) {
      case "team":
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Users className="h-5 w-5 text-primary" />
              <h2 className="font-bold text-lg">Team Analysis</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <PlayerCard
                name="Josh Allen"
                position="QB"
                team="BUF"
                projectedPoints={24.8}
                trend="up"
                matchup="MIA"
                status="healthy"
              />
              <PlayerCard
                name="Christian McCaffrey"
                position="RB"
                team="SF"
                projectedPoints={22.3}
                trend="stable"
                matchup="LAR"
                status="questionable"
              />
              <PlayerCard
                name="Tyreek Hill"
                position="WR"
                team="MIA"
                projectedPoints={18.7}
                trend="down"
                matchup="BUF"
                status="healthy"
              />
              <PlayerCard
                name="Travis Kelce"
                position="TE"
                team="KC"
                projectedPoints={14.2}
                trend="up"
                matchup="DEN"
                status="healthy"
              />
            </div>

            <Card className="p-4 bg-primary/5">
              <h3 className="font-semibold mb-2 flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Team Insights
              </h3>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Your team is projected for 118.3 points this week</li>
                <li>• Consider starting Josh Allen over backup QB</li>
                <li>• Monitor McCaffrey's injury status before Sunday</li>
                <li>• Strong matchup advantage at TE position</li>
              </ul>
            </Card>
          </div>
        )

      case "trades":
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h2 className="font-bold text-lg">Trade Suggestions</h2>
            </div>

            <Card className="p-4">
              <h3 className="font-semibold mb-2">Recommended Trade</h3>
              <div className="bg-muted p-3 rounded-lg mb-3">
                <p className="text-sm">
                  <strong>Give:</strong> Tyreek Hill + Tony Pollard
                </p>
                <p className="text-sm">
                  <strong>Get:</strong> Stefon Diggs + Saquon Barkley
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                This trade improves your RB depth while maintaining WR production. Barkley has a better playoff schedule
                than Pollard.
              </p>
            </Card>

            <Card className="p-4">
              <h3 className="font-semibold mb-2">Buy Low Candidates</h3>
              <ul className="text-sm space-y-1">
                <li>
                  • <strong>Cooper Kupp</strong> - Owner may be panicking after slow start
                </li>
                <li>
                  • <strong>Joe Mixon</strong> - Undervalued due to team struggles
                </li>
                <li>
                  • <strong>Mike Evans</strong> - Consistent target share, TD regression coming
                </li>
              </ul>
            </Card>
          </div>
        )

      case "waiver":
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Target className="h-5 w-5 text-primary" />
              <h2 className="font-bold text-lg">Waiver Wire Picks</h2>
            </div>

            <div className="space-y-3">
              <Card className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold">Gus Edwards</h3>
                    <p className="text-xs text-muted-foreground">RB • BAL</p>
                  </div>
                  <Badge className="bg-green-100 text-green-800">Priority: High</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  With Dobbins injured, Edwards becomes the lead back. 15+ touches expected.
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold">Joshua Palmer</h3>
                    <p className="text-xs text-muted-foreground">WR • LAC</p>
                  </div>
                  <Badge className="bg-yellow-100 text-yellow-800">Priority: Medium</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Keenan Allen's injury opens up targets. Palmer has WR2 upside.
                </p>
              </Card>
            </div>
          </div>
        )

      case "lineup":
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="h-5 w-5 text-primary" />
              <h2 className="font-bold text-lg">Lineup Optimizer</h2>
            </div>

            <Card className="p-4 bg-green-50 border-green-200">
              <h3 className="font-semibold text-green-800 mb-2">Optimal Lineup</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>QB: Josh Allen</span>
                  <span className="text-green-600">24.8 pts</span>
                </div>
                <div className="flex justify-between">
                  <span>RB1: Christian McCaffrey</span>
                  <span className="text-green-600">22.3 pts</span>
                </div>
                <div className="flex justify-between">
                  <span>RB2: Aaron Jones</span>
                  <span className="text-green-600">16.7 pts</span>
                </div>
                <div className="flex justify-between">
                  <span>WR1: Tyreek Hill</span>
                  <span className="text-green-600">18.7 pts</span>
                </div>
                <div className="flex justify-between">
                  <span>WR2: Stefon Diggs</span>
                  <span className="text-green-600">17.2 pts</span>
                </div>
                <div className="flex justify-between">
                  <span>TE: Travis Kelce</span>
                  <span className="text-green-600">14.2 pts</span>
                </div>
                <div className="flex justify-between">
                  <span>FLEX: Amari Cooper</span>
                  <span className="text-green-600">13.8 pts</span>
                </div>
                <hr className="my-2" />
                <div className="flex justify-between font-semibold">
                  <span>Projected Total:</span>
                  <span className="text-green-600">127.7 pts</span>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <h3 className="font-semibold mb-2">Start/Sit Decisions</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between p-2 bg-green-50 rounded">
                  <span>
                    <strong>START:</strong> Amari Cooper vs PIT
                  </span>
                  <span className="text-green-600">Favorable matchup</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-red-50 rounded">
                  <span>
                    <strong>SIT:</strong> DJ Moore vs DEN
                  </span>
                  <span className="text-red-600">Tough defense</span>
                </div>
              </div>
            </Card>
          </div>
        )

      default:
        return <div>Analysis panel content</div>
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background rounded-lg shadow-xl max-w-4xl w-full max-h-[80vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <div></div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              ✕
            </Button>
          </div>
          {getContent()}
        </div>
      </div>
    </div>
  )
}
