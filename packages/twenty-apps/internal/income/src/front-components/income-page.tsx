import { defineFrontComponent } from 'twenty-sdk/define';
import { AppPath, navigate, useLocation } from 'twenty-sdk/front-component';
import { IconArrowUpRight, IconChevronLeft } from 'twenty-ui/icon';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Button } from 'twenty-ui/primitives/input';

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
    const company = income.data.companies.find((c) => c.id === companyId);

    return (
      <div className="client-header">
        <Button
          variant="ghost"
          size="sm"
          startIcon={<IconChevronLeft size={16} />}
          onClick={() => openClient()}
        >
          All clients
        </Button>
        {company && (
          <>
            <div className="client-name">
              <Avatar name={company.name} colorSeed={companyId} size="md" />
              <h1>{company.name}</h1>
            </div>
            <Button
              className="open-company"
              variant="outline"
              size="sm"
              startIcon={<IconArrowUpRight size={16} />}
              onClick={() =>
                navigate(AppPath.RecordShowPage, {
                  objectNameSingular: 'company',
                  objectRecordId: companyId,
                })
              }
            >
              Open company
            </Button>
          </>
        )}
      </div>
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
