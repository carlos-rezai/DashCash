import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Card } from '../../../components/Card/Card.tsx';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { Heading, Line, Zone } from './FileCard.styles.ts';

type FileCardProps = {
  onFile: (file: File) => void;
};

// The import's first step: the drop zone, which takes a dropped file and opens
// the file dialog.
export function FileCard({ onFile }: FileCardProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function report(file: File | undefined) {
    if (file !== undefined) {
      onFile(file);
    }
  }

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Emptied, the input reports a change when the same file is chosen again.
    event.target.value = '';
    report(file);
  }

  // Prevented, the zone takes the drop.
  function dragOver(event: DragEvent) {
    event.preventDefault();
    setDragging(true);
  }

  // Going from one part of the zone to another is not leaving it.
  function dragLeave(event: DragEvent) {
    const to = event.relatedTarget;
    if (!(to instanceof Node && event.currentTarget.contains(to))) {
      setDragging(false);
    }
  }

  function drop(event: DragEvent) {
    // Otherwise the browser opens the file.
    event.preventDefault();
    setDragging(false);
    report(event.dataTransfer.files[0]);
  }

  return (
    <Card kicker="Step 1" title="CSV file" padding="lg">
      <Zone
        type="button"
        $dragging={dragging}
        onClick={() => input.current?.click()}
        onDragOver={dragOver}
        onDragLeave={dragLeave}
        onDrop={drop}
      >
        <Icon glyph="upload" size={26} />
        <Heading>Drop a bank CSV here</Heading>
        <Line>
          or click to choose a file · any date range, overlaps are fine
        </Line>
      </Zone>
      <input ref={input} type="file" accept=".csv" hidden onChange={choose} />
    </Card>
  );
}
