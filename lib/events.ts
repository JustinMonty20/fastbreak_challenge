export const SPORT_TYPES = [
  'Basketball',
  'Football',
  'Soccer',
  'Baseball',
  'Hockey',
  'Other',
] as const

export type SportType = typeof SPORT_TYPES[number]

export interface Event {
  id: string
  name: string
  date: string // "YYYY-MM-DD"
  venue: string
  sport_type: SportType
  description: string | null
}

export type EventPayload = Omit<Event, 'id'>

export const MOCK_EVENTS: Event[] = [
  {
    id: '1',
    name: 'Spring Showdown',
    date: '2026-03-15',
    venue: 'Madison Square Garden',
    sport_type: 'Basketball',
    description:
      'Annual spring basketball tournament featuring the top 16 teams from the tri-state area.',
  },
  {
    id: '2',
    name: 'Iron Bowl Classic',
    date: '2026-04-02',
    venue: 'AT&T Stadium',
    sport_type: 'Football',
    description: 'Charity flag football event benefiting youth programs across the region.',
  },
  {
    id: '3',
    name: 'Copa del Fastbreak',
    date: '2026-04-20',
    venue: 'Red Bull Arena',
    sport_type: 'Soccer',
    description: null,
  },
  {
    id: '4',
    name: 'Diamond Invitational',
    date: '2026-05-10',
    venue: 'Yankee Stadium',
    sport_type: 'Baseball',
    description: 'A weekend of collegiate and semi-pro baseball. Gates open at 10am each day.',
  },
  {
    id: '5',
    name: 'Frozen Faceoff',
    date: '2026-06-01',
    venue: 'Prudential Center',
    sport_type: 'Hockey',
    description: 'Summer ice hockey tournament. Teams compete across three skill divisions.',
  },
]
