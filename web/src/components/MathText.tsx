import React from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
}

type Segment =
  | { kind: 'text'; content: string }
  | { kind: 'inline'; content: string }
  | { kind: 'display'; content: string };

function parseSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  const regex = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: 'text', content: input.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      segments.push({ kind: 'display', content: match[1] });
    } else if (match[2] !== undefined) {
      segments.push({ kind: 'inline', content: match[2] });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({ kind: 'text', content: input.slice(lastIndex) });
  }
  return segments;
}

function renderInlineMarkdown(line: string, keyPrefix: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  const mdRegex = /\*\*(.+?)\*\*|\*([^*]+?)\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = mdRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    if (match[1] !== undefined) {
      parts.push(<strong key={`${keyPrefix}-b-${partIdx++}`}>{match[1]}</strong>);
    } else if (match[2] !== undefined) {
      parts.push(<em key={`${keyPrefix}-i-${partIdx++}`}>{match[2]}</em>);
    }
    lastIndex = mdRegex.lastIndex;
  }

  if (parts.length === 0) return line;
  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

function renderTextWithBreaks(text: string, keyPrefix: string): React.ReactNode {
  const lines = text.split('\n');
  if (lines.length === 1) return renderInlineMarkdown(text, keyPrefix);
  return lines.map((line, i) => (
    <React.Fragment key={`${keyPrefix}-${i}`}>
      {i > 0 && <br />}
      {renderInlineMarkdown(line, `${keyPrefix}-${i}`)}
    </React.Fragment>
  ));
}

export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  const segments = React.useMemo(() => parseSegments(text), [text]);

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.kind === 'text') {
          return (
            <React.Fragment key={idx}>
              {renderTextWithBreaks(seg.content, `t-${idx}`)}
            </React.Fragment>
          );
        }
        const html = katex.renderToString(seg.content, {
          displayMode: seg.kind === 'display',
          throwOnError: false,
          strict: false,
        });
        return (
          <span
            key={idx}
            className={seg.kind === 'display' ? 'math-display' : 'math-inline'}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
};
