import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Card } from '../../../components/Card/Card.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { Tag } from '../../../primitives/Tag/Tag.tsx';
import { formatFileSize } from '../../../utils/formatFileSize/formatFileSize.ts';
import { hasText } from '../../../utils/hasText/hasText.ts';
import {
  Actions,
  FileDetails,
  FileMark,
  FileName,
  Heading,
  Line,
  Names,
  Slot,
  Zone,
} from './FileCard.styles.ts';

type FileCardProps = {
  file: { name: string; size: number } | null;
  // Null or empty: a New bank format.
  profileName: string | null;
  onFile: (file: File) => void;
  onRemove: () => void;
};

type ChosenFileProps = Pick<FileCardProps, 'profileName' | 'onRemove'> & {
  file: NonNullable<FileCardProps['file']>;
};

function ChosenFile({ file, profileName, onRemove }: ChosenFileProps) {
  const bank = profileName ?? undefined;

  return (
    <Slot>
      <FileMark>
        <Icon glyph="file" size={26} />
      </FileMark>
      <Names>
        <FileName>{file.name}</FileName>
        <FileDetails>
          {`${formatFileSize(file.size)} · header row read`}
        </FileDetails>
      </Names>
      {hasText(bank) ? (
        <Tag label={`${bank} detected`} tone="accent" icon="check" />
      ) : (
        <Tag label="New bank format" tone="warning" icon="info" />
      )}
      <Actions>
        <Button
          label="Replace file"
          variant="secondary"
          size="sm"
          icon="upload"
        />
        <Button
          label="Remove"
          variant="ghost"
          size="sm"
          icon="trash"
          onClick={onRemove}
        />
      </Actions>
    </Slot>
  );
}

// The import's first step: the drop zone, which takes a dropped file and opens
// the file dialog, or in its place the chosen file.
export function FileCard({
  file,
  profileName,
  onFile,
  onRemove,
}: FileCardProps) {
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
      {file === null ? (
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
      ) : (
        <ChosenFile file={file} profileName={profileName} onRemove={onRemove} />
      )}
      <input ref={input} type="file" accept=".csv" hidden onChange={choose} />
    </Card>
  );
}
