import { useState } from 'react';

const useFieldValue = (value: string, onCommit?: (committedValue: string) => void) => {
  const [field, setField] = useState({ givenValue: value, shownValue: value });
  if (field.givenValue !== value) setField({ givenValue: value, shownValue: value });

  const commitValue = (committedValue: string) => {
    if (committedValue === field.shownValue) return;
    setField({ givenValue: value, shownValue: committedValue });
    onCommit?.(committedValue);
  };

  return { shownValue: field.givenValue === value ? field.shownValue : value, commitValue };
};

export default useFieldValue;
