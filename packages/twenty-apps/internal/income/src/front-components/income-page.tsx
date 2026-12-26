import { defineFrontComponent } from 'twenty-sdk/define';
import { AppPath, navigate, useLocation } from 'twenty-sdk/front-component';

import { ClientView } from 'src/components/client-view';
import { IncomeShell } from 'src/components/income-shell';
import { OverviewView } from 'src/components/overview-view';
import type { IncomeData } from 'src/components/use-income-data';
import { INCOME_PAGE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

// The open client is in the address (?client=<id>), so the browser's Back button works.
const IncomePage = () => {
  const location = useLocation();
  const pageLayoutId = location?.pathname.split('/').pop() ?? '';
  const clientId = new URLSearchParams(location?.search ?? '').get('client');

  const openClient = (client?: string) =>
    navigate(
      AppPath.PageLayoutPage,
      { pageLayoutId },
      client ? { client } : {},
    );

  const clientHeader = (income: IncomeData, companyId: string) => {
    const words = (
      income.data.companies.find((company) => company.id === companyId)?.name ??
      ''
    ).split(' ');

    return (
      <>
        <div className="nav">
          <button type="button" className="link" onClick={() => openClient()}>
            ← All clients
          </button>
          <button
            type="button"
            className="link"
            onClick={() =>
              navigate(AppPath.RecordShowPage, {
                objectNameSingular: 'company',
                objectRecordId: companyId,
              })
            }
          >
            Open company
          </button>
        </div>
        <h1>
          {words.slice(0, -1).join(' ')}{' '}
          <span className="g">{words.at(-1)}</span>
        </h1>
      </>
    );
  };

  return (
    <IncomeShell isPage>
      {(income) =>
        clientId ? (
          <ClientView
            income={income}
            companyId={clientId}
            header={clientHeader(income, clientId)}
          />
        ) : (
          <OverviewView income={income} onOpenClient={openClient} />
        )
      }
    </IncomeShell>
  );
};

export default defineFrontComponent({
  universalIdentifier: INCOME_PAGE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'income-page',
  description: 'Income overview and the view of one client',
  component: IncomePage,
});
