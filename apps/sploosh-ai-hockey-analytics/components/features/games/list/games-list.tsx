'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { format } from 'date-fns'
import { GameCard } from '../card/game-card'
import { RefreshSettings } from '@/components/shared/refresh/refresh-settings'
import { ErrorMessage } from '@/components/shared/error'
import { getFriendlyErrorMessage } from '@/lib/utils/error-messages'
import type { NHLEdgeGame } from '@/lib/api/nhl-edge/types/nhl-edge'
import { getScores } from '@/lib/api/nhl-edge'
import { useDebounce } from '@/hooks/use-debounce'
import { GamesListSkeleton } from './games-list-skeleton'
import { shouldEnableAutoRefresh } from '@/lib/utils/game-state'
import { keepGameDetails } from '@/lib/utils/keep-game-details'

interface GamesListProps {
    date: Date
    onGameSelect?: (gameId: number) => void
    onClose?: () => void
    onRefresh?: () => void
    onLoadingChange?: (isLoading: boolean) => void
    onGamesCountChange?: (count: number) => void
}

const AUTO_REFRESH_INTERVAL_MS = 20000 // 20 seconds

export function GamesList({ date, onGameSelect, onClose, onRefresh, onLoadingChange, onGamesCountChange }: GamesListProps) {
    const [games, setGames] = useState<NHLEdgeGame[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [lastRefreshTime, setLastRefreshTime] = useState<Date | null>(null)
    const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(false)
    const [retryCount, setRetryCount] = useState(0)
    const containerRef = useRef<HTMLDivElement>(null)
    const debouncedDate = useDebounce(date, 300)
    const isNavigating = format(date, 'yyyy-MM-dd') !== format(debouncedDate, 'yyyy-MM-dd')
    const initialLoadCompletedRef = useRef(false)
    const currentDateRef = useRef(format(date, 'yyyy-MM-dd'))
    // The same date as the ref, kept in state for what renders from it
    const [loadedDate, setLoadedDate] = useState(() => format(date, 'yyyy-MM-dd'))
    // A retry scheduled for later calls whichever fetch is current by then
    const fetchGamesRef = useRef<(attemptNumber?: number) => void>(() => {})
    const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null)
    const MAX_RETRY_ATTEMPTS = 3

    const fetchGames = useCallback(async (attemptNumber = 0) => {
        try {
            setIsLoading(true)
            onLoadingChange?.(true)
            // Clear previous errors when attempting a new fetch
            if (error) setError(null)

            const currentFormattedDate = format(date, 'yyyy-MM-dd')
            // One request: the server adds each game's special event and city to the scores
            const scoresData = await getScores(currentFormattedDate, { details: true })
            if (!Array.isArray(scoresData.games)) throw new Error('Incomplete scores')

            // A refresh keeps what an earlier answer had, in case the details were missing this time
            setGames(
                currentFormattedDate === currentDateRef.current && games.length > 0
                    ? scoresData.games.map((game) => keepGameDetails(game, games.find((g) => g.id === game.id)))
                    : scoresData.games
            )

            // Update the current date ref after successful fetch
            currentDateRef.current = currentFormattedDate
            setLoadedDate(currentFormattedDate)
            setLastRefreshTime(new Date())
            // Notify parent of refresh
            onRefresh?.()
            // Reset retry count on successful fetch
            setRetryCount(0)

            // Check if auto-refresh should be enabled based on game state
            // This ensures auto-refresh is re-enabled when connectivity is restored
            // and there are active games
            const shouldEnable = shouldEnableAutoRefresh(scoresData.games)
            if (shouldEnable && !autoRefreshEnabled) {
                setAutoRefreshEnabled(true)
            }
        } catch (error) {
            console.error('Failed to fetch games:', error)

            // Handle network errors specifically
            const isNetworkError = error instanceof TypeError && error.message === 'Failed to fetch'

            if (isNetworkError && attemptNumber < MAX_RETRY_ATTEMPTS) {
                // Increment retry count for UI display
                setRetryCount(attemptNumber + 1)

                // Set a temporary error message indicating retry attempt
                setError(`Reconnecting... (attempt ${attemptNumber + 1} of ${MAX_RETRY_ATTEMPTS})`)

                // Schedule retry after delay
                setTimeout(() => {
                    fetchGamesRef.current(attemptNumber + 1)
                }, AUTO_REFRESH_INTERVAL_MS)

                // Don't set isLoading to false yet since we're retrying
                return
            } else {
                // Either not a network error or max retries reached
                setError(getFriendlyErrorMessage(error))
                // Reset auto-refresh if we've hit max retries for network errors
                if (isNetworkError && attemptNumber >= MAX_RETRY_ATTEMPTS) {
                    setAutoRefreshEnabled(false)
                }
            }
        } finally {
            setIsLoading(false)
            onLoadingChange?.(false)
        }
    }, [date, games, error, autoRefreshEnabled, onLoadingChange])

    useEffect(() => {
        fetchGamesRef.current = fetchGames
    }, [fetchGames])

    // Initial load
    useEffect(() => {
        if (!initialLoadCompletedRef.current) {
            initialLoadCompletedRef.current = true
            fetchGames()
        }
    }, [fetchGames])

    // Handle date changes
    useEffect(() => {
        const formattedDate = format(date, 'yyyy-MM-dd')
        if (!isNavigating && formattedDate !== currentDateRef.current) {
            setIsLoading(true)
            onLoadingChange?.(true)
            // Clear any existing errors when changing dates
            if (error) setError(null)

            const fetchData = async (attemptNumber = 0) => {
                try {
                    const scoresData = await getScores(formattedDate, { details: true })
                    if (!Array.isArray(scoresData.games)) throw new Error('Incomplete scores')
                    const enrichedGames = scoresData.games

                    setGames(enrichedGames)
                    setLastRefreshTime(new Date())
                    currentDateRef.current = formattedDate
                    setLoadedDate(formattedDate)
                    // Reset retry count on successful fetch
                    setRetryCount(0)

                    // Check if auto-refresh should be enabled based on game state
                    const shouldEnable = shouldEnableAutoRefresh(enrichedGames)
                    if (shouldEnable && !autoRefreshEnabled) {
                        setAutoRefreshEnabled(true)
                    }
                } catch (error) {
                    console.error('Failed to fetch games:', error)

                    // Handle network errors specifically
                    const isNetworkError = error instanceof TypeError && error.message === 'Failed to fetch'

                    if (isNetworkError && attemptNumber < MAX_RETRY_ATTEMPTS) {
                        // Increment retry count for UI display
                        setRetryCount(attemptNumber + 1)

                        // Set a temporary error message indicating retry attempt
                        setError(`Reconnecting... (attempt ${attemptNumber + 1} of ${MAX_RETRY_ATTEMPTS})`)

                        // Schedule retry after delay
                        setTimeout(() => {
                            fetchData(attemptNumber + 1)
                        }, AUTO_REFRESH_INTERVAL_MS)

                        // Don't set isLoading to false yet since we're retrying
                        return
                    } else {
                        // Either not a network error or max retries reached
                        setError(getFriendlyErrorMessage(error))
                        // Reset auto-refresh if we've hit max retries for network errors
                        if (isNetworkError && attemptNumber >= MAX_RETRY_ATTEMPTS) {
                            setAutoRefreshEnabled(false)
                        }
                    }
                } finally {
                    setIsLoading(false)
                    onLoadingChange?.(false)
                }
            }

            fetchData()
        }
    }, [debouncedDate, isNavigating, date, error, autoRefreshEnabled, onLoadingChange])

    // Auto-refresh timer
    useEffect(() => {
        if (!autoRefreshEnabled) {
            if (refreshTimeoutRef.current) {
                clearTimeout(refreshTimeoutRef.current)
            }
            return
        }

        refreshTimeoutRef.current = setTimeout(() => {
            fetchGames()
        }, AUTO_REFRESH_INTERVAL_MS)

        return () => {
            if (refreshTimeoutRef.current) {
                clearTimeout(refreshTimeoutRef.current)
            }
        }
    }, [autoRefreshEnabled, lastRefreshTime, fetchGames])

    // Log retry count for debugging purposes
    useEffect(() => {
        if (retryCount > 0) {
            console.log(`Retry attempt ${retryCount} of ${MAX_RETRY_ATTEMPTS}`)
        }
    }, [retryCount])

    // Notify parent of games count changes
    useEffect(() => {
        onGamesCountChange?.(games.length)
    }, [games.length, onGamesCountChange])

    // Show skeleton when loading and either no games or navigating to a different date
    const isChangingDate = isNavigating || (isLoading && format(date, 'yyyy-MM-dd') !== loadedDate)
    
    if (isLoading && (!games.length || isChangingDate)) {
        return <GamesListSkeleton />
    }

    return (
        <div ref={containerRef} className="space-y-4">
            <RefreshSettings
                isEnabled={autoRefreshEnabled}
                onToggle={setAutoRefreshEnabled}
                lastRefreshTime={lastRefreshTime}
                defaultEnabled={shouldEnableAutoRefresh(games)}
            />
            {error && (
                <ErrorMessage
                    title={error.includes('Reconnecting') ? 'Connection Issue' : 'Unable to Load Games'}
                    message={error}
                    variant={error.includes('Reconnecting') ? 'warning' : 'error'}
                    onRetry={!error.includes('Reconnecting') ? () => {
                        // When manually retrying, check if auto-refresh should be re-enabled
                        const shouldEnable = shouldEnableAutoRefresh(games)
                        if (shouldEnable && !autoRefreshEnabled) {
                            setAutoRefreshEnabled(true)
                        }
                        fetchGames()
                    } : undefined}
                    retryLabel="Try Again"
                />
            )}
            <div className="space-y-2">
                {games.map((game) => (
                    <GameCard
                        key={game.id}
                        game={game}
                        onSelectGame={onGameSelect}
                        onClose={onClose}
                    />
                ))}
            </div>
        </div>
    )
} 