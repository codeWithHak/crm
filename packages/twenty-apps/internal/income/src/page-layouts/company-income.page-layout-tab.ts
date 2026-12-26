import {
  definePageLayoutTab,
  PageLayoutTabLayoutMode,
  STANDARD_PAGE_LAYOUT,
} from 'twenty-sdk/define';

import {
  COMPANY_INCOME_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  COMPANY_INCOME_TAB_UNIVERSAL_IDENTIFIER,
  COMPANY_INCOME_WIDGET_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default definePageLayoutTab({
  universalIdentifier: COMPANY_INCOME_TAB_UNIVERSAL_IDENTIFIER,
  pageLayoutUniversalIdentifier:
    STANDARD_PAGE_LAYOUT.companyRecordPage.universalIdentifier,
  title: 'Income',
  position: 1000,
  icon: 'IconCoins',
  layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
  widgets: [
    {
      universalIdentifier: COMPANY_INCOME_WIDGET_UNIVERSAL_IDENTIFIER,
      title: ' ',
      type: 'FRONT_COMPONENT',
      configuration: {
        configurationType: 'FRONT_COMPONENT',
        frontComponentUniversalIdentifier:
          COMPANY_INCOME_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
      },
    },
  ],
});
