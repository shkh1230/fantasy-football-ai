"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Loader2, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface Player {
  player_id: string
  full_name: string
  position: string
  team: string
  status: string
  injury_status?: string
  injury_body_part?: string
}

interface PlayerAutocompleteProps {
  value: string
  onChange: (value: string) => void
  onPlayerSelect: (player: Player | null) => void
  placeholder?: string
  label?: string
  position?: string
  className?: string
  disabled?: boolean
}

export function PlayerAutocomplete({
  value,
  onChange,
  onPlayerSelect,
  placeholder = "Search for a player...",
  label,
  position,
  className,
  disabled = false,
}: PlayerAutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [players, setPlayers] = useState<Player[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null)
  const [searchTerm, setSearchTerm] = useState(value)
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const searchTimeoutRef = useRef<NodeJS.Timeout>()

  // Debounced search function
  const searchPlayers = useCallback(async (query: string) => {
    if (!query || query.length < 2) {
      setPlayers([])
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch(`/api/players?search=${encodeURIComponent(query)}&position=${position || ""}`)
      if (!response.ok) throw new Error("Failed to fetch players")
      
      const data = await response.json()
      setPlayers(data.players || [])
    } catch (error) {
      console.error("Error searching players:", error)
      setPlayers([])
    } finally {
      setIsLoading(false)
    }
  }, [position])

  // Handle input change with debouncing
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setSearchTerm(newValue)
    onChange(newValue)

    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    // Set new timeout for debounced search
    searchTimeoutRef.current = setTimeout(() => {
      searchPlayers(newValue)
    }, 300)

    // Show dropdown if there's a search term
    if (newValue.length >= 2) {
      setIsOpen(true)
    } else {
      setIsOpen(false)
      setSelectedPlayer(null)
      onPlayerSelect(null)
    }
  }

  // Handle player selection
  const handlePlayerSelect = (player: Player) => {
    setSelectedPlayer(player)
    setSearchTerm(player.full_name)
    onChange(player.full_name)
    onPlayerSelect(player)
    setIsOpen(false)
  }

  // Handle clear
  const handleClear = () => {
    setSearchTerm("")
    onChange("")
    setSelectedPlayer(null)
    onPlayerSelect(null)
    setIsOpen(false)
    inputRef.current?.focus()
  }

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setIsOpen(false)
    }
  }

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [])

  // Update search term when value changes externally
  useEffect(() => {
    setSearchTerm(value)
  }, [value])

  return (
    <div className={cn("relative", className)}>
      {label && (
        <Label className="text-xs text-muted-foreground mb-1 block">
          {label}
        </Label>
      )}
      <div className="relative">
        <Input
          ref={inputRef}
          value={searchTerm}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="bg-background/50 pr-8"
          disabled={disabled}
        />
        {searchTerm && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {isLoading && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && (players.length > 0 || isLoading) && (
        <div
          ref={dropdownRef}
          className="absolute z-50 w-full mt-1 bg-card border border-border rounded-md shadow-lg max-h-60 overflow-y-auto"
        >
          {isLoading ? (
            <div className="p-3 text-center text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mx-auto mb-2" />
              Searching players...
            </div>
          ) : players.length > 0 ? (
            <div className="py-1">
              {players.map((player) => (
                <button
                  key={player.player_id}
                  type="button"
                  onClick={() => handlePlayerSelect(player)}
                  className="w-full px-3 py-2 text-left hover:bg-muted/50 transition-colors flex items-center justify-between"
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">
                      {player.full_name}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{player.position}</span>
                      {player.team && <span>• {player.team}</span>}
                      {player.injury_status && (
                        <Badge variant="destructive" className="text-xs">
                          {player.injury_status}
                        </Badge>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : searchTerm.length >= 2 ? (
            <div className="p-3 text-center text-sm text-muted-foreground">
              No players found for "{searchTerm}"
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

