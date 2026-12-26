import {
  definePageLayout,
  PageLayoutTabLayoutMode,
  PageLayoutWidgetVerticalListHeightBehavior,
} from 'twenty-sdk/define';

import {
  INCOME_PAGE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  INCOME_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
  INCOME_PAGE_TAB_UNIVERSAL_IDENTIFIER,
  INCOME_PAGE_WIDGET_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default definePageLayout({
  universalIdentifier: INCOME_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
  name: 'Income',
  type: 'STANDALONE_PAGE',
  width: 'FULL',
  tabs: [
    {
      universalIdentifier: INCOME_PAGE_TAB_UNIVERSAL_IDENTIFIER,
      title: 'Income',
      position: 0,
      icon: 'IconCoins',
      layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
      widgets: [
        {
          universalIdentifier: INCOME_PAGE_WIDGET_UNIVERSAL_IDENTIFIER,
          title: ' ',
          type: 'FRONT_COMPONENT',
          heightBehavior:
            PageLayoutWidgetVerticalListHeightBehavior.TAB_VIEWPORT,
          configuration: {
            configurationType: 'FRONT_COMPONENT',
            frontComponentUniversalIdentifier:
              INCOME_PAGE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
          },
        },
      ],
    },
  ],
});
