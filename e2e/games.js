// The games the smoke test spot checks. Finished games give the same data every run.
//   score    [away, home], checked on the scorebug with the ending
//   ending   'REG', 'OT', 'SO', or 'upcoming' (not yet played, so only teams are checked).
//            Playoff games with several overtimes name the count: '4OT'
//   noChart  the feed has no shot locations
//   plays    event IDs worth opening as shared plays, each with its card
// An upcoming game keeps passing after it is played. Give it a score then.
module.exports = [
  // Kraken and friends
  { id: 2026020414, away: 'SEA', home: 'EDM', score: [4, 2], ending: 'REG', why: 'regular season, 4-2 win' },
  { id: 2026020250, away: 'CGY', home: 'SEA', score: [1, 2], ending: 'OT', why: 'overtime win' },
  { id: 2026020111, away: 'SEA', home: 'TBL', score: [3, 4], ending: 'OT', why: 'overtime loss' },
  { id: 2026020094, away: 'SEA', home: 'PHI', score: [3, 2], ending: 'SO', why: 'shootout win' },
  { id: 2025020063, away: 'SEA', home: 'OTT', score: [3, 4], ending: 'SO', why: 'shootout loss, last season' },
  { id: 2022030236, away: 'DAL', home: 'SEA', score: [3, 6], ending: 'REG', why: '2023 playoffs, round 2 game 6' },
  { id: 2022030154, away: 'COL', home: 'SEA', score: [2, 3], ending: 'OT', why: '2023 playoff overtime' },
  { id: 2021020002, away: 'SEA', home: 'VGK', ending: 'REG', why: "the Kraken's first regular season game" },
  // Moments worth watching: each opens as a shared play
  { id: 2026020427, away: 'EDM', home: 'SEA', score: [3, 2], ending: 'OT', plays: [47, 1067], why: 'a fight and a goal with the goalie pulled' },
  { id: 2026020399, away: 'CHI', home: 'SEA', score: [3, 1], ending: 'REG', plays: [10], why: 'a penalty shot' },
  // Playoff games with several overtimes, where there is no shootout
  { id: 1935030111, away: 'DET', home: 'MMR', score: [1, 0], ending: '6OT', noChart: true, why: 'the longest NHL game, 1936' },
  { id: 2019030121, away: 'CBJ', home: 'TBL', score: [2, 3], ending: '5OT', why: '2020 playoffs, five overtimes' },
  { id: 2022030311, away: 'FLA', home: 'CAR', score: [3, 2], ending: '4OT', why: '2023 conference final, four overtimes' },
  // Special events
  { id: 2023020573, away: 'VGK', home: 'SEA', score: [0, 3], ending: 'REG', why: '2024 Winter Classic' },
  { id: 2026020309, away: 'CAR', home: 'SEA', score: [4, 1], ending: 'REG', why: '2026 Global Series, game 1' },
  { id: 2026020321, away: 'SEA', home: 'CAR', score: [1, 5], ending: 'REG', why: '2026 Global Series, game 2' },
  { id: 2026020182, away: 'MTL', home: 'WPG', score: [2, 1], ending: 'REG', why: '2026 Tim Hortons Heritage Classic' },
  { id: 2026020647, away: 'COL', home: 'UTA', ending: 'upcoming', why: 'Winter Classic, December 31' },
  { id: 2026020974, away: 'VGK', home: 'DAL', ending: 'upcoming', why: 'Stadium Series, February 2027' },
  { id: 2026021336, away: 'SEA', home: 'CHI', ending: 'upcoming', why: "the Kraken's final regular season game" },
  // The first NHL games, December 19, 1917
  { id: 1917020001, away: 'MTL', home: 'SEN', score: [7, 4], ending: 'REG', noChart: true, why: 'first NHL night, Canadiens at Senators' },
  { id: 1917020002, away: 'TAN', home: 'MWN', score: [9, 10], ending: 'REG', noChart: true, why: 'first NHL night, Toronto at Wanderers' },
]
