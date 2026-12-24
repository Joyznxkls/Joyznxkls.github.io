import { useMemo } from 'react';
import { parseTajwidSegments, TAJWID_RULE_MAP } from '../utils/tajwid';

interface TajwidTextProps {
  text: string;
  enabled: boolean;
}

export function TajwidText({ text, enabled }: TajwidTextProps) {
  const segments = useMemo(() => {
    if (!enabled) return null;
    return parseTajwidSegments(text);
  }, [text, enabled]);

  if (!enabled || !segments) {
    return <>{text}</>;
  }

  return (
    <>
      {segments.map((segment, index) => {
        if (!segment.rule) {
          return <span key={index}>{segment.text}</span>;
        }
        const meta = TAJWID_RULE_MAP[segment.rule];
        return (
          <span key={index} title={meta.name} className={meta.textClass}>
            {segment.text}
          </span>
        );
      })}
    </>
  );
}
