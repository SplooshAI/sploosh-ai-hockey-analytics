export const NHL_EDGE_ENDPOINTS = {
    scores: (date: string) => `/score/${date}`,
    playByPlay: (gameId: string) => `/gamecenter/${gameId}/play-by-play`,
    standings: (date: string) => `/standings/${date}`,
    gameCenter: (gameId: string) => `/gamecenter/${gameId}/landing`,
    boxscore: (gameId: string) => `/gamecenter/${gameId}/boxscore`,
    clubStats: (team: string, season: number, gameType: number) => `/club-stats/${team}/${season}/${gameType}`,
} as const