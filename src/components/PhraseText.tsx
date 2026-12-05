import React from 'react';

interface PhraseTextProps {
  text: string;
}

const PAREN_CHUNK_RE = /(（[^（）]+）|\([^()]+\))/g;

/**
 * Wraps short parenthesized segments in `whitespace-nowrap` inline spans so that
 * short parenthetical labels stay together instead of splitting awkwardly mid-word,
 * without introducing `inline-block` whitespace artifacts in the accessibility tree.
 */
export const PhraseText: React.FC<PhraseTextProps> = ({ text }) => {
  const parts = text.split(PAREN_CHUNK_RE);
  if (parts.length <= 1) {
    return <>{text}</>;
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
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
};
