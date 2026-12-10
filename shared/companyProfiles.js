/**
 * Single source of truth for company-specific Round 2 (Technical Interview) profiles.
 * Note: All pattern data below reflects typical campus/early-career hiring patterns.
 * Always verify with the latest PYQs and recent candidate interview experiences.
 */

export const PATTERN_DISCLAIMER =
  'Typical pattern — verify with latest PYQs and interview experiences.';

export const COMPANY_PROFILES = {
  tcs: {
    id: 'tcs',
    name: 'TCS',
    accent: '#2563EB',
    logoText: 'TCS',
    passCutoffPercentage: 65,
    isGenericFallback: false,
    patternNote: PATTERN_DISCLAIMER,
    roundStyle:
      'TCS Prime / Digital technical panel focusing on clean array/string manipulation, foundational SQL/DBMS queries, and core OOP/OS fundamentals.',
    topicWeights: { DSA: 0.5, DBMS: 0.2, OS: 0.1, OOP: 0.1, Networks: 0.1 },
    codingCount: 2,
    conceptCount: 2,
    difficultyMix: { easy: 0.6, medium: 0.4 },
    languages: ['javascript', 'python', 'java', 'cpp'],
    focusNote: 'Clear basics, edge-case handling, and dry-run ability on arrays, strings, and SQL.',
  },
  accenture: {
    id: 'accenture',
    name: 'Accenture',
    accent: '#7C3AED',
    logoText: 'ACN',
    passCutoffPercentage: 60,
    isGenericFallback: false,
    patternNote: PATTERN_DISCLAIMER,
    roundStyle:
      'Accenture ASE / Full-Stack technical round blending practical coding snippets, debugging mindset, OOP design, and cloud/SDLC awareness.',
    topicWeights: { DSA: 0.45, OOP: 0.25, DBMS: 0.15, OS: 0.1, Networks: 0.05 },
    codingCount: 2,
    conceptCount: 2,
    difficultyMix: { easy: 0.65, medium: 0.35 },
    languages: ['javascript', 'python', 'java', 'cpp'],
    focusNote: 'Readable logic, modular code structure, OOP principles, and practical problem solving.',
  },
  deloitte: {
    id: 'deloitte',
    name: 'Deloitte',
    accent: '#16A34A',
    logoText: 'DLT',
    passCutoffPercentage: 70,
    isGenericFallback: false,
    patternNote: PATTERN_DISCLAIMER,
    roundStyle:
      'Deloitte USI technical assessment combining data-oriented coding, SQL/DBMS schema reasoning, REST APIs, and business-case communication.',
    topicWeights: { DSA: 0.4, DBMS: 0.3, OOP: 0.15, Networks: 0.1, OS: 0.05 },
    codingCount: 2,
    conceptCount: 2,
    difficultyMix: { easy: 0.5, medium: 0.5 },
    languages: ['python', 'javascript', 'java', 'cpp'],
    focusNote: 'Structured communication, DBMS normalization/joins, and clean time-complexity trade-offs.',
  },
  infosys: {
    id: 'infosys',
    name: 'Infosys',
    accent: '#4F46E5',
    logoText: 'INFY',
    passCutoffPercentage: 65,
    isGenericFallback: false,
    patternNote: PATTERN_DISCLAIMER,
    roundStyle:
      'Infosys SP / DSE style technical interview emphasizing algorithmic thinking, recursion/hashing, DBMS transactions, and pseudocode clarity.',
    topicWeights: { DSA: 0.55, DBMS: 0.2, OOP: 0.15, OS: 0.05, Networks: 0.05 },
    codingCount: 2,
    conceptCount: 2,
    difficultyMix: { easy: 0.4, medium: 0.6 },
    languages: ['python', 'java', 'cpp', 'javascript'],
    focusNote: 'Algorithmic accuracy, optimal hashing/two-pointer approaches, and clear complexity analysis.',
  },
  cognizant: {
    id: 'cognizant',
    name: 'Cognizant',
    accent: '#0284C7',
    logoText: 'CTS',
    passCutoffPercentage: 65,
    isGenericFallback: false,
    patternNote: PATTERN_DISCLAIMER,
    roundStyle:
      'Cognizant GenC / GenC Next technical round covering string/number problems, SQL queries, OOP concepts, and basic web/SDLC concepts.',
    topicWeights: { DSA: 0.45, DBMS: 0.25, OOP: 0.2, OS: 0.05, Networks: 0.05 },
    codingCount: 2,
    conceptCount: 2,
    difficultyMix: { easy: 0.65, medium: 0.35 },
    languages: ['java', 'python', 'javascript', 'cpp'],
    focusNote: 'Strong syntax accuracy, string/array fundamentals, and clear SQL & OOP explanations.',
  },
  wipro: {
    id: 'wipro',
    name: 'Wipro',
    accent: '#0D9488',
    logoText: 'WIP',
    passCutoffPercentage: 60,
    isGenericFallback: false,
    patternNote: PATTERN_DISCLAIMER,
    roundStyle:
      'Wipro Elite / Turbo coding & core CS round checking number theory, pattern logic, basic data structures, and OS/DBMS definitions.',
    topicWeights: { DSA: 0.5, OOP: 0.2, DBMS: 0.15, OS: 0.1, Networks: 0.05 },
    codingCount: 2,
    conceptCount: 2,
    difficultyMix: { easy: 0.7, medium: 0.3 },
    languages: ['java', 'cpp', 'python', 'javascript'],
    focusNote: 'Clear basics, pattern-based problems, loop correctness, and foundational CS terminology.',
  },
  capgemini: {
    id: 'capgemini',
    name: 'Capgemini',
    accent: '#0369A1',
    logoText: 'CAP',
    passCutoffPercentage: 65,
    isGenericFallback: false,
    patternNote: PATTERN_DISCLAIMER,
    roundStyle:
      'Capgemini Exceller technical round testing pseudocode logic, array/stack problems, OOP fundamentals, and software testing basics.',
    topicWeights: { DSA: 0.45, OOP: 0.2, DBMS: 0.15, OS: 0.1, Networks: 0.1 },
    codingCount: 2,
    conceptCount: 2,
    difficultyMix: { easy: 0.6, medium: 0.4 },
    languages: ['java', 'python', 'javascript', 'cpp'],
    focusNote: 'Step-by-step trace accuracy, clean code readability, and OOP/DBMS fundamentals.',
  },
  hcltech: {
    id: 'hcltech',
    name: 'HCLTech',
    accent: '#1D4ED8',
    logoText: 'HCL',
    passCutoffPercentage: 60,
    isGenericFallback: false,
    patternNote: PATTERN_DISCLAIMER,
    roundStyle:
      'HCLTech graduate engineer technical round balancing core C/Java/Python programming, OS processes/memory, and networking fundamentals.',
    topicWeights: { DSA: 0.4, OS: 0.2, Networks: 0.15, DBMS: 0.15, OOP: 0.1 },
    codingCount: 2,
    conceptCount: 2,
    difficultyMix: { easy: 0.65, medium: 0.35 },
    languages: ['cpp', 'java', 'python', 'javascript'],
    focusNote: 'Core CS basics across OS, Networks, and pointer/array manipulation with clean edge checks.',
  },
  techmahindra: {
    id: 'techmahindra',
    name: 'Tech Mahindra',
    accent: '#DC2626',
    logoText: 'TECHM',
    passCutoffPercentage: 60,
    isGenericFallback: false,
    patternNote: PATTERN_DISCLAIMER,
    roundStyle:
      'Tech Mahindra technical round focused on foundational programming logic, SQL queries, OOP concepts, and networking/protocol basics.',
    topicWeights: { DSA: 0.45, DBMS: 0.2, OOP: 0.15, Networks: 0.15, OS: 0.05 },
    codingCount: 2,
    conceptCount: 2,
    difficultyMix: { easy: 0.65, medium: 0.35 },
    languages: ['java', 'python', 'cpp', 'javascript'],
    focusNote: 'Clean foundational logic, clear variable naming, and practical DBMS/Networking concepts.',
  },
  generic: {
    id: 'generic',
    name: 'Generic Pattern',
    accent: '#C1440E',
    logoText: 'GEN',
    passCutoffPercentage: 60,
    isGenericFallback: true,
    patternNote: PATTERN_DISCLAIMER,
    roundStyle:
      'Balanced software engineering technical round covering core DSA problem solving, time/space complexity, DBMS, OS, and OOP design.',
    topicWeights: { DSA: 0.5, DBMS: 0.2, OS: 0.1, OOP: 0.1, Networks: 0.1 },
    codingCount: 2,
    conceptCount: 2,
    difficultyMix: { easy: 0.5, medium: 0.5 },
    languages: ['javascript', 'python', 'java', 'cpp'],
    focusNote: 'Correctness, clean edge-case handling, optimal complexity, and structured technical explanations.',
  },
};

