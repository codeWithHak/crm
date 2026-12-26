import { defineFrontComponent } from 'twenty-sdk/define';
import { useSelectedRecordIds } from 'twenty-sdk/front-component';

import { ClientView } from 'src/components/client-view';
import { IncomeShell } from 'src/components/income-shell';
import { COMPANY_INCOME_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

const CompanyIncome = () => {
  const [companyId] = useSelectedRecordIds();

  return (
    <IncomeShell isPage={false}>
      {(income) =>
        companyId && <ClientView income={income} companyId={companyId} />
      }
    </IncomeShell>
  );
};

export default defineFrontComponent({
  universalIdentifier: COMPANY_INCOME_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'company-income',
  description: 'Income of one client, on its Company page',
  component: CompanyIncome,
});
