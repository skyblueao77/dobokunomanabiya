import React from 'react';

interface PhraseTextProps {
  text: string;
}

const PAREN_CHUNK_RE = /(（[^（）]+）|\([^()]+\))/g;
const KEEP_TOGETHER_RE = /(せん断)/g;

function renderWithPipeBreaks(text: string, keyPrefix: string): React.ReactNode {
  const segments = text.split('｜');
  return segments.map((seg, sIdx) => (
    <React.Fragment key={`${keyPrefix}-p-${sIdx}`}>
      {sIdx > 0 && (
        <>
          ｜<wbr />
        </>
      )}
      {seg.split(KEEP_TOGETHER_RE).map((chunk, cIdx) =>
        chunk === 'せん断' ? (
          <span key={`${keyPrefix}-k-${sIdx}-${cIdx}`} className="whitespace-nowrap">
            {chunk}
          </span>
        ) : (
          <React.Fragment key={`${keyPrefix}-t-${sIdx}-${cIdx}`}>{chunk}</React.Fragment>
        )
      )}
    </React.Fragment>
  ));
}

/**
 * Wraps short parenthesized segments and key Japanese compound terms (e.g. せん断) in
 * `whitespace-nowrap` inline spans so labels never split awkwardly mid-word,
 * without introducing `inline-block` whitespace artifacts in the accessibility tree.
 */
export const PhraseText: React.FC<PhraseTextProps> = ({ text }) => {
  const parts = text.split(PAREN_CHUNK_RE);
  if (parts.length <= 1) {
    return <>{renderWithPipeBreaks(text, 'root')}</>;
  }

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        const isParen =
          (part.startsWith('（') && part.endsWith('）')) ||
          (part.startsWith('(') && part.endsWith(')'));
        if (isParen && part.length <= 16) {
          return (
            <span key={idx} className="whitespace-nowrap">
              {part}
            </span>
          );
        }
        return <React.Fragment key={idx}>{renderWithPipeBreaks(part, String(idx))}</React.Fragment>;
      })}
    </>
  );
};
