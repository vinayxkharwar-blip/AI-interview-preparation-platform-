import { getCompanyProfile } from './companyProfiles.js';

/**
 * Single source of truth for Round 2 pass threshold:
 * Average score >= 6 on a 1-10 scale maps to 60%.
 * Imported by both server technicalRoundPassed() and Round 2 UI meta.
 */
export const TECHNICAL_PASS_AVERAGE_SCORE = 6;
export const TECHNICAL_PASS_CUTOFF_PERCENT = TECHNICAL_PASS_AVERAGE_SCORE * 10;

export const ROUND_ACCENT_STYLES = {
  purple: {
    badgeBg: 'bg-purple-100',
    badgeBorder: 'border-purple-300',
    badgeText: 'text-purple-800',
  },
  blue: {
    badgeBg: 'bg-blue-100',
    badgeBorder: 'border-blue-300',
    badgeText: 'text-blue-800',
  },
  green: {
    badgeBg: 'bg-emerald-100',
    badgeBorder: 'border-emerald-300',
    badgeText: 'text-emerald-800',
  },
  amber: {
    badgeBg: 'bg-amber-100',
    badgeBorder: 'border-amber-300',
    badgeText: 'text-[#F47721]',
  },
};

export const PLACEMENT_ROUNDS = [
  {
    id: 'round1_aptitude',
    copyKey: 'round1',
    order: 1,
    label: 'Round 1',
    title: 'Aptitude Test',
    description: 'Timed MCQs and company-wise verified PYQs.',
    accent: 'purple',
    icon: 'Brain',
    meta: [
      { label: 'Format', value: 'Timed MCQs' },
    ],
  },
  {
    id: 'round2_technical',
    copyKey: 'round2',
    order: 2,
    label: 'Round 2',
    title: 'Technical Interview',
    description: 'AI-powered technical questions.',
    accent: 'blue',
    icon: 'Code2',
    meta: [
      { label: 'Focus', value: 'DSA + CS Core' },
      { label: 'Cutoff', value: `${TECHNICAL_PASS_CUTOFF_PERCENT}%` },
    ],
  },
  {
    id: 'round3_gd',
    copyKey: 'round3',
    order: 3,
    label: 'Round 3',
    title: 'Group Discussion',
    description: 'AI-moderated discussion practice.',
    accent: 'green',
    icon: 'Users',
    meta: [
      { label: 'Duration', value: 'Varies' },
      { label: 'Focus', value: 'Communication' },
    ],
  },
  {
    id: 'round4_resume',
    copyKey: 'round4',
    order: 4,
    label: 'Round 4',
    title: 'Project & Resume Round',
    description: 'Practice questions based on your projects and resume',
    accent: 'amber',
    icon: 'FileText',
    meta: [
      { label: 'Questions', value: '4 to 6' },
      { label: 'Source', value: 'Your resume' },
    ],
  },
];

/**
 * Resolves display meta chips for a round using dynamic company/round state
 * so cutoff values are never hardcoded.
 */
export function getPlacementRoundMeta(round, { companyId = '', roundState = {} } = {}) {
  const baseMeta = Array.isArray(round?.meta) ? [...round.meta] : [];

  if (round?.id === 'round1_aptitude') {
    const profile = getCompanyProfile(companyId);
    const cutoffValue = companyId
      ? profile.passCutoffPercentage
      : Number(roundState?.passThreshold) || profile.passCutoffPercentage;
    baseMeta.push({
      label: 'Cutoff',
      value: `${cutoffValue}%`,
    });
  }

  return baseMeta;
}

export default PLACEMENT_ROUNDS;
