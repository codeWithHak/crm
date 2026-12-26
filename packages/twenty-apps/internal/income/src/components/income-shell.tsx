import type { ReactNode } from 'react';
import { IconRefresh } from 'twenty-ui/icon';
import { Skeleton } from 'twenty-ui/primitives/feedback';
import { Button } from 'twenty-ui/primitives/input';

import { useIncomeData, type IncomeData } from 'src/components/use-income-data';

import './income.css';

type IncomeShellProps = {
  isPage: boolean;
  children: (income: IncomeData) => ReactNode;
};

export const IncomeShell = ({ isPage, children }: IncomeShellProps) => {
  const { state, reload } = useIncomeData();

  return (
    <div className={isPage ? 'income-app income-page' : 'income-app'}>
      <div className="wrap">
        {state.status === 'loading' && (
          <div role="status" aria-label="Loading" className="loading">
            <div className="numbers">
              {[1, 2, 3, 4].map((n) => (
                <Skeleton key={n} layout="block" width="100%" height={118} />
              ))}
            </div>
            <Skeleton layout="block" width="100%" height={320} />
          </div>
        )}
        {state.status === 'failed' && (
          <div className="failed" role="alert">
            <p>The records could not be loaded from Twenty.</p>
            <Button
              variant="outline"
              startIcon={<IconRefresh size={16} />}
              onClick={reload}
            >
              Try again
            </Button>
          </div>
        )}
        {state.status === 'ready' && children(state)}
      </div>
    </div>
  );
};
