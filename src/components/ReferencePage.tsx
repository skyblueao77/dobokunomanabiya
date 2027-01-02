import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Calculator, MessageSquareWarning, Printer, Scale } from 'lucide-react';
import { getSeoUnitsCatalog, type SeoKeyFormula, type SeoUnitsCatalog } from '../data/seoUnitsData';
import {
  LEARNING_UNITS,
  SUBJECTS,
  getSubjectName,
  getUnitSubtitle,
  getUnitTitle,
  type UnitId,
} from '../data/curriculum';
import { buildRoutePath, handleSpaLinkClick } from '../utils/router';
import { useI18n, type Locale } from '../utils/i18n';
import { MathFormula } from './MathFormula';
import { MathText } from './MathText';

interface ReferencePageProps {
  onOpenUnit: (unitId: UnitId) => void;
  onBackToPortal: () => void;
  onOpenFeedback?: () => void;
}

type ConverterCategory = 'stress' | 'force' | 'slope' | 'discharge' | 'permeability';

interface UnitOption {
  id: string;
  label: string;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

function getConverterDefs(
  locale: Locale
): Record<
  ConverterCategory,
  { title: string; subtitle: string; defaultValue: number; units: UnitOption[] }
> {
  const isEn = locale === 'en';
  return {
    stress: {
      title: isEn ? 'Stress & Earth Pressure' : '応力・圧力・土圧',
      subtitle: isEn
        ? 'Convert between SI units (kPa = kN/m², MPa = N/mm²), water head (mAq), and gravitational units'
        : 'SI 単位（kPa = kN/m², MPa = N/mm²）・水頭（mAq）・重力単位系の相互換算',
      defaultValue: 100,
      units: [
        { id: 'kPa', label: 'kPa (= kN/m²)', toBase: (v) => v, fromBase: (v) => v },
        { id: 'MPa', label: 'MPa (= N/mm²)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
        { id: 'Pa', label: 'Pa (= N/m²)', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
        {
          id: 'mAq',
          label: isEn ? 'mAq (water head, 1 m = 9.80665 kPa)' : 'mAq (水頭, 1 m = 9.80665 kPa)',
          toBase: (v) => v * 9.80665,
          fromBase: (v) => v / 9.80665,
        },
        {
          id: 'tf_m2',
          label: 'tf/m²',
          toBase: (v) => v * 9.80665,
          fromBase: (v) => v / 9.80665,
        },
        {
          id: 'kgf_cm2',
          label: 'kgf/cm²',
          toBase: (v) => v * 98.0665,
          fromBase: (v) => v / 98.0665,
        },
      ],
    },
    force: {
      title: isEn ? 'Force & Load' : '荷重・力',
      subtitle: isEn
        ? 'Convert common structural load and resultant earth-pressure units'
        : '構造計算・土圧合力に頻出する力の単位換算',
      defaultValue: 50,
      units: [
        { id: 'kN', label: 'kN', toBase: (v) => v, fromBase: (v) => v },
        { id: 'N', label: 'N', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
        { id: 'MN', label: 'MN', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
        { id: 'tf', label: 'tf', toBase: (v) => v * 9.80665, fromBase: (v) => v / 9.80665 },
        {
          id: 'kgf',
          label: 'kgf',
          toBase: (v) => (v * 9.80665) / 1000,
          fromBase: (v) => (v * 1000) / 9.80665,
        },
      ],
    },
    slope: {
      title: isEn ? 'Slope & Angle' : '勾配・角度',
      subtitle: isEn
        ? 'Convert channel slope I (ratio, ‰, %, 1/N) and angle θ'
        : '水路勾配 I（小数・‰・%・1/N）と斜面角度 θ の換算',
      defaultValue: 0.002,
      units: [
        {
          id: 'ratio',
          label: isEn ? 'Slope ratio I (e.g., 0.001)' : '勾配 I (小数, 例: 0.001)',
          toBase: (v) => v,
          fromBase: (v) => v,
        },
        {
          id: 'permille',
          label: isEn ? '‰ (per mille)' : '‰ (パーミル)',
          toBase: (v) => v / 1000,
          fromBase: (v) => v * 1000,
        },
        {
          id: 'percent',
          label: isEn ? '% (percent)' : '% (パーセント)',
          toBase: (v) => v / 100,
          fromBase: (v) => v * 100,
        },
        {
          id: 'deg',
          label: isEn ? 'Angle θ (deg)' : '角度 θ (deg)',
          toBase: (v) => (Math.abs(v) % 180 === 90 ? Infinity : Math.tan((v * Math.PI) / 180)),
          fromBase: (v) => (Math.atan(v) * 180) / Math.PI,
        },
        {
          id: 'rad',
          label: isEn ? 'Angle θ (rad)' : '角度 θ (rad)',
          toBase: (v) => (Math.abs(Math.cos(v)) < 1e-12 ? Infinity : Math.tan(v)),
          fromBase: (v) => Math.atan(v),
        },
      ],
    },
    discharge: {
      title: isEn ? 'Discharge' : '流量',
      subtitle: isEn
        ? 'Convert volumetric flow rates for open-channel and pipe hydraulics'
        : '河川・管水路・排水設計で頻出する体積流量の換算',
      defaultValue: 2.5,
      units: [
        { id: 'm3_s', label: 'm³/s', toBase: (v) => v, fromBase: (v) => v },
        { id: 'L_s', label: 'L/s', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
        { id: 'm3_min', label: 'm³/min', toBase: (v) => v / 60, fromBase: (v) => v * 60 },
        { id: 'm3_h', label: 'm³/h', toBase: (v) => v / 3600, fromBase: (v) => v * 3600 },
      ],
    },
    permeability: {
      title: isEn ? 'Permeability' : '透水係数',
      subtitle: isEn
        ? 'Convert hydraulic conductivity k across soil testing and drainage design units'
        : '土質試験・排水計算で頻出する透水係数 k の換算',
      defaultValue: 1e-4,
      units: [
        { id: 'm_s', label: 'm/s', toBase: (v) => v, fromBase: (v) => v },
        { id: 'cm_s', label: 'cm/s', toBase: (v) => v / 100, fromBase: (v) => v * 100 },
        { id: 'm_day', label: 'm/day', toBase: (v) => v / 86400, fromBase: (v) => v * 86400 },
        { id: 'mm_h', label: 'mm/h', toBase: (v) => v / 3.6e6, fromBase: (v) => v * 3.6e6 },
      ],
    },
  };
}

function getAllFormulasForUnit(
  seoUnitsCatalog: SeoUnitsCatalog,
  unitId: UnitId,
  fallbackNote: string
): {
  primary: { name: string; formula: string; note: string };
  extras: { name: string; formula: string; note: string }[];
} {
  const unitSeo = (
    seoUnitsCatalog.units as Record<
      string,
      { shortTitle?: string; keyFormulas?: SeoKeyFormula[] } | undefined
    >
  )[unitId];
  const list = unitSeo?.keyFormulas ?? [];
  if (list.length === 0) {
    return {
      primary: {
        name: unitSeo?.shortTitle ?? unitId,
        formula: '',
        note: fallbackNote,
      },
      extras: [],
    };
  }
  const mapFormula = (f: SeoKeyFormula) => ({
    name: f.name,
    formula: f.tex ?? f.formula,
    note: f.meaningMath ?? f.meaning,
  });
  return {
    primary: mapFormula(list[0]),
    extras: list.slice(1).map(mapFormula),
  };
}

function formatConverted(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs === 0) return '0';
  if (abs >= 1e6 || abs < 1e-4) return value.toExponential(4);
  return Number(value.toPrecision(6)).toString();
}

export const ReferencePage: React.FC<ReferencePageProps> = ({
  onOpenUnit,
  onBackToPortal,
  onOpenFeedback,
}) => {
  const { locale, isEn, t } = useI18n();
  const seoUnitsCatalog = useMemo(() => getSeoUnitsCatalog(locale), [locale]);
  const converterDefs = useMemo(() => getConverterDefs(locale), [locale]);

  const [category, setCategory] = useState<ConverterCategory>('stress');
  const [fromUnitId, setFromUnitId] = useState<string>('kPa');
  const [inputText, setInputText] = useState<string>('100');
  const [sheetSubject, setSheetSubject] = useState<string>('all');

  const currentDef = converterDefs[category];

  const handleSelectCategory = (next: ConverterCategory) => {
    setCategory(next);
    setFromUnitId(converterDefs[next].units[0].id);
    setInputText(String(converterDefs[next].defaultValue));
  };

  const convertedRows = useMemo(() => {
    const parsed = Number(inputText);
    if (!Number.isFinite(parsed)) {
      return currentDef.units.map((u) => ({ id: u.id, label: u.label, display: '—' }));
    }
    const sourceUnit = currentDef.units.find((u) => u.id === fromUnitId) ?? currentDef.units[0];
    const isVerticalSlope =
      category === 'slope' &&
      ((fromUnitId === 'deg' && Math.abs(parsed) % 180 === 90) ||
        (fromUnitId === 'rad' && Math.abs(Math.cos(parsed)) < 1e-12));
    if (isVerticalSlope) {
      return [
        ...currentDef.units.map((u) => ({
          id: u.id,
          label: u.label,
          display: u.id === 'deg' || u.id === 'rad' ? formatConverted(u.id === fromUnitId ? parsed : fromUnitId === 'deg' ? (parsed * Math.PI) / 180 : (parsed * 180) / Math.PI) : '∞',
        })),
        { id: 'inv_n', label: isEn ? 'Ratio form (1 / N)' : '分数勾配 (1 / N)', display: '1 / 0 (∞)' },
      ];
    }
    const baseValue = sourceUnit.toBase(parsed);
    const rows = currentDef.units.map((u) => ({
      id: u.id,
      label: u.label,
      display: formatConverted(u.fromBase(baseValue)),
    }));
    if (category === 'slope') {
      const invN =
        Math.abs(baseValue) > 1e-12
          ? `1 / ${formatConverted(1 / baseValue)}`
          : isEn
            ? 'Level (0)'
            : '水平 (0)';
      rows.push({
        id: 'inv_n',
        label: isEn ? 'Ratio form (1 / N)' : '分数勾配 (1 / N)',
        display: invN,
      });
    }
    return rows;
  }, [category, currentDef, fromUnitId, inputText, isEn]);

  const orderedUnits = useMemo(() => {
    const subjectOrder = new Map<string, number>(SUBJECTS.map((s, idx) => [s.id, idx]));
    return [...LEARNING_UNITS]
      .sort((a, b) => {
        const sa = subjectOrder.get(a.subjectId) ?? 99;
        const sb = subjectOrder.get(b.subjectId) ?? 99;
        if (sa !== sb) return sa - sb;
        return a.recommendedOrder - b.recommendedOrder;
      })
      .filter((u) => sheetSubject === 'all' || u.subjectId === sheetSubject);
  }, [sheetSubject]);

  return (
    <div className="space-y-6">
      <div className="app-surface rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs app-text-muted mb-1">
            <span>{t('全科目横断リファレンス', 'Cross-Subject Reference')}</span>
            <span aria-hidden="true">/</span>
            <span>{t('公式チートシート＆単位換算', 'Formula Cheat Sheet & Unit Converter')}</span>
          </div>
          <h1 id="main-content" tabIndex={-1} className="portal-h1 font-bold outline-none">
            {t(
              '土木工学・数理計画 公式チートシート＆単位換算ツール',
              'Civil Engineering & Optimization Formula Cheat Sheet & Unit Converter'
            )}
          </h1>
          <p className="text-xs sm:text-sm app-text-muted mt-1">
            {isEn
              ? `Instant civil engineering unit conversions, sign conventions across disciplines, and representative formulas for all ${LEARNING_UNITS.length} units.`
              : `レポート検算や試験勉強に使える頻出単位の即時換算、科目ごとの符号規約比較、収録全 ${LEARNING_UNITS.length} 単元の代表公式を 1 ページに集約しています。`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer"
            >
              <MessageSquareWarning className="h-3.5 w-3.5" aria-hidden="true" />
              {t('誤り・改善を報告', 'Report error')}
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            {t('印刷 / PDF 保存', 'Print / Save PDF')}
          </button>
          <button
            type="button"
            onClick={onBackToPortal}
            className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t('ポータルへ戻る', 'Back to Portal')}
          </button>
        </div>
      </div>

      {/* 1. インタラクティブ単位換算ツール */}
      <section aria-labelledby="converter-heading" className="app-surface rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="converter-heading" className="text-base font-bold flex items-center gap-2">
              <Calculator className="h-4 w-4 text-[var(--accent-color)]" aria-hidden="true" />
              {t('土木頻出 単位換算クイックツール', 'Quick Civil Engineering Unit Converter')}
            </h2>
            <p className="text-xs app-text-muted mt-0.5">{currentDef.subtitle}</p>
          </div>
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={t('換算カテゴリ選択', 'Select conversion category')}
          >
            {(Object.keys(converterDefs) as ConverterCategory[]).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={category === key}
                onClick={() => handleSelectCategory(key)}
                className={`interactive-btn rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                  category === key
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface-subtle'
                }`}
              >
                {converterDefs[key].title}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5 space-y-1">
            <label htmlFor="unit-conv-value" className="block text-xs font-semibold">
              {t('換算元の数値', 'Source value')}
            </label>
            <input
              id="unit-conv-value"
              type="number"
              step="any"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="app-surface w-full rounded-lg px-3 py-2 text-base sm:text-sm font-num"
            />
          </div>
          <div className="md:col-span-7 space-y-1">
            <label htmlFor="unit-conv-source" className="block text-xs font-semibold">
              {t('換算元の単位', 'Source unit')}
            </label>
            <select
              id="unit-conv-source"
              value={fromUnitId}
              onChange={(e) => setFromUnitId(e.target.value)}
              className="app-surface w-full rounded-lg px-3 py-2 text-base sm:text-sm"
            >
              {currentDef.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {convertedRows.map((row) => (
            <div
              key={row.id}
              className={`rounded-lg px-3.5 py-2.5 border ${
                row.id === fromUnitId
                  ? 'bg-blue-500/10 border-blue-500/35'
                  : 'app-surface-subtle'
              }`}
            >
              <div className="text-xs app-text-muted">{row.label}</div>
              <div className="text-base font-bold font-num mt-0.5">{row.display}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. 科目別の符号規約比較表 */}
      <section aria-labelledby="sign-convention-heading" className="app-surface rounded-2xl p-4 sm:p-5 space-y-3">
        <h2 id="sign-convention-heading" className="text-base font-bold flex items-center gap-2">
          <Scale className="h-4 w-4 text-[var(--accent-color)]" aria-hidden="true" />
          {t(
            '科目ごとの符号規約まとめ（日本の大学・高専標準）',
            'Engineering Sign Conventions Summary (Japanese Textbook Standards)'
          )}
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-label={t('符号規約の比較表', 'Sign conventions table')}
          className="table-scroll-region rounded-xl border border-[var(--border-subtle)]"
        >
          <table className="responsive-data-table w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="app-surface-subtle border-b border-[var(--border-subtle)]">
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  {t('分野', 'Subject')}
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  {t('物理量', 'Quantity')}
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  {t('本サイトの正 (+) 規約', 'Positive (+) Convention')}
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  {t('注意点（他分野との違い）', 'Notes (Cross-Field Differences)')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold text-left">
                  {t('土質力学', 'Soil Mechanics')}
                </th>
                <td data-label={t('物理量', 'Quantity')} className="px-3.5 py-2.5">
                  {t('垂直応力 σ / 有効応力 σ′', 'Normal stress σ / Effective stress σ′')}
                </td>
                <td data-label={t('本サイトの正 (+) 規約', 'Positive (+) Convention')} className="px-3.5 py-2.5">
                  {t('圧縮正（+）・引張負（−）', 'Compression (+), Tension (−)')}
                </td>
                <td data-label={t('注意点', 'Notes')} className="px-3.5 py-2.5 app-text-muted">
                  {t(
                    '機械工学・金属材料力学は一般に引張正',
                    'Mechanical engineering & strength of materials typically use tension (+)'
                  )}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold text-left">
                  {t('構造力学', 'Structural Mechanics')}
                </th>
                <td data-label={t('物理量', 'Quantity')} className="px-3.5 py-2.5">
                  {t('曲げモーメント図 (BMD)', 'Bending Moment Diagram (BMD)')}
                </td>
                <td data-label={t('本サイトの正 (+) 規約', 'Positive (+) Convention')} className="px-3.5 py-2.5">
                  {t(
                    '下側引張を正として下側に描画',
                    'Bottom-fiber tension positive (plotted on tension side / downward)'
                  )}
                </td>
                <td data-label={t('注意点', 'Notes')} className="px-3.5 py-2.5 app-text-muted">
                  {t(
                    '片持ち梁は上側引張（負値）のため上側に描画',
                    'Cantilevers have top tension (negative) and plot above the beam'
                  )}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold text-left">
                  {t('構造力学', 'Structural Mechanics')}
                </th>
                <td data-label={t('物理量', 'Quantity')} className="px-3.5 py-2.5">
                  {t('たわみ δ(x)', 'Deflection δ(x)')}
                </td>
                <td data-label={t('本サイトの正 (+) 規約', 'Positive (+) Convention')} className="px-3.5 py-2.5">
                  {t('鉛直下向きを正（EI y″ = −M）', 'Downward positive (EI y″ = −M)')}
                </td>
                <td data-label={t('注意点', 'Notes')} className="px-3.5 py-2.5 app-text-muted">
                  {t(
                    '上向き座標系では EI y″ = +M となる教科書もあり',
                    'Some textbooks use upward y with EI y″ = +M'
                  )}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold text-left">
                  {t('構造力学（不静定）', 'Structural (Indeterminate)')}
                </th>
                <td data-label={t('物理量', 'Quantity')} className="px-3.5 py-2.5">
                  {t('材端モーメント・節点角', 'Member-End Moment & Rotation')}
                </td>
                <td data-label={t('本サイトの正 (+) 規約', 'Positive (+) Convention')} className="px-3.5 py-2.5">
                  {t('たわみ角法・固定モーメント法は時計回り正', 'Clockwise positive (slope-deflection & Hardy Cross)')}
                </td>
                <td data-label={t('注意点', 'Notes')} className="px-3.5 py-2.5 app-text-muted">
                  {t(
                    'BMD 変換時は左端 +Mij、右端 −Mji（下側引張正）。',
                    'Convert to tension-bottom BMD: left +Mij, right −Mji.'
                  )}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold text-left">
                  {t('水理学', 'Hydraulics')}
                </th>
                <td data-label={t('物理量', 'Quantity')} className="px-3.5 py-2.5">
                  {t('重力加速度 g・勾配 I', 'Gravity g & Slope I')}
                </td>
                <td data-label={t('本サイトの正 (+) 規約', 'Positive (+) Convention')} className="px-3.5 py-2.5">
                  {t(
                    'g = 9.80665 m/s²、下り勾配を正',
                    'g = 9.80665 m/s², downward bed slope positive'
                  )}
                </td>
                <td data-label={t('注意点', 'Notes')} className="px-3.5 py-2.5 app-text-muted">
                  {t(
                    '1/1000 は I = 0.001（1‰ = 0.1%）',
                    '1/1000 equals I = 0.001 (1‰ = 0.1%)'
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. 全収録単元の代表公式チートシート */}
      <section aria-labelledby="formula-sheet-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="formula-sheet-heading" className="text-base font-bold">
            {isEn
              ? `Representative Formula Cheat Sheet (All ${LEARNING_UNITS.length} Units)`
              : `全 ${LEARNING_UNITS.length} 単元 代表公式チートシート`}
          </h2>
          <div
            className="flex flex-wrap gap-1.5 no-print"
            role="group"
            aria-label={t('公式一覧の科目フィルター', 'Filter formulas by subject')}
          >
            <button
              type="button"
              aria-pressed={sheetSubject === 'all'}
              onClick={() => setSheetSubject('all')}
              className={`interactive-btn rounded-lg px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                sheetSubject === 'all'
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'app-surface-subtle'
              }`}
            >
              {t(`すべて (${LEARNING_UNITS.length})`, `All (${LEARNING_UNITS.length})`)}
            </button>
            {SUBJECTS.map((s) => {
              const cnt = LEARNING_UNITS.filter((u) => u.subjectId === s.id).length;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={sheetSubject === s.id}
                  onClick={() => setSheetSubject(s.id)}
                  className={`interactive-btn rounded-lg px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                    sheetSubject === s.id
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'app-surface-subtle'
                  }`}
                >
                  {`${getSubjectName(s, locale)} (${cnt})`}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orderedUnits.map((unit) => {
            const subject = SUBJECTS.find((s) => s.id === unit.subjectId);
            const unitPath = buildRoutePath(unit.id, 'all', '', locale);
            const { primary, extras } = getAllFormulasForUnit(
              seoUnitsCatalog,
              unit.id,
              getUnitSubtitle(unit, locale)
            );
            return (
              <article
                key={unit.id}
                data-subject-theme={subject?.themeKey}
                className="app-surface rounded-xl p-4 flex flex-col justify-between gap-2 print-break-avoid"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs app-text-muted mb-1">
                    <span className="font-semibold text-[var(--subj-text,var(--text-muted))]">
                      {subject ? getSubjectName(subject, locale) : ''}
                    </span>
                    <a
                      href={unitPath}
                      aria-label={t(
                        `${getUnitTitle(unit, locale)}のシミュレーターを開く`,
                        `Open simulator for ${getUnitTitle(unit, locale)}`
                      )}
                      onClick={(e) => handleSpaLinkClick(e, () => onOpenUnit(unit.id))}
                      className="inline-flex items-center gap-1 text-[var(--accent-color)] font-semibold hover:underline no-print"
                    >
                      {t('シミュレーターを開く', 'Open Simulator')}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                  <h3 className="text-sm font-bold">{primary.name}</h3>
                  {primary.formula && (
                    <div className="app-surface-subtle rounded-lg px-3 py-2 my-2">
                      <MathFormula wrap math={primary.formula} />
                    </div>
                  )}
                </div>
                <p className="text-xs app-text-muted">
                  <MathText text={primary.note} />
                </p>
                {extras.length > 0 && (
                  <details className="border-t border-[var(--border-subtle)] pt-2 mt-1 text-xs">
                    <summary className="cursor-pointer font-semibold text-[var(--accent-color)] hover:underline">
                      {t(`その他の公式を表示（+${extras.length}件）`, `Show additional formulas (+${extras.length})`)}
                    </summary>
                    <div className="space-y-2.5 pt-2">
                      {extras.map((f, idx) => (
                        <div key={`${unit.id}-extra-${idx}`} className="space-y-1">
                          <div className="font-semibold text-[var(--text-primary)]">{f.name}</div>
                          {f.formula && (
                            <div className="app-surface-subtle rounded-lg px-2.5 py-1.5">
                              <MathFormula wrap math={f.formula} />
                            </div>
                          )}
                          <p className="app-text-muted">
                            <MathText text={f.note} />
                          </p>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default ReferencePage;
