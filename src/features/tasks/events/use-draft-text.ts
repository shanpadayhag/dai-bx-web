import { useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';

const useDraftText = <FieldElement extends HTMLInputElement | HTMLTextAreaElement>(
  savedText: string,
  onCommit: (enteredText: string) => void,
) => {
  const [draftText, setDraftText] = useState<string | null>(null);
  const isDroppedRef = useRef(false);

  const commitDraft = () => {
    const isDropped = isDroppedRef.current;
    isDroppedRef.current = false;
    setDraftText(null);
    if (!isDropped && draftText !== null && draftText !== savedText) onCommit(draftText);
  };

  return {
    value: draftText ?? savedText,
    onChange: (changeEvent: ChangeEvent<FieldElement>) => {
      isDroppedRef.current = false;
      setDraftText(changeEvent.target.value);
    },
    onBlur: commitDraft,
    onKeyDown: (keyEvent: KeyboardEvent<FieldElement>) => {
      if (keyEvent.key === 'Enter' && !keyEvent.nativeEvent.isComposing) {
        keyEvent.preventDefault();
        commitDraft();
      }
      if (keyEvent.key === 'Escape') {
        isDroppedRef.current = true;
        setDraftText(null);
      }
    },
  };
};

export default useDraftText;
