import { useCallback, useEffect, useState } from 'react';
import { RestApiClient } from 'twenty-client-sdk/rest';

import { loadRates, type RateLookup } from 'src/rules/fx';
import { rateDates, todayIn } from 'src/rules/overview';
import { listRecords, loadCrm } from 'src/rules/records';
import type { CrmData } from 'src/rules/types';

const TIME_ZONE = 'Asia/Karachi';

export type IncomeData = {
  data: CrmData;
  today: string;
  rates: RateLookup;
  todayRate: number | null;
};

export type IncomeState =
  | { status: 'loading' }
  | { status: 'failed' }
  | ({ status: 'ready' } & IncomeData);

const loadIncome = async (): Promise<IncomeData> => {
  const client = new RestApiClient();
  const data = await loadCrm((plural) => listRecords(plural, client));
  const { lookup, today: todayRate } = await loadRates(rateDates(data));
  return { data, today: todayIn(TIME_ZONE), rates: lookup, todayRate };
};

export const useIncomeData = () => {
  const [state, setState] = useState<IncomeState>({ status: 'loading' });

  const load = useCallback(() => {
    setState({ status: 'loading' });
    loadIncome().then(
      (income) => setState({ status: 'ready', ...income }),
      (error) => {
        console.error('The income page could not load its records', error);
        setState({ status: 'failed' });
      },
    );
  }, []);

  useEffect(load, [load]);

  return { state, reload: load };
};
