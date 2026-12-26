import { Tag } from 'twenty-ui/primitives/data-display';

import type { ClientStatus } from 'src/rules/types';

const STATUS = {
  active: { text: 'Active', color: 'green' },
  pipeline: { text: 'Pipeline', color: 'blue' },
  past: { text: 'Past', color: 'gray' },
} as const;

export const StatusTag = ({ status }: { status: ClientStatus | null }) =>
  status ? (
    <Tag color={STATUS[status].color}>{STATUS[status].text}</Tag>
  ) : (
    <Tag color="gray">Not counted</Tag>
  );
