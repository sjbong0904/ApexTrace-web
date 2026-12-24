import { createContext } from 'react';

export const StatsScopeContext = createContext<{
    seasonName: string;
    modeName: string;
    count: number;
    isLoading: boolean;
} | null>(null);
