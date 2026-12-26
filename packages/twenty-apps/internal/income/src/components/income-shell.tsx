import type { ReactNode } from 'react';
import { getPublicAssetUrl } from 'twenty-sdk/utils';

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
      <style>{`@font-face{font-family:"Income Grotesk";font-weight:300 700;font-display:swap;src:url("${getPublicAssetUrl('space-grotesk-latin.woff2')}") format("woff2")}`}</style>
      <div className="wrap">
        {state.status === 'loading' && <p className="muted">Loading…</p>}
        {state.status === 'failed' && (
          <>
            <p>The records could not be loaded from Twenty.</p>
            <button className="retry" type="button" onClick={reload}>
              Try again
            </button>
          </>
        )}
        {state.status === 'ready' && children(state)}
      </div>
    </div>
  );
};