const COMPANY_ALIASES = {
  tcs: 'tcs',
  'tata consultancy services': 'tcs',
  accenture: 'accenture',
  deloitte: 'deloitte',
  'deloitte usi': 'deloitte',
  infosys: 'infosys',
  cognizant: 'cognizant',
  cts: 'cognizant',
  wipro: 'wipro',
  capgemini: 'capgemini',
  hcl: 'hcltech',
  hcltech: 'hcltech',
  'hcl tech': 'hcltech',
  'tech mahindra': 'techmahindra',
  techmahindra: 'techmahindra',
  'tech-mahindra': 'techmahindra',
  generic: 'generic',
  'general aptitude': 'generic',
};

/**
 * Normalizes a raw company string or ID into a canonical companyId key.
 * Returns 'generic' when input is missing, empty, or unrecognized.
 */
export function normalizeCompanyId(rawCompanyId) {
  if (!rawCompanyId || typeof rawCompanyId !== 'string') {
    return 'generic';
  }
  const cleaned = rawCompanyId.trim().toLowerCase();
  if (!cleaned) return 'generic';

  if (COMPANY_PROFILES[cleaned]) {
    return cleaned;
  }
  if (COMPANY_ALIASES[cleaned]) {
    return COMPANY_ALIASES[cleaned];
  }
  const compact = cleaned.replace(/[\s_-]+/g, '');
  if (COMPANY_PROFILES[compact]) {
    return compact;
  }
  if (COMPANY_ALIASES[compact]) {
    return COMPANY_ALIASES[compact];
  }
  return 'generic';
}

/**
 * Retrieves the company profile by companyId, falling back to generic.
 */
export function getCompanyProfile(rawCompanyId) {
  const companyId = normalizeCompanyId(rawCompanyId);
  return COMPANY_PROFILES[companyId] || COMPANY_PROFILES.generic;
}

/**
 * Lists all selectable company profiles (excluding generic fallback).
 */
export function listCompanyProfiles() {
  return Object.values(COMPANY_PROFILES).filter((p) => p.id !== 'generic');
}

export default COMPANY_PROFILES;
