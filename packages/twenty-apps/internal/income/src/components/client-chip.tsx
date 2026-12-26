import { Avatar, Chip } from 'twenty-ui/primitives/data-display';

type ClientChipProps = { id: string; name: string; onOpen: () => void };

// Looks and works like a record chip in Twenty.
export const ClientChip = ({ id, name, onOpen }: ClientChipProps) => (
  <Chip
    className="client-chip"
    variant="soft"
    clickable
    startElement={<Avatar name={name} colorSeed={id} size="md" />}
    render={<button type="button" onClick={onOpen} />}
  >
    {name}
  </Chip>
);
