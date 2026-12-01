'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { GamesList } from '@/components/features/games/list/games-list'
import { Version } from '../../shared/version/version'
import { NHLAttribution } from '../../shared/nhl-attribution/nhl-attribution'
import { SettingsButton } from '@/components/shared/settings/settings-button'
import { UpdatesSignup } from '@/components/shared/updates/updates-signup'
import { GamesDatePicker } from '@/components/features/games/date-picker/games-date-picker'
import { isSameDay, startOfDay } from 'date-fns'

function getToday() {
    const now = new Date()
    return startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate()))
}

interface SidebarProps {
    onClose?: () => void
    onGameSelect?: (gameId: number) => void
    onRefresh?: () => void
    onHome?: () => void
}

export default function Sidebar({ onClose, onGameSelect, onRefresh, onHome }: SidebarProps) {
    const [selectedDate, setSelectedDate] = useState<Date>(getToday)
    const [isLoadingGames, setIsLoadingGames] = useState(false)
    const [gamesCount, setGamesCount] = useState<number>(0)

    // Back to the default view: today's games and a plain root URL. Uses the History API
    // like game selection does; router.push('/') resolves against a stale router URL once
    // a game was picked through history.replaceState and goes back to the first game.
    const handleHomeClick = () => {
        if (onHome) return onHome()
        setSelectedDate(prev => {
            const today = getToday()
            return isSameDay(prev, today) ? prev : today
        })
        window.history.pushState(null, '', '/')
    }

    return (
        <div className="w-64 h-dvh flex flex-col bg-secondary">
            <div className="flex-none p-4 border-b border-border/50">
                <div className="relative flex items-center justify-center mb-4">
                    <button
                        onClick={onClose}
                        className="lg:hidden absolute left-0 p-1 rounded-md hover:bg-background/10"
                    >
                        <X className="h-5 w-5" />
                    </button>

                    <button
                        onClick={handleHomeClick}
                        className="text-lg font-semibold hover:text-primary transition-colors cursor-pointer"
                    >
                        NHL Games
                    </button>
                    <SettingsButton />
                </div>

                <div className="relative z-10">
                    <GamesDatePicker
                        date={selectedDate}
                        onDateChange={setSelectedDate}
                        isLoading={isLoadingGames}
                    />
                </div>

                {gamesCount > 0 && (
                    <div className="mt-3 text-center text-sm text-muted-foreground font-medium">
                        {gamesCount} {gamesCount === 1 ? 'game' : 'games'}
                    </div>
                )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto pb-safe">
                <div className="p-4">
                    <UpdatesSignup place="sidebar_top" className="mb-3" />
                    <GamesList
                        date={selectedDate}
                        onGameSelect={onGameSelect}
                        onClose={onClose}
                        onRefresh={onRefresh}
                        onLoadingChange={setIsLoadingGames}
                        onGamesCountChange={setGamesCount}
                    />
                    <div className="pt-4 mt-4 border-t border-border/50 space-y-3">
                        <UpdatesSignup place="sidebar_bottom" />
                        <Version />
                        <NHLAttribution variant="sidebar" />
                    </div>
                </div>
            </div>
        </div>
    )
} 