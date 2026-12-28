import { useRef, type ChangeEvent } from 'react';
import { Card } from '../../../components/Card/Card.tsx';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { Heading, Line, Zone } from './FileCard.styles.ts';

type FileCardProps = {
  onFile: (file: File) => void;
};

// The import's first step: the drop zone, which opens the file dialog.
export function FileCard({ onFile }: FileCardProps) {
  const input = useRef<HTMLInputElement>(null);

  function report(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Emptied, the input reports a change when the same file is chosen again.
    event.target.value = '';
    if (file !== undefined) {
      onFile(file);
    }
  }

  return (
    <Card kicker="Step 1" title="CSV file" padding="lg">
      <Zone type="button" onClick={() => input.current?.click()}>
        <Icon glyph="upload" size={26} />
        <Heading>Drop a bank CSV here</Heading>
        <Line>
          or click to choose a file · any date range, overlaps are fine
        </Line>
      </Zone>
      <input ref={input} type="file" accept=".csv" hidden onChange={report} />
    </Card>
  );
}
