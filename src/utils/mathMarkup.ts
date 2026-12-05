export interface MathMarkupSegment {
  type: 'text' | 'math';
  value: string;
}

/**
 * Splits a plain string containing inline `$...$` LaTeX markup into text and math segments.
 * Escaped `\$` is treated as a literal `$` inside text.
 * If an opening `$` has no matching closing `$`, it is treated as literal text.
 */
export function splitMathMarkup(src: string): MathMarkupSegment[] {
  if (!src) return [];

  const segments: MathMarkupSegment[] = [];
  let textBuf = '';
  let i = 0;

  const pushText = (chunk: string) => {
    if (!chunk) return;
    const last = segments[segments.length - 1];
    if (last && last.type === 'text') {
      last.value += chunk;
    } else {
      segments.push({ type: 'text', value: chunk });
    }
  };

  while (i < src.length) {
    const ch = src[i];

    if (ch === '\\' && src[i + 1] === '$') {
      textBuf += '$';
      i += 2;
      continue;
    }

    if (ch === '$') {
      // Find matching unescaped closing `$`
      let closeIdx = -1;
      let j = i + 1;
      while (j < src.length) {
        if (src[j] === '\\' && src[j + 1] === '$') {
          j += 2;
          continue;
        }
        if (src[j] === '$') {
          closeIdx = j;
          break;
        }
        j += 1;
      }

      if (closeIdx === -1) {
        // No closing `$`: treat the remainder as plain text
        textBuf += src.slice(i);
        break;
      }

      const mathBody = src.slice(i + 1, closeIdx);
      if (mathBody.length === 0) {
        // Empty `$$` -> treat as literal text
        textBuf += '$$';
        i = closeIdx + 1;
        continue;
      }

      pushText(textBuf);
      textBuf = '';
      segments.push({ type: 'math', value: mathBody });
      i = closeIdx + 1;
      continue;
    }

    textBuf += ch;
    i += 1;
  }

  pushText(textBuf);
  return segments;
}

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '=': '₌',
  '(': '₍',
  ')': '₎',
  a: 'ₐ',
  e: 'ₑ',
  h: 'ₕ',
  i: 'ᵢ',
  j: 'ⱼ',
  k: 'ₖ',
  l: 'ₗ',
  m: 'ₘ',
  n: 'ₙ',
  o: 'ₒ',
  p: 'ₚ',
  r: 'ᵣ',
  s: 'ₛ',
  t: 'ₜ',
  u: 'ᵤ',
  v: 'ᵥ',
  x: 'ₓ',
};

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '=': '⁼',
  '(': '⁽',
  ')': '⁾',
  n: 'ⁿ',
  i: 'ⁱ',
  T: 'ᵀ',
};

const COMMAND_MAP: Record<string, string> = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  Gamma: 'Γ',
  delta: 'δ',
  Delta: 'Δ',
  epsilon: 'ε',
  varepsilon: 'ε',
  zeta: 'ζ',
  eta: 'η',
  theta: 'θ',
  Theta: 'Θ',
  iota: 'ι',
  kappa: 'κ',
  lambda: 'λ',
  Lambda: 'Λ',
  mu: 'μ',
  nu: 'ν',
  xi: 'ξ',
  pi: 'π',
  Pi: 'Π',
  rho: 'ρ',
  sigma: 'σ',
  Sigma: 'Σ',
  tau: 'τ',
  phi: 'φ',
  varphi: 'φ',
  Phi: 'Φ',
  chi: 'χ',
  psi: 'ψ',
  Psi: 'Ψ',
  omega: 'ω',
  Omega: 'Ω',
  nabla: '∇',
  partial: '∂',
  cdot: '·',
  times: '×',
  div: '÷',
  pm: '±',
  mp: '∓',
  le: '≤',
  leq: '≤',
  ge: '≥',
  geq: '≥',
  ne: '≠',
  neq: '≠',
  approx: '≈',
  equiv: '≡',
  sim: '∼',
  circ: '°',
  infty: '∞',
  max: 'max',
  min: 'min',
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  cot: 'cot',
  sec: 'sec',
  csc: 'csc',
  arcsin: 'arcsin',
  arccos: 'arccos',
  arctan: 'arctan',
  ln: 'ln',
  log: 'log',
  exp: 'exp',
  det: 'det',
  arg: 'arg',
  argmin: 'argmin',
  argmax: 'argmax',
  to: '→',
  rightarrow: '→',
  leftarrow: '←',
  Rightarrow: '⇒',
  Leftrightarrow: '⇔',
  in: '∈',
  notin: '∉',
  forall: '∀',
  exists: '∃',
  sum: 'Σ',
  prod: 'Π',
  int: '∫',
  prime: '′',
  langle: '⟨',
  rangle: '⟩',
  quad: ' ',
  qquad: ' ',
};

