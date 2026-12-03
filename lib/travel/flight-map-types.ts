export type FlightYearSelection = string | string[];

export type FlightMapAirport = {
  id: string;
  code: string | null;
  label: { en: string; zh: string };
  x: number;
  y: number;
  connections: string[];
};

export type FlightMapData = {
  width: number;
  height: number;
  landPath: string;
  airports: FlightMapAirport[];
  routes: { id: string; fromId: string; toId: string; path: string; count: number;
    periods: { year: number | null; count: number }[] }[];
};
