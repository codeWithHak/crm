import { defineApplicationRole } from 'twenty-sdk/define';

import { ROLE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

// Reads every object, because the retainer, project, phase and payment objects
// belong to the workspace and have no identifier this app could name.
export default defineApplicationRole({
  universalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
  label: 'Income page (read only)',
  description: 'Reads records for the income page. Cannot change anything.',
  recordsPermissions: {
    canReadAllRecords: true,
    canUpdateAllRecords: false,
    canSoftDeleteAllRecords: false,
    canDestroyAllRecords: false,
  },
  canUpdateAllSettings: false,
  canBeAssignedToAgents: false,
  canBeAssignedToUsers: false,
  canBeAssignedToApiKeys: false,
});
