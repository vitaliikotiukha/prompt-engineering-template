import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  StrategyAiBriefResponse,
  StrategyAnalyzeRequest,
  StrategyParseScenarioRequest,
  StrategyParseScenarioResponse,
} from '@/types/f1';

const AI_API_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api/ai`
  : 'http://localhost:3000/api/ai';

export const aiApi = createApi({
  reducerPath: 'aiApi',
  baseQuery: fetchBaseQuery({ baseUrl: AI_API_URL }),
  tagTypes: ['AiStrategy'],
  endpoints: (builder) => ({
    analyzeStrategy: builder.mutation<StrategyAiBriefResponse, StrategyAnalyzeRequest>({
      query: (body) => ({
        url: '/strategy/analyze',
        method: 'POST',
        body,
      }),
    }),
    parseStrategyScenario: builder.mutation<
      StrategyParseScenarioResponse,
      StrategyParseScenarioRequest
    >({
      query: (body) => ({
        url: '/strategy/parse-scenario',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const { useAnalyzeStrategyMutation, useParseStrategyScenarioMutation } = aiApi;
