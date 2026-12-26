import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  INCOME_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  INCOME_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier: INCOME_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'Income',
  icon: 'IconCoins',
  position: 0,
  type: NavigationMenuItemType.PAGE_LAYOUT,
  pageLayoutUniversalIdentifier: INCOME_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
});
