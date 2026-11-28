// How a play reads, shared by the timeline cards and the social share cards

export function getPlayerName(playerId: number, rosterSpots: any[]): string {  
  const player = rosterSpots.find((spot: any) => spot.playerId === playerId)  
  if (!player) return 'Unknown'
  return `${player.firstName?.default || ''} ${player.lastName?.default || ''}`.trim()
}

export const EVENT_NAMES: Record<string, string> = {
  goal: 'Goal',
  penalty: 'Penalty',
  'shot-on-goal': 'Shot on goal',
  'missed-shot': 'Missed shot',
  'blocked-shot': 'Blocked shot',
  hit: 'Hit',
  faceoff: 'Faceoff',
  takeaway: 'Takeaway',
  giveaway: 'Giveaway',
  stoppage: 'Stoppage',
}

export const sentence = (value: string) => value.charAt(0).toUpperCase() + value.slice(1).replace(/-/g, ' ')

/** The headline player and the supporting lines for each kind of play */
export function describeEvent(event: { type: string; playerId?: number; details: Record<string, any> }, rosterSpots: any[]): { title: string; lines: string[] } {
  const d = event.details
  const name = (id?: number) => (id ? getPlayerName(id, rosterSpots) : 'Unknown')
  const line = (label: string, id?: number) => (id ? `${label} ${getPlayerName(id, rosterSpots)}` : '')
  const shot = d.shotType ? `${sentence(d.shotType)} shot` : ''
  const lines = (...values: string[]) => values.filter(Boolean)

  switch (event.type) {
    case 'goal': {
      const assists = [d.assist1PlayerId, d.assist2PlayerId].filter(Boolean).map(name)
      const total = d.scoringPlayerTotal ? ` (${d.scoringPlayerTotal})` : ''
      return {
        title: `${name(d.scoringPlayerId)}${total}`,
        lines: lines(assists.length ? `Assists: ${assists.join(', ')}` : 'Unassisted', shot),
      }
    }
    case 'penalty': {
      // A goaltender who was run into did not "draw" anything
      const goalie = d.descKey === 'interference-goalkeeper'
      const infraction = goalie ? 'Goaltender interference' : d.descKey ? sentence(d.descKey) : 'Unknown'
      return {
        title: name(d.committedByPlayerId),
        lines: lines(infraction, line(goalie ? 'On' : 'Drawn by', d.drawnByPlayerId)),
      }
    }
    case 'shot-on-goal':
    case 'missed-shot':
      return { title: name(d.shootingPlayerId), lines: lines(shot) }
    case 'blocked-shot':
      return { title: name(d.blockingPlayerId), lines: lines(line('Blocked a shot by', d.shootingPlayerId)) }
    case 'hit':
      return { title: name(d.hittingPlayerId), lines: lines(line('Hit on', d.hitteePlayerId)) }
    case 'faceoff':
      return { title: name(d.winningPlayerId), lines: lines(line('Won against', d.losingPlayerId)) }
    default:
      return {
        title: event.playerId ? name(event.playerId) : '',
        lines: lines(d.reason ? sentence(d.reason) : ''),
      }
  }
}
