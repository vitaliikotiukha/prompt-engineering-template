import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { NextRaceInfo, TrackTelemetry, DriverStanding, ConstructorStanding } from '@/types/f1';

const F1_API_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api/f1`
  : 'http://localhost:3000/api/f1';

export const f1Api = createApi({
  reducerPath: 'f1Api',
  baseQuery: fetchBaseQuery({ baseUrl: F1_API_URL }),
  refetchOnFocus: true,
  refetchOnReconnect: true,
  keepUnusedDataFor: 120,
  tagTypes: ['NextRace', 'Telemetry', 'DriverStandings', 'ConstructorStandings'],
  endpoints: (builder) => ({
    getNextRace: builder.query<NextRaceInfo, void>({
      query: () => '/next-race',
      providesTags: ['NextRace'],
    }),
    getTelemetry: builder.query<TrackTelemetry, void>({
      query: () => '/telemetry',
      providesTags: ['Telemetry'],
    }),
    getDriverStandings: builder.query<DriverStanding[], void>({
      query: () => '/standings/drivers',
      providesTags: ['DriverStandings'],
    }),
    getConstructorStandings: builder.query<ConstructorStanding[], void>({
      query: () => '/standings/constructors',
      providesTags: ['ConstructorStandings'],
    }),
    syncF1Data: builder.mutation<void, void>({
      async queryFn(_arg, _queryApi, _extraOptions, baseQuery) {
        const [driversRes, constructorsRes, nextRaceRes] = await Promise.all([
          baseQuery('/standings/drivers?refresh=1'),
          baseQuery('/standings/constructors?refresh=1'),
          baseQuery('/next-race?refresh=1'),
        ]);
        const firstError = driversRes.error ?? constructorsRes.error ?? nextRaceRes.error;
        if (firstError) {
          return { error: firstError };
        }
        return { data: undefined };
      },
      invalidatesTags: ['DriverStandings', 'ConstructorStandings', 'NextRace', 'Telemetry'],
    }),
  }),
});

export const {
  useGetNextRaceQuery,
  useGetTelemetryQuery,
  useGetDriverStandingsQuery,
  useGetConstructorStandingsQuery,
  useSyncF1DataMutation,
} = f1Api;
