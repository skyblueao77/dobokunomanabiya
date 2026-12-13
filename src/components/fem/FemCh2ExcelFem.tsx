import React, { useMemo, useState } from 'react';
import { useI18n } from '../../utils/i18n';
import {
  buildExcelFemWorkbook,
  round2,
  toExcelDelimited,
  type ExcelCell,
  type ExcelFemMode,
} from '../../utils/matrixFemPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { CopyTextButton } from '../CopyTextButton';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

interface FemCh2Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

const EXCEL_HEADER_MATH: Record<string, string> = {
  'K_ff (2x2)': '$\\mathbf{K}_{ff}$ (2×2)',
  'K_ff^(-1) [MINVERSE]': '$\\mathbf{K}_{ff}^{-1}$ [MINVERSE]',
  'u_free [MMULT] (m)': '$\\mathbf{u}_f$ [MMULT] (m)',
  'u3, v3 [MMULT] (m)': '$(u_3, v_3)$ [MMULT] (m)',
  'f_app': '$\\mathbf{f}_{\\text{app}}$',
};

function colLetter(col: number): string {
  return String.fromCharCode(65 + col);
}

function downloadSheetFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const FemCh2ExcelFem: React.FC<FemCh2Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { locale, t } = useI18n();
  const [mode, setMode] = useState<ExcelFemMode>('1d-bar-2el');
  const [showFormulas, setShowFormulas] = useState(false);
  const [selectedRef, setSelectedRef] = useState('G16');

  // 1D bar inputs (default matches topic 12 textbook example)
  const [ea1, setEa1] = useState(200);
  const [ea2, setEa2] = useState(200);
  const [f2, setF2] = useState(30);
  const [f3, setF3] = useState(20);

  // 2D truss inputs
  const [spanX, setSpanX] = useState(6);
  const [heightY, setHeightY] = useState(4);
  const [trussFx, setTrussFx] = useState(30);
  const [trussFy, setTrussFy] = useState(-40);

  const workbook = useMemo(
    () =>
      buildExcelFemWorkbook({
        mode,
        locale,
        ea1: mode === '1d-bar-2el' ? ea1 : 20000,
        ea2,
        l1: 1,
        l2: 1,
        f2,
        f3,
        spanX,
        heightY,
        fx: trussFx,
        fy: trussFy,
      }),
    [mode, locale, ea1, ea2, f2, f3, spanX, heightY, trussFx, trussFy]
  );

  const activeCell: ExcelCell | undefined =
    workbook.cellMap[selectedRef] ??
    workbook.cellMap[mode === '1d-bar-2el' ? 'G16' : 'G10'] ??
    workbook.cells[0];

  const activeDeps = useMemo(() => new Set(activeCell?.dependencies ?? []), [activeCell]);

  const roleLabel = (role?: ExcelCell['role']) => {
    switch (role) {
      case 'header':
        return t('見出し', 'Header');
      case 'input':
        return t('入力セル', 'Input');
      case 'formula':
        return t('数式セル', 'Formula');
      case 'result':
        return t('結果セル', 'Result');
      default:
        return t('ラベル', 'Label');
    }
  };

  const renderCellDisplay = (cell: ExcelCell) => {
    if (showFormulas && cell.formula) {
      return <code className="font-mono text-[11px] break-all">{cell.formula}</code>;
    }
    const mappedMath = EXCEL_HEADER_MATH[cell.displayValue];
    if (mappedMath) {
      return <MathText text={mappedMath} />;
    }
    if (/[_^]/.test(cell.displayValue)) {
      return <code className="font-mono text-[11px]">{cell.displayValue}</code>;
    }
    return <span>{cell.displayValue}</span>;
  };

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'fem-ch2-q1',
        kind: 'numeric',
        category: t('Excel MINVERSE / MMULT 計算', 'Excel MINVERSE / MMULT'),
        title: t(
          '問1：Excel MMULT / MINVERSE シートの節点変位 $u_3$（セル G16）',
          'Q1: Excel MMULT / MINVERSE Displacement Result $u_3$ at Cell G16'
        ),
        statement: t(
          '1次元2要素モデルで $EA_1 = 200$ kN、$EA_2 = 200$ kN、要素長 $L_1 = L_2 = 1.0$ m、外力 $F_2 = 30$ kN、$F_3 = 20$ kN のとき、セル G16 の数式 =INDEX(MMULT(D15:E16,F11:F12),2,1) が返す先端変位 $u_3$ (m) を求めよ。',
          'In the 1D 2-element sheet with $EA_1 = EA_2 = 200$ kN, $L_1 = L_2 = 1.0$ m, $F_2 = 30$ kN, and $F_3 = 20$ kN, find tip displacement $u_3$ (m) returned in cell G16 by =INDEX(MMULT(D15:E16,F11:F12),2,1).'
        ),
        mathContext:
          '\\mathbf{K}_{ff} = \\begin{pmatrix} 400 & -200 \\\\ -200 & 200 \\end{pmatrix},\\quad \\mathbf{K}_{ff}^{-1} = \\begin{pmatrix} 0.005 & 0.005 \\\\ 0.005 & 0.010 \\end{pmatrix}',
        expectedValue: 0.35,
        tolerance: 0.005,
        unit: 'm',
        inputHint: t('例: 0.35', 'e.g. 0.35'),
        hint: t(
          'セル D16:E16（逆行列の第2行）は $[0.005,\\; 0.010]$ です。外力ベクトル $[30;\\; 20]$ と内積（MMULT の第2行）を取ると $0.005\\times 30 + 0.010\\times 20$ になります。',
          'Row 2 of MINVERSE(B15:C16) in D16:E16 is $[0.005,\\; 0.010]$. Taking its dot product with $[30;\\; 20]$ gives $0.005\\times 30 + 0.010\\times 20$.'
        ),
        steps: [
          {
            label: t('逆剛性行列を MINVERSE で求める', 'Invert $\\mathbf{K}_{ff}$ via MINVERSE'),
            math: '\\mathbf{K}_{ff}^{-1} = \\frac{1}{400\\times 200 - (-200)^2}\\begin{pmatrix}200 & 200 \\\\ 200 & 400\\end{pmatrix} = \\begin{pmatrix}0.005 & 0.005 \\\\ 0.005 & 0.010\\end{pmatrix}',
          },
          {
            label: t('MMULT で変位ベクトルを掛け合わせる', 'Multiply by nodal force vector via MMULT'),
            math: 'u_2 = 0.005(30)+0.005(20) = 0.25\\text{ m},\\qquad u_3 = 0.005(30)+0.010(20) = 0.35\\text{ m}',
          },
        ],
        answerSummary: 'G16 ($u_3$) = $0.3500\\text{ m}$',
        onApplyPreset: () => {
          setMode('1d-bar-2el');
          setEa1(200);
          setEa2(200);
          setF2(30);
          setF3(20);
          setSelectedRef('G16');
        },
      },
      {
        id: 'fem-ch2-q2',
        kind: 'choice',
        category: t('境界条件と特異行列', 'Boundary Conditions & Singularity'),
        title: t(
          '問2：Excel で境界条件適用前の全体行列に MINVERSE を使うとエラーになる理由',
          'Q2: Why Applying MINVERSE to Unrestrained Global K Fails in Excel'
        ),
        statement: t(
          '固定条件（$u_1 = 0$）による行・列削除を行う前の 3×3 全体剛性行列（セル範囲 B10:D12）に対して直接 =MINVERSE(B10:D12) を実行すると Excel でエラーになる。その数理的理由として正しいものはどれか。',
          'Why does running =MINVERSE(B10:D12) directly on the unrestrained 3×3 global stiffness matrix before removing fixed DOF rows/columns return a #NUM! or #VALUE! error in Excel?'
        ),
        choices: [
          {
            id: 'singular-bc',
            label: t(
              '支点拘束がない全体剛性行列 K は剛体並進モード（u = const）を含み行列式が 0（特異行列）で逆行列が存在しないため',
              'Unrestrained K allows rigid-body translation (det K = 0, singular matrix) so no matrix inverse exists until fixed DOFs are partitioned out'
            ),
          },
          {
            id: 'odd-size',
            label: t(
              'Excel の MINVERSE 関数は 2×2 以下の偶数サイズ行列しか計算できない仕様であるため',
              'Excel MINVERSE only supports 2×2 or even-sized matrices'
            ),
          },
          {
            id: 'negative-diag',
            label: t(
              'ばね剛性の非対角項が負の数値を含むと逆行列が定義できないため',
              'Negative off-diagonal stiffness entries make matrix inversion undefined'
            ),
          },
        ],
        correctChoiceId: 'singular-bc',
        hint: t(
          '第1行・第2行・第3行を足すとすべて 0 になる（全節点が同じだけ移動しても伸びが 0）ことから $\\det\\mathbf{K} = 0$ を確認できます。',
          'Summing all columns of unconstrained K gives $[0, 0, 0]^\\top$, meaning rigid-body translation causes zero force and $\\det\\mathbf{K} = 0$.'
        ),
        steps: [
          {
            label: t('剛体運動の零空間を確認する', 'Verify rigid-body nullspace'),
            math: '\\mathbf{K}\\begin{pmatrix}1 \\\\ 1 \\\\ 1\\end{pmatrix} = \\begin{pmatrix}0 \\\\ 0 \\\\ 0\\end{pmatrix} \\implies \\det\\mathbf{K} = 0',
          },
        ],
        answerSummary: t(
          '剛体運動により det(K) = 0 となるため（境界条件で $\\mathbf{K}_{ff}$ に縮約してから MINVERSE を適用する）',
          'Singular global K (det K = 0 due to rigid-body motion) — partition to $\\mathbf{K}_{ff}$ before MINVERSE'
        ),
      },
    ],
    [t]
  );

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '第2章（トピック12）：エクセルを用いた有限要素法（MINVERSE・MMULT・数式連動）',
              'Ch. 2 (Topic 12): Spreadsheet FEM in Excel (MINVERSE, MMULT & Formula Tracing)'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第2章 / 全4章', 'Chapter 2 of 4')}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('① 要素剛性と重ね合わせをセル参照で組む', '1. Cell References for Matrix Assembly')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {t(
                '入力ブロック（B3:E6）から要素剛性 k1, k2 を計算し、共有節点 DOF 2 の対角セル C11 へ "=B5+E5" と加算するだけで重ね合わせを表現できます。',
                'Compute element stiffnesses k1 and k2 in parameter cells, then encode assembly at shared node DOF 2 directly with cell formula additions.'
              )}
            </p>
            <code className="block rounded bg-slate-900/5 dark:bg-white/5 px-2.5 py-1.5 font-mono text-xs">
              C11: =B5+E5 &nbsp;|&nbsp; D11: =-E5
            </code>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('② 境界条件で縮約し MINVERSE + MMULT で解く', '2. Partition Kff and Solve with MINVERSE + MMULT')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {t(
                '固定節点の行・列を除いた Kff 範囲に MINVERSE を適用し、続けて MMULT で外力列ベクトルを掛けて未知変位を一括算出します。',
                'After extracting free DOFs into Kff, invert with MINVERSE and multiply by the force vector via MMULT to obtain nodal displacements.'
              )}
            </p>
            <code className="block rounded bg-slate-900/5 dark:bg-white/5 px-2.5 py-1.5 font-mono text-xs">
              G15: =INDEX(MMULT(D15:E16,F11:F12),1,1)
            </code>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('③ CSV / TSV でそのまま Excel に貼り付け可能', '3. Downloadable CSV (BOM) & Pasteable TSV')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {t(
                'Excel（日本語版 Windows Excel でも文字化けしない UTF-8 BOM 付き CSV）またはクリップボード TSV としてダウンロードし、表計算ソフト上で式ごと再現できます。',
                'Export as UTF-8 BOM CSV or copy raw TSV with intact Excel formulas ready to paste into Excel or Google Sheets.'
              )}
            </p>
            <MathFormula wrap math={`\\mathbf{u}_f = \\mathbf{K}_{ff}^{-1}\\mathbf{f}_f \\iff \\texttt{MMULT(MINVERSE(}\\mathbf{K}_{ff}\\texttt{),}\\,\\mathbf{f}_f\\texttt{)}`} />
          </div>
        </div>
      </section>

      {/* 2. 想像パート（インタラクティブ Excel ワークシート） */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold">
              {t(
                '2. 想像：対話型 Excel FEM ワークシート（セルクリックで数式と依存先をトレース）',
                '2. Visualize: Interactive Excel FEM Sheet (Click Cells to Trace Formulas)'
              )}
            </h2>
            <p className="text-xs app-text-muted mt-0.5">
              {t(
                'スライダーを変えると全セルがリアルタイム再計算されます。「数式表示」で全セルの =MINVERSE / =MMULT を一覧でき、CSV/TSV 出力もできます。',
                'Moving sliders recalculates all Excel cells live. Toggle Formulas view or download ready-to-run CSV/TSV templates.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5" role="group" aria-label={t('シートモデルの切替', 'Select Excel sheet template')}>
              <button
                type="button"
                aria-pressed={mode === '1d-bar-2el'}
                onClick={() => {
                  setMode('1d-bar-2el');
                  setSelectedRef('G16');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  mode === '1d-bar-2el'
                    ? 'bg-blue-700 text-white'
                    : 'app-surface-subtle hover:opacity-80'
                }`}
              >
                {t('1D 2要素棒モデル', '1D 2-Element Bar')}
              </button>
              <button
                type="button"
                aria-pressed={mode === '2d-truss-2bar'}
                onClick={() => {
                  setMode('2d-truss-2bar');
                  setSelectedRef('G10');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  mode === '2d-truss-2bar'
                    ? 'bg-blue-700 text-white'
                    : 'app-surface-subtle hover:opacity-80'
                }`}
              >
                {t('2D 2部材トラス', '2D 2-Bar Truss')}
              </button>
            </div>

            <button
              type="button"
              aria-pressed={showFormulas}
              onClick={() => setShowFormulas((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                showFormulas
                  ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                  : 'border-[var(--border-control)] app-surface-subtle'
              }`}
            >
              {showFormulas ? t('計算値表示へ', 'Show Values') : t('数式表示 (=fx)', 'Show Formulas (=fx)')}
            </button>
          </div>
        </div>

        {/* Inputs + Formula Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 app-surface-subtle rounded-lg p-4 space-y-2">
            {mode === '1d-bar-2el' ? (
              <>
                <SliderInput
                  label={t('要素1 軸剛性 (B3)', 'Elem 1 Rigidity (B3)')}
                  symbol="EA1"
                  symbolTex="EA_1"
                  unit="kN"
                  value={ea1}
                  min={50}
                  max={600}
                  step={10}
                  onChange={setEa1}
                />
                <SliderInput
                  label={t('要素2 軸剛性 (E3)', 'Elem 2 Rigidity (E3)')}
                  symbol="EA2"
                  symbolTex="EA_2"
                  unit="kN"
                  value={ea2}
                  min={50}
                  max={600}
                  step={10}
                  onChange={setEa2}
                />
                <SliderInput
                  label={t('節点2 外力 (B6)', 'Node 2 Load (B6)')}
                  symbol="F2"
                  symbolTex="F_2"
                  unit="kN"
                  value={f2}
                  min={-50}
                  max={100}
                  step={5}
                  onChange={setF2}
                />
                <SliderInput
                  label={t('節点3 外力 (E6)', 'Node 3 Load (E6)')}
                  symbol="F3"
                  symbolTex="F_3"
                  unit="kN"
                  value={f3}
                  min={-50}
                  max={100}
                  step={5}
                  onChange={setF3}
                />
              </>
            ) : (
              <>
                <SliderInput
                  label={t('トラススパン (B3)', 'Truss Span (B3)')}
                  symbol="Lx"
                  symbolTex="L_x"
                  unit="m"
                  value={spanX}
                  min={3}
                  max={10}
                  step={0.5}
                  onChange={setSpanX}
                />
                <SliderInput
                  label={t('頂点高さ (E3)', 'Apex Height (E3)')}
                  symbol="h"
                  unit="m"
                  value={heightY}
                  min={1.5}
                  max={6}
                  step={0.5}
                  onChange={setHeightY}
                />
                <SliderInput
                  label={t('水平荷重 (B6)', 'Horizontal Load (B6)')}
                  symbol="Fx"
                  symbolTex="F_x"
                  unit="kN"
                  value={trussFx}
                  min={-60}
                  max={60}
                  step={5}
                  onChange={setTrussFx}
                />
                <SliderInput
                  label={t('鉛直荷重 (E6)', 'Vertical Load (E6)')}
                  symbol="Fy"
                  symbolTex="F_y"
                  unit="kN"
                  value={trussFy}
                  min={-100}
                  max={40}
                  step={5}
                  onChange={setTrussFy}
                />
              </>
            )}

            {/* Download & Copy toolbar */}
            <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadSheetFile(
                    toExcelDelimited(workbook, ',', true),
                    `${mode}-fem-excel.csv`,
                    'text/csv;charset=utf-8'
                  )
                }
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition"
              >
                {t('CSV出力 (UTF-8 BOM)', 'Download CSV (BOM)')}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadSheetFile(
                    toExcelDelimited(workbook, '\t', false),
                    `${mode}-fem-excel.tsv`,
                    'text/tab-separated-values;charset=utf-8'
                  )
                }
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold app-surface border border-[var(--border-control)] hover:opacity-80 transition"
              >
                {t('TSV出力', 'Download TSV')}
              </button>
              <CopyTextButton
                getTextToCopy={() => toExcelDelimited(workbook, '\t', false)}
                label={t('全シートTSVをコピー', 'Copy Sheet TSV')}
                copiedLabel={t('TSVをコピーしました', 'Copied TSV')}
              />
            </div>
          </div>

          {/* Right side: Formula bar + 2D Excel grid */}
          <div className="lg:col-span-8 space-y-3 min-w-0">
            {/* Formula Bar */}
            <div className="app-surface-subtle rounded-lg px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="font-mono font-bold px-2 py-0.5 rounded bg-blue-700 text-white shrink-0">
                  {activeCell?.ref ?? selectedRef}
                </span>
                <span className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] text-[11px] app-text-muted shrink-0">
                  {roleLabel(activeCell?.role)}
                </span>
                <span className="font-mono font-semibold app-text-muted shrink-0">fx =</span>
                <code className="font-mono text-xs break-all">
                  {activeCell?.formula ?? String(activeCell?.rawValue ?? '')}
                </code>
              </div>
              {activeCell?.formula && (
                <CopyTextButton
                  getTextToCopy={() => activeCell.formula ?? ''}
                  label={t('数式をコピー', 'Copy Formula')}
                  copiedLabel={t('数式コピー済', 'Formula Copied')}
                />
              )}
            </div>

            {activeCell?.dependencies && activeCell.dependencies.length > 0 && (
              <p className="text-[11px] app-text-muted">
                {t('依存セル（緑枠ハイライト）: ', 'Referenced precedent cells (highlighted green): ')}
                <code className="font-mono">{activeCell.dependencies.join(', ')}</code>
                {' · '}
                {t('現在値 = ', 'Evaluated value = ')}
                <strong className="font-mono">{activeCell.displayValue}</strong>
              </p>
            )}

            {/* 2D Excel Grid (table-scroll-region ONLY — do NOT use responsive-data-table!) */}
            <div
              className="table-scroll-region rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]"
              tabIndex={0}
              role="region"
              aria-label={t('対話型 Excel FEM ワークシート（A列〜G列）', 'Interactive Excel FEM worksheet grid (Columns A to G)')}
            >
              <table className="w-full min-w-[740px] border-collapse text-xs">
                <thead>
                  <tr className="app-surface-subtle border-b border-[var(--border-subtle)]">
                    <th scope="col" className="w-10 px-2 py-1.5 text-center font-mono app-text-muted border-r border-[var(--border-subtle)]">
                      #
                    </th>
                    {Array.from({ length: workbook.numCols }, (_, colIdx) => (
                      <th
                        key={`col-${colIdx}`}
                        scope="col"
                        className="px-2 py-1.5 text-center font-mono font-bold border-r last:border-r-0 border-[var(--border-subtle)]"
                      >
                        {colLetter(colIdx)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: workbook.numRows }, (_, rIdx) => {
                    const rowNum = rIdx + 1;
                    return (
                      <tr key={`row-${rowNum}`} className="border-b last:border-b-0 border-[var(--border-subtle)]">
                        <th
                          scope="row"
                          className="app-surface-subtle px-2 py-1 text-center font-mono app-text-muted border-r border-[var(--border-subtle)]"
                        >
                          {rowNum}
                        </th>
                        {Array.from({ length: workbook.numCols }, (__, cIdx) => {
                          const ref = `${colLetter(cIdx)}${rowNum}`;
                          const cell = workbook.cellMap[ref];
                          const isSelected = activeCell?.ref === ref;
                          const isDep = activeDeps.has(ref);
                          let bgClass = '';
                          if (cell?.role === 'header') {
                            bgClass = 'bg-slate-500/10 font-bold';
                          } else if (cell?.role === 'input') {
                            bgClass = 'bg-blue-500/10 font-semibold';
                          } else if (cell?.role === 'result') {
                            bgClass = 'bg-emerald-500/10 font-bold';
                          }
                          if (isDep) {
                            bgClass += ' ring-2 ring-inset ring-emerald-500';
                          }
                          if (isSelected) {
                            bgClass += ' ring-2 ring-inset ring-blue-600 bg-blue-500/15';
                          }

                          return (
                            <td
                              key={ref}
                              className={`p-0 border-r last:border-r-0 border-[var(--border-subtle)] align-middle ${bgClass}`}
                            >
                              {cell ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedRef(ref)}
                                  className="w-full h-full px-2 py-1.5 text-left font-sans focus:outline-none hover:bg-blue-500/10"
                                  aria-label={`${ref}: ${cell.formula ?? cell.displayValue}`}
                                >
                                  {renderCellDisplay(cell)}
                                </button>
                              ) : (
                                <span className="block px-2 py-1.5" aria-hidden="true" />
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {mode === '1d-bar-2el' ? (
              <div className="app-surface-subtle rounded-lg p-3 text-xs flex flex-wrap gap-4 justify-between">
                <span>
                  <MathText text={`$u_2 (G15) = ${workbook.cellMap.G15?.displayValue ?? '0'}$ m`} />
                </span>
                <span>
                  <MathText text={`$u_3 (G16) = ${workbook.cellMap.G16?.displayValue ?? '0'}$ m`} />
                </span>
                <span>
                  <MathText text={`$N_1 (B18) = ${round2(Number(workbook.cellMap.B18?.rawValue ?? 0))}$ kN`} />
                </span>
                <span>
                  <MathText text={`$N_2 (E18) = ${round2(Number(workbook.cellMap.E18?.rawValue ?? 0))}$ kN`} />
                </span>
              </div>
            ) : (
              <div className="app-surface-subtle rounded-lg p-3 text-xs flex flex-wrap gap-4 justify-between">
                <span>
                  <MathText text={`$u_3 (G9) = ${workbook.cellMap.G9?.displayValue ?? '0'}$ m`} />
                </span>
                <span>
                  <MathText text={`$v_3 (G10) = ${workbook.cellMap.G10?.displayValue ?? '0'}$ m`} />
                </span>
                <span>
                  <MathText text={`$N_1 (B12) = ${workbook.cellMap.B12?.displayValue ?? '0'}$ kN`} />
                </span>
                <span>
                  <MathText text={`$N_2 (E12) = ${workbook.cellMap.E12?.displayValue ?? '0'}$ kN`} />
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. 確認・定着パート */}
      <ChapterExercisePanel
        chapterTitle={t('第2章の確認演習', 'Chapter 2 Practice Exercises')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
