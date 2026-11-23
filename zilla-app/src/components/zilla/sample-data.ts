export const ranks = [
  { id: 'bree', name: 'Bree Street taxi rank', area: 'Johannesburg CBD', lat: -26.2003, lng: 28.0344, walk: '4 min', destinations: 'Soweto · Alexandra · Randburg' },
  { id: 'noord', name: 'Noord Street taxi rank', area: 'Joubert Park', lat: -26.1972, lng: 28.0465, walk: '12 min', destinations: 'Alexandra · Midrand · Tembisa' },
  { id: 'faraday', name: 'Faraday taxi rank', area: 'Marshalltown', lat: -26.2121, lng: 28.044, walk: '18 min', destinations: 'Soweto · Southern suburbs' },
];

export const destinations = [
  { id: 'soweto', name: 'Soweto', area: 'Local travel', rank: 'Bree Street taxi rank', fare: 'R25–R35', time: '35–50 min' },
  { id: 'alex', name: 'Alexandra', area: 'Local travel', rank: 'Noord Street taxi rank', fare: 'R20–R30', time: '25–40 min' },
  { id: 'randburg', name: 'Randburg', area: 'Local travel', rank: 'Bree Street taxi rank', fare: 'R25–R40', time: '30–45 min' },
  { id: 'pretoria', name: 'Pretoria', area: 'Long distance', rank: 'Noord Street taxi rank', fare: 'R70–R100', time: '60–90 min' },
  { id: 'durban', name: 'Durban', area: 'Long distance', rank: 'Johannesburg departure point', fare: 'R300–R450', time: '6–8 hours' },
];

export type Rank = (typeof ranks)[number];
export type Destination = (typeof destinations)[number] & { custom?: boolean };
