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
  // The zone takes no file, by click or by drop, and no dialog opens.
  disabled?: boolean;
  onFile: (file: File) => void;
  onRemove: () => void;
};

// What the zone and the slot each need to take a drop and show its tint.
type DropTarget = {
  $dragging: boolean;
  onDragOver: (event: DragEvent) => void;
  onDragLeave: (event: DragEvent) => void;
  onDrop: (event: DragEvent) => void;
};

type ChosenFileProps = Pick<FileCardProps, 'profileName' | 'onRemove'> & {
  file: NonNullable<FileCardProps['file']>;
  dropTarget: DropTarget;
  onReplace: () => void;
};

function ChosenFile({
  file,
  profileName,
  dropTarget,
  onReplace,
  onRemove,
}: ChosenFileProps) {
  const bank = profileName ?? undefined;

  return (
    <Slot {...dropTarget}>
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
          onClick={onReplace}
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

// The import's first step: the drop zone, or in its place the chosen file. Both
// take a dropped file and open the file dialog, but a disabled zone does neither.
export function FileCard({
  file,
  profileName,
  disabled = false,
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

  function openDialog() {
    input.current?.click();
  }

  // Prevented, the target takes the drop.
  function dragOver(event: DragEvent) {
    event.preventDefault();
    setDragging(true);
  }

  // Going from one part of the target to another is not leaving it.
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

  const dropTarget: DropTarget = {
    $dragging: dragging,
    onDragOver: dragOver,
    onDragLeave: dragLeave,
    onDrop: drop,
  };

  return (
    <Card kicker="Step 1" title="CSV file" padding="lg">
      {file === null ? (
        // The browser sends drag events to a disabled button too, so it gets
        // no handlers for them.
        <Zone
          type="button"
          disabled={disabled}
          {...(disabled ? { $dragging: false } : dropTarget)}
          onClick={openDialog}
        >
          <Icon glyph="upload" size={26} />
          <Heading>Drop a bank CSV here</Heading>
          <Line>
            or click to choose a file · any date range, overlaps are fine
          </Line>
        </Zone>
      ) : (
        <ChosenFile
          file={file}
          profileName={profileName}
          dropTarget={dropTarget}
          onReplace={openDialog}
          onRemove={onRemove}
        />
      )}
      <input
        ref={input}
        type="file"
        accept=".csv"
        hidden
        disabled={disabled}
        onChange={choose}
      />
    </Card>
  );
}