const KEEP_TRAILING_SPACE_CMDS = new Set([
  'cdot',
  'times',
  'div',
  'pm',
  'mp',
  'le',
  'leq',
  'ge',
  'geq',
  'ne',
  'neq',
  'approx',
  'equiv',
  'sim',
  'to',
  'rightarrow',
  'leftarrow',
  'Rightarrow',
  'Leftrightarrow',
  'in',
  'notin',
  'quad',
  'qquad',
]);

function readGroup(str: string, startIdx: number): { content: string; nextIdx: number } {
  if (str[startIdx] !== '{') {
    return { content: str[startIdx] ?? '', nextIdx: startIdx + 1 };
  }
  let depth = 0;
  let i = startIdx;
  while (i < str.length) {
    if (str[i] === '{') depth += 1;
    else if (str[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        return { content: str.slice(startIdx + 1, i), nextIdx: i + 1 };
      }
    }
    i += 1;
  }
  return { content: str.slice(startIdx + 1), nextIdx: str.length };
}

function toUnicodeScript(text: string, map: Record<string, string>): string | null {
  if (!text) return null;
  let out = '';
  for (const ch of text) {
    const mapped = map[ch];
    if (!mapped) return null;
    out += mapped;
  }
  return out;
}

function texMathToPlain(expr: string): string {
  let out = '';
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if (ch === '\\') {
      const next = expr[i + 1];
      if (next === ',' || next === ';' || next === ':' || next === ' ') {
        out += ' ';
        i += 2;
        continue;
      }
      if (next === '!') {
        i += 2;
        continue;
      }
      if (next === '|' ) {
        out += '||';
        i += 2;
        continue;
      }
      if (next === '{' || next === '}' || next === '$') {
        out += next;
        i += 2;
        continue;
      }

      const cmdMatch = expr.slice(i + 1).match(/^[A-Za-z]+/);
      if (cmdMatch) {
        const cmd = cmdMatch[0];
        i += 1 + cmd.length;

        if (cmd === 'left' || cmd === 'right') {
          if (expr[i] === '.') i += 1;
          continue;
        }
        if (cmd === 'text' || cmd === 'mathrm' || cmd === 'mathbf' || cmd === 'boldsymbol' || cmd === 'operatorname') {
          while (expr[i] === ' ') i += 1;
          const grp = readGroup(expr, i);
          i = grp.nextIdx;
          out += grp.content;
          continue;
        }
        if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
          while (expr[i] === ' ') i += 1;
          const num = readGroup(expr, i);
          i = num.nextIdx;
          while (expr[i] === ' ') i += 1;
          const den = readGroup(expr, i);
          i = den.nextIdx;
          out += `(${texMathToPlain(num.content)})/(${texMathToPlain(den.content)})`;
          continue;
        }
        if (cmd === 'sqrt') {
          while (expr[i] === ' ') i += 1;
          if (expr[i] === '[') {
            const closeBracket = expr.indexOf(']', i);
            if (closeBracket !== -1) i = closeBracket + 1;
          }
          while (expr[i] === ' ') i += 1;
          const rad = readGroup(expr, i);
          i = rad.nextIdx;
          out += `√(${texMathToPlain(rad.content)})`;
          continue;
        }
        if (cmd in COMMAND_MAP) {
          const replacement = COMMAND_MAP[cmd];
          out += replacement;
          if (!KEEP_TRAILING_SPACE_CMDS.has(cmd)) {
            const endsWithAlnum = /[A-Za-z0-9]$/.test(replacement);
            if (expr[i] === ' ' && (!endsWithAlnum || !/[A-Za-z]/.test(expr[i + 1] ?? ''))) {
              i += 1;
            }
          }
          continue;
        }
        out += cmd;
        continue;
      }

      i += 1;
      continue;
    }

    if (ch === '_' || ch === '^') {
      const isSub = ch === '_';
      i += 1;
      while (expr[i] === ' ') i += 1;
      const grp = readGroup(expr, i);
      i = grp.nextIdx;
      const inner = texMathToPlain(grp.content).trim();
      const mapped = toUnicodeScript(inner, isSub ? SUBSCRIPT_MAP : SUPERSCRIPT_MAP);
      if (mapped !== null) {
        out += mapped;
      } else if (inner.length > 0) {
        out += ` ${inner}`;
      }
      continue;
    }

    if (ch === '{' || ch === '}') {
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out.replace(/\s+/g, ' ').trim();
}

/**
 * Converts a `$...$` math-markup string into a clean plain-text string for
 * `aria-live`, `aria-label`, `title`, and other non-DOM-rendered contexts.
 * Guarantees no raw `_` or `^` characters remain in math expressions.
 */
export function mathMarkupToPlain(src: string): string {
  const segments = splitMathMarkup(src);
  return segments
    .map((seg) => (seg.type === 'math' ? texMathToPlain(seg.value) : seg.value))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}
