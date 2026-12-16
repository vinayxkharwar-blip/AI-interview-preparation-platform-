// Breakpoints used in this file:
// - Mobile: < 640px (default base styles, edge-to-edge white, single-column/snap layouts)
// - Tablet: 640px - 1024px (sm: >= 640px, md: >= 768px; 2-col grids, padded frame)
// - Desktop: > 1024px (lg: >= 1024px; 3-card hero showcase, 4-col grid, desktop nav)

import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CalendarClock,
  Check,
  ChevronDown,
  FileText,
  Github,
  Linkedin,
  Lock,
  Mail,
  Menu,
  MessageSquareText,
  Mic,
  Search,
  Sparkles,
  Twitter,
  Video,
  X,
} from 'lucide-react';

const SNAPSHOT_STORAGE_KEY = 'preppilot_session_snapshot_shown';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Resources', href: '#resources' },
];

const HERO_ROLES = [
  'Frontend Developer',
  'Data Analyst',
  'Product Manager',
  'Sales',
  'HR Round',
  'System Design',
];

const HOW_IT_WORKS_STEPS = [
  {
    number: 'Step 01',
    title: 'Choose Your Role',
    description:
      'Pick your target role, experience level, or upload your resume to tailor every prompt.',
  },
  {
    number: 'Step 02',
    title: 'Practice with AI Interviewer',
    description:
      'Speak naturally into your mic through realistic behavioral, technical, and follow-up rounds.',
  },
  {
    number: 'Step 03',
    title: 'Get Detailed Feedback',
    description:
      'See instant scores on answer structure, clarity, pacing, filler words, and missing points.',
  },
  {
    number: 'Step 04',
    title: 'Interview with Confidence',
    description:
      'Track steady progress over time and walk into real hiring conversations calm and prepared.',
  },
];

const FEATURES_LIST = [
  {
    id: 'evaluation',
    title: 'AI Answer Evaluation',
    subtitle: 'Instant STAR-method and key-point scoring after every response.',
    badge: '92% Readiness Score',
    metricLabel: 'Answer Structure',
    metricValue: 92,
    secondaryLabel: 'Clarity & Conciseness',
    secondaryValue: 88,
    summary: 'Strong Situation and Result framing. Tighten your timeline by ~15 seconds.',
    tags: ['View Feedback', 'Retry Answer', 'Save Note'],
  },
  {
    id: 'speech',
    title: 'Speech & Tone Analysis',
    subtitle: 'Track speaking pace, pauses, filler words, and vocal confidence.',
    badge: '138 WPM Steady Pace',
    metricLabel: 'Vocal Clarity',
    metricValue: 94,
    secondaryLabel: 'Low Filler Rate',
    secondaryValue: 91,
    summary: 'Confident, measured delivery with zero rushed transitions on key examples.',
    tags: ['Play Clip', 'Transcript', 'Pace Graph'],
  },
  {
    id: 'scheduling',
    title: 'Mock Interview Scheduling',
    subtitle: 'Plan daily 15-minute warmups or full multi-round simulations.',
    badge: '4 Sessions This Week',
    metricLabel: 'Streak Consistency',
    metricValue: 86,
    secondaryLabel: 'Round Readiness',
    secondaryValue: 90,
    summary: 'Next scheduled session: System Design Deep Dive tomorrow at 9:00 AM.',
    tags: ['Reschedule', 'Add Reminder', 'Start Now'],
  },
  {
    id: 'analytics',
    title: 'Progress Analytics',
    subtitle: 'Compare readiness across technical, behavioral, and system design rounds.',
    badge: '+18% Month Over Month',
    metricLabel: 'Behavioral Mastery',
    metricValue: 89,
    secondaryLabel: 'Technical Accuracy',
    secondaryValue: 84,
    summary: 'Your follow-up handling improved steadily across the last five mock sessions.',
    tags: ['Skill Breakdown', 'Export PDF', 'Compare'],
  },
  {
    id: 'resume',
    title: 'Resume-Based Questions',
    subtitle: 'Generate tailored questions directly from your projects and metrics.',
    badge: '96% Role Alignment',
    metricLabel: 'Project Depth',
    metricValue: 95,
    secondaryLabel: 'Impact Framing',
    secondaryValue: 87,
    summary: 'Practiced 6 custom deep-dive prompts built from your latest product launch.',
    tags: ['Update Resume', 'Practice Prompt', 'Keywords'],
  },
];

const WHY_CHOOSE_ITEMS = [
  {
    title: 'Realistic Interview Simulations',
    description:
      'Practice live voice rounds with contextual follow-ups that mirror real panel conversations.',
    icon: Video,
    circleBg: '#A9B8FF',
  },
  {
    title: 'Instant AI Feedback',
    description:
      'Get actionable notes on structure, technical depth, and tone seconds after you finish speaking.',
    icon: MessageSquareText,
    circleBg: '#C9A7F5',
  },
  {
    title: 'Personalized Question Bank',
    description:
      'Targeted technical, behavioral, and resume-driven prompts tailored to your role.',
    icon: FileText,
    circleBg: '#F7E45A',
  },
  {
    title: 'Private and Secure Practice',
    description:
      'Rehearse tough answers without judgment in a private workspace built around your goals.',
    icon: Lock,
    circleBg: '#C6F432',
  },
];

const STATS_ITEMS = [
  {
    value: '98%',
    pillBg: '#A9B8FF',
    label: 'Feel More Confident',
    description:
      'Candidates report calmer delivery and clearer structure after three mock sessions.',
  },
  {
    value: '50,000+',
    pillBg: '#F7E45A',
    label: 'Mock Interviews',
    description:
      'Realistic spoken rounds completed across software, product, data, and business roles.',
  },
  {
    value: '4.8/5',
    pillBg: '#C9A7F5',
    label: 'User Rating',
    description:
      'Rated highly for specific, practical feedback that translates directly to real interviews.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Seeing exactly where I rambled changed how I answered behavioral prompts. By my final round, my stories felt sharp and natural.',
    name: 'Ananya Verma',
    role: 'Frontend Engineer',
    company: 'Atlassian',
    avatar:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=240&q=80',
  },
  {
    quote:
      'The follow-up questions based on my resume caught weak spots I had overlooked for months. Ten minutes a day made a huge difference.',
    name: 'Marcus Chen',
    role: 'Product Manager',
    company: 'Stripe',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80',
  },
  {
    quote:
      'Unlike static flashcards, speaking out loud with pacing feedback helped me drop filler words before my data analyst panel.',
    name: 'Priya Nair',
    role: 'Senior Data Analyst',
    company: 'Razorpay',
    avatar:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=240&q=80',
  },
];

const PRICING_PLANS = [
  {
    name: 'Free Starter',
    price: '$0',
    period: 'to start',
    description: 'Try voice mock interviews and instant feedback before upgrading.',
    points: ['3 full AI voice mock interviews', 'STAR & clarity breakdown', 'Live transcript & pacing'],
    cta: 'See how it works',
    href: '#how-it-works',
    featured: false,
  },
  {
    name: 'PrepPilot Pro',
    price: '$19',
    period: '/month',
    description: 'Unlimited practice across resume deep-dives, technical, and HR rounds.',
    points: [
      'Unlimited role & resume mock rounds',
      'Speech tone, filler word & trend analytics',
      'Targeted drills for weak areas',
    ],
    cta: 'Start Practicing Today',
    to: '/register',
    featured: true,
  },
];

const RESOURCE_GUIDES = [
  {
    tag: 'Behavioral Guide',
    title: 'Structuring 90-second STAR stories without sounding rehearsed',
    readTime: '4 min read',
  },
  {
    tag: 'Technical Prep',
    title: 'How to narrate trade-offs aloud during system design rounds',
    readTime: '6 min read',
  },
  {
    tag: 'Voice & Tone',
    title: 'Cutting filler words by pausing deliberately after tough questions',
    readTime: '3 min read',
  },
];

const FOOTER_GROUPS = [
  {
    heading: 'Product',
    links: [
      { label: 'How It Works', href: '#how-it-works' },
      { label: 'Features', href: '#features' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'Mock Sessions', to: '/new-session' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About PrepPilot', href: '#home' },
      { label: 'Candidate Stories', href: '#testimonials' },
      { label: 'Contact', href: '#footer' },
    ],
  },
  {
    heading: 'Resources',
    links: [
      { label: 'Interview Guides', href: '#resources' },
      { label: 'Resume Studio', to: '/resumes' },
      { label: 'Progress Tracker', to: '/analytics' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '#footer' },
      { label: 'Terms of Service', href: '#footer' },
      { label: 'Security', href: '#why-preppilot' },
    ],
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchRole, setSearchRole] = useState('');
  const [selectedRoleChip, setSelectedRoleChip] = useState('Frontend Developer');
  const [heroOrder, setHeroOrder] = useState(0); // 0 = default center search card
  const [mobileHeroIndex, setMobileHeroIndex] = useState(1);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [activeFeatureId, setActiveFeatureId] = useState('evaluation');
  const [showSessionSnapshot, setShowSessionSnapshot] = useState(false);

  const mobileHeroRef = useRef(null);
  const featuresSectionRef = useRef(null);

  // Sticky navbar subtle border after scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Center the main hero card on mobile first paint without scrolling page
  useEffect(() => {
    const el = mobileHeroRef.current;
    if (!el || window.innerWidth >= 1024) return;
    const cards = el.children;
    if (cards && cards[1]) {
      const targetLeft = cards[1].offsetLeft - (el.clientWidth - cards[1].clientWidth) / 2;
      el.scrollTo({ left: Math.max(0, targetLeft), behavior: 'auto' });
    }
  }, []);

  // Scroll-triggered fade-up animation respecting prefers-reduced-motion
  useEffect(() => {
    const nodes = document.querySelectorAll('[data-reveal]');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((n) => n.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  // Show Session Snapshot popup at most once per browser session when Features enters view
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SNAPSHOT_STORAGE_KEY) === 'true') return;
    } catch {}

    const target = featuresSectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    const snapshotObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          try {
            if (sessionStorage.getItem(SNAPSHOT_STORAGE_KEY) === 'true') {
              snapshotObserver.disconnect();
              return;
            }
            sessionStorage.setItem(SNAPSHOT_STORAGE_KEY, 'true');
          } catch {}
          setShowSessionSnapshot(true);
          snapshotObserver.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    snapshotObserver.observe(target);
    return () => snapshotObserver.disconnect();
  }, []);

  // Auto-hide Session Snapshot popup after 7 seconds
  useEffect(() => {
    if (!showSessionSnapshot) return;
    const timer = setTimeout(() => {
      setShowSessionSnapshot(false);
    }, 7000);
    return () => clearTimeout(timer);
  }, [showSessionSnapshot]);

  const activeFeature =
    FEATURES_LIST.find((f) => f.id === activeFeatureId) || FEATURES_LIST[0];

  const handleHeroSearchSubmit = (e) => {
    e.preventDefault();
    const role = (searchRole || selectedRoleChip || '').trim();
    navigate(role ? `/register?role=${encodeURIComponent(role)}` : '/register');
  };

  const handleMobileHeroScroll = () => {
    const el = mobileHeroRef.current;
    if (!el) return;
    const center = el.scrollLeft + el.clientWidth / 2;
    let closest = 0;
    let minDistance = Infinity;
    Array.from(el.children).forEach((child, idx) => {
      const childCenter = child.offsetLeft + child.clientWidth / 2;
      const dist = Math.abs(childCenter - center);
      if (dist < minDistance) {
        minDistance = dist;
        closest = idx;
      }
    });
    setMobileHeroIndex(closest);
  };

  const scrollToMobileHeroCard = (idx) => {
    const el = mobileHeroRef.current;
    if (!el || !el.children[idx]) return;
    const card = el.children[idx];
    const left = card.offsetLeft - (el.clientWidth - card.clientWidth) / 2;
    el.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    setMobileHeroIndex(idx);
  };

  const cycleDesktopHero = (dir) => {
    setHeroOrder((prev) => (prev + dir + 3) % 3);
  };

  // Three hero card renderers (shared between desktop 3-card stage and mobile scroll-snap)
  const renderScoreCard = (extraClass = '') => (
    <div
      className={`relative overflow-hidden rounded-[20px] border border-[#0B2E22]/15 bg-[#112A22] min-h-[340px] sm:min-h-[390px] flex items-end p-4 sm:p-5 ${extraClass}`}
    >
      <img
        src="https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=900&q=80"
        alt="Candidate practicing spoken interview answers on a laptop"
        className="absolute inset-0 h-full w-full object-cover opacity-85"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B2E22]/75 via-[#0B2E22]/20 to-transparent" />
      <div className="relative z-10 w-full rounded-[16px] bg-white p-4 sm:p-5 shadow-md border border-[#0B2E22]/10">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-[#0B2E22]/65">Live Evaluation</span>
          <span className="inline-flex items-center rounded-full bg-[#C6F432] px-2.5 py-0.5 text-xs font-semibold text-[#0B2E22]">
            Strong Answer
          </span>
        </div>
        <div className="space-y-3.5">
          <div>
            <div className="flex items-center justify-between text-sm font-medium text-[#0B2E22] mb-1.5">
              <span>Clarity</span>
              <span>90%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#E8EDE9] overflow-hidden">
              <div className="h-full w-[90%] rounded-full bg-[#0B2E22]" />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-sm font-medium text-[#0B2E22] mb-1.5">
              <span>Confidence</span>
              <span>80%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#E8EDE9] overflow-hidden">
              <div className="h-full w-[80%] rounded-full bg-[#0B2E22]" />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-sm font-medium text-[#0B2E22] mb-1.5">
              <span>STAR Structure</span>
              <span>86%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#E8EDE9] overflow-hidden">
              <div className="h-full w-[86%] rounded-full bg-[#C6F432]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderCenterPracticeCard = (extraClass = '') => (
    <div
      className={`relative overflow-hidden rounded-[20px] border border-[#0B2E22]/15 bg-[#1B3329] min-h-[360px] sm:min-h-[390px] flex flex-col justify-between p-4 sm:p-6 ${extraClass}`}
    >
      <img
        src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80"
        alt="Candidates collaborating and preparing for interviews at a bright table"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-[#0B2E22]/25" />

      <div className="relative z-10 rounded-[18px] bg-white/95 backdrop-blur-sm p-4 sm:p-6 shadow-lg border border-[#0B2E22]/10">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-lg sm:text-xl font-semibold text-[#0B2E22]">
            Practice Interview
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2F5F1] px-2.5 py-1 text-xs font-medium text-[#0B2E22]">
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            Voice AI
          </span>
        </div>

        <form onSubmit={handleHeroSearchSubmit} className="relative flex items-center gap-2 mb-4">
          <label htmlFor="hero-role-search" className="sr-only">
            Search for any role or skill
          </label>
          <input
            id="hero-role-search"
            type="text"
            value={searchRole}
            onChange={(e) => setSearchRole(e.target.value)}
            placeholder="Search for any role or skill"
            className="w-full min-h-[44px] rounded-full border border-[#0B2E22]/15 bg-white pl-4 pr-12 text-sm text-[#0B2E22] placeholder:text-[#0B2E22]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
          />
          <button
            type="submit"
            aria-label="Start practicing selected role"
            className="absolute right-1.5 inline-flex h-9 w-9 min-h-[36px] min-w-[36px] items-center justify-center rounded-full bg-[#0B2E22] text-white transition-transform active:scale-95 lg:hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>

        <div>
          <p className="text-xs font-medium text-[#0B2E22]/70 mb-2">Popular Roles</p>
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {HERO_ROLES.map((role) => {
              const isSelected = selectedRoleChip === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    setSelectedRoleChip(role);
                    setSearchRole(role);
                  }}
                  className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] ${
                    isSelected
                      ? 'border-[#0B2E22] bg-[#0B2E22] text-white'
                      : 'border-[#0B2E22]/15 bg-[#FAFAF7] text-[#0B2E22] lg:hover:border-[#0B2E22]/40'
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-6 flex items-center justify-between text-xs text-white/95">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B2E22]/85 px-3 py-1.5 backdrop-blur-sm">
          <span className="h-2 w-2 rounded-full bg-[#C6F432]" aria-hidden="true" />
          Real-time transcript & feedback
        </span>
      </div>
    </div>
  );

  const renderInsightsCard = (extraClass = '') => (
    <div
      className={`relative overflow-hidden rounded-[20px] border border-[#0B2E22]/15 bg-[#1C2A24] min-h-[340px] sm:min-h-[390px] flex items-center p-4 sm:p-5 ${extraClass}`}
    >
      <img
        src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80"
        alt="Workspace laptop displaying interview feedback analytics"
        className="absolute inset-0 h-full w-full object-cover opacity-80"
      />
      <div className="absolute inset-0 bg-[#0B2E22]/35" />

      <div className="relative z-10 w-full rounded-[16px] bg-white p-4 sm:p-5 shadow-md border border-[#0B2E22]/10">
        <p className="text-xs font-semibold text-[#0B2E22]/60 mb-3">Interview Insights</p>
        <div className="flex items-center gap-3 pb-3.5 mb-3.5 border-b border-[#0B2E22]/10">
          <img
            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=80"
            alt="Portrait of Riya Patel"
            className="h-10 w-10 rounded-full object-cover border border-[#0B2E22]/15"
          />
          <div>
            <p className="text-sm font-semibold text-[#0B2E22]">Riya Patel</p>
            <p className="text-xs text-[#0B2E22]/65">Product Manager</p>
          </div>
        </div>
        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between font-medium text-[#0B2E22] mb-1">
              <span>Problem Framing</span>
              <span>91%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E8EDE9]">
              <div className="h-full w-[91%] rounded-full bg-[#0B2E22]" />
            </div>
          </div>
          <div>
            <div className="flex justify-between font-medium text-[#0B2E22] mb-1">
              <span>Metrics & Trade-offs</span>
              <span>84%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E8EDE9]">
              <div className="h-full w-[84%] rounded-full bg-[#A9B8FF]" />
            </div>
          </div>
          <div>
            <div className="flex justify-between font-medium text-[#0B2E22] mb-1">
              <span>Pacing & Tone</span>
              <span>95%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E8EDE9]">
              <div className="h-full w-[95%] rounded-full bg-[#C6F432]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Desktop 3-card slot assignment based on heroOrder (default 0 => [Score, Practice, Insights])
  const heroSlides = [renderScoreCard, renderCenterPracticeCard, renderInsightsCard];
  const leftIdx = (heroOrder + 0) % 3;
  const centerIdx = (heroOrder + 1) % 3;
  const rightIdx = (heroOrder + 2) % 3;

  return (
    <div
      className="min-h-screen bg-white sm:bg-[#E3E6F5] sm:p-5 lg:p-8 text-[#0B2E22] antialiased"
      style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
    >
      {/* Inline self-contained editorial typography & reduced-motion reveal rules */}
      <style>{`
        html {
          scroll-behavior: smooth;
        }
        .pp-serif {
          font-family: 'Instrument Serif', 'DM Serif Display', Georgia, serif;
          letter-spacing: -0.02em;
        }
        .pp-no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .pp-no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        [data-reveal] {
          opacity: 0;
          transform: translateY(18px);
          transition: opacity 550ms cubic-bezier(0.22, 1, 0.36, 1),
                      transform 550ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        [data-reveal].is-visible {
          opacity: 1;
          transform: translateY(0);
        }
        @media (prefers-reduced-motion: reduce) {
          html {
            scroll-behavior: auto;
          }
          [data-reveal] {
            opacity: 1;
            transform: none;
            transition: none;
          }
        }
      `}</style>

      {/* Main Page Container */}
      <div className="mx-auto max-w-[1280px] bg-white sm:rounded-[28px] sm:border sm:border-[#0B2E22]/10 sm:shadow-[0_24px_60px_rgba(11,46,34,0.08)] overflow-x-clip">
        {/* 1. NAVBAR */}
        <header
          className={`sticky top-0 z-40 bg-white/95 backdrop-blur-md transition-colors ${
            scrolled ? 'border-b border-[#0B2E22]/10' : 'border-b border-transparent'
          }`}
        >
          <div className="mx-auto flex max-w-[1200px] items-center justify-between px-5 py-3.5 sm:px-8 lg:px-12">
            {/* Left: Mobile Hamburger + Brand */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                className="lg:hidden inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#0B2E22]/15 text-[#0B2E22] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <a
                href="#home"
                className="pp-serif inline-flex min-h-[44px] items-center text-[28px] leading-none text-[#0B2E22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] rounded-lg px-1"
              >
                PrepPilot
              </a>
            </div>

            {/* Centered Desktop Links */}
            <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#0B2E22]/80 transition-colors hover:text-[#0B2E22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] rounded-md px-1"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Desktop Actions */}
            <div className="hidden lg:flex items-center gap-3">
              <Link
                to="/login"
                className="inline-flex min-h-[44px] items-center px-3 text-sm font-medium text-[#0B2E22] hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] rounded-full"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-black px-5 text-sm font-medium text-white transition-transform lg:hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2"
              >
                Sign up
              </Link>
            </div>
          </div>
        </header>

        {/* Full-screen Mobile Menu Overlay */}
        {mobileMenuOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="fixed inset-0 z-50 flex flex-col justify-between bg-white px-5 py-4 lg:hidden"
          >
            <div>
              <div className="flex items-center gap-3 pb-4 border-b border-[#0B2E22]/10">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#0B2E22]/15 text-[#0B2E22] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
                <span className="pp-serif text-[28px] leading-none text-[#0B2E22]">PrepPilot</span>
              </div>

              <nav aria-label="Mobile links" className="mt-6 flex flex-col gap-1">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="pp-serif flex min-h-[52px] items-center justify-between border-b border-[#0B2E22]/10 py-3 text-3xl text-[#0B2E22] active:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-5 w-5 text-[#0B2E22]/50" aria-hidden="true" />
                  </a>
                ))}
              </nav>
            </div>

            <div className="flex flex-col gap-3 pt-6 pb-4">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full border border-[#0B2E22]/20 text-base font-medium text-[#0B2E22] active:scale-95"
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-black text-base font-medium text-white active:scale-95"
              >
                Sign up
              </Link>
            </div>
          </div>
        )}

        <main>
          {/* 2. HERO SECTION */}
          <section
            id="home"
            className="bg-white pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24"
          >
            <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12 text-center">
              <h1
                className="pp-serif mx-auto max-w-[780px] font-normal text-[#0B2E22]"
                style={{
                  fontSize: 'clamp(2.5rem, 5.5vw, 4.5rem)',
                  lineHeight: 1.05,
                  textWrap: 'balance',
                }}
              >
                Ace Your Next Interview with AI Practice
              </h1>

              <p className="mx-auto mt-4 sm:mt-5 max-w-[540px] text-sm sm:text-base leading-relaxed text-[#0B2E22]/75">
                Practice real interview questions with an AI interviewer, get instant feedback,
                and walk into every interview with confidence.
              </p>

              <div className="mt-7 flex justify-center">
                <Link
                  to="/register"
                  className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center rounded-full bg-[#C6F432] px-7 py-3 text-sm sm:text-base font-semibold text-black shadow-sm transition-transform lg:hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2"
                >
                  Start Free Mock Interview
                </Link>
              </div>
            </div>

            {/* Desktop 3-Card Overlapping / Cropped Showcase */}
            <div className="mt-10 sm:mt-12 hidden lg:block overflow-hidden">
              <div className="mx-auto flex max-w-[1380px] items-stretch justify-center gap-5 px-2">
                <div className="w-[24%] -ml-10 opacity-95 transition-all duration-300">
                  {heroSlides[leftIdx]('h-full')}
                </div>
                <div className="w-[52%] transition-all duration-300">
                  {heroSlides[centerIdx]('h-full shadow-[0_18px_45px_rgba(11,46,34,0.12)]')}
                </div>
                <div className="w-[24%] -mr-10 opacity-95 transition-all duration-300">
                  {heroSlides[rightIdx]('h-full')}
                </div>
              </div>

              {/* Desktop Circular Prev / Next Controls */}
              <div className="mt-7 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => cycleDesktopHero(-1)}
                  aria-label="Previous preview card"
                  className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#1C211E] text-white transition-transform hover:-translate-y-0.5 hover:bg-black active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => cycleDesktopHero(1)}
                  aria-label="Next preview card"
                  className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#1C211E] text-white transition-transform hover:-translate-y-0.5 hover:bg-black active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Mobile & Tablet Swipeable Scroll-Snap Carousel */}
            <div className="mt-9 lg:hidden">
              <div
                ref={mobileHeroRef}
                onScroll={handleMobileHeroScroll}
                className="pp-no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 sm:px-8"
              >
                <div className="w-[85vw] sm:w-[70vw] shrink-0 snap-center">
                  {renderScoreCard()}
                </div>
                <div className="w-[85vw] sm:w-[70vw] shrink-0 snap-center">
                  {renderCenterPracticeCard()}
                </div>
                <div className="w-[85vw] sm:w-[70vw] shrink-0 snap-center">
                  {renderInsightsCard()}
                </div>
              </div>

              {/* Mobile Dot Indicators (44px accessible hit targets) */}
              <div className="mt-4 flex items-center justify-center gap-1">
                {[0, 1, 2].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => scrollToMobileHeroCard(idx)}
                    aria-label={`Show preview card ${idx + 1}`}
                    className="inline-flex h-11 w-8 min-h-[44px] items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] rounded-full"
                  >
                    <span
                      className={`block h-2 rounded-full transition-all ${
                        mobileHeroIndex === idx
                          ? 'w-6 bg-[#0B2E22]'
                          : 'w-2 bg-[#0B2E22]/25'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 3. HOW IT WORKS (Dark Forest Green #0B2E22) */}
          <section
            id="how-it-works"
            className="bg-[#0B2E22] text-white py-16 lg:py-24 px-5 sm:px-8 lg:px-12"
          >
            <div className="mx-auto max-w-[1100px]" data-reveal>
              <div className="text-center max-w-[560px] mx-auto">
                <h2
                  className="pp-serif font-normal text-white"
                  style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.25rem)', lineHeight: 1.08 }}
                >
                  Interview Prep Made Simple
                </h2>
                <p className="mt-3 text-sm sm:text-base text-white/75 leading-relaxed">
                  From picking your target role to finishing your final review, every session
                  follows a calm, focused four-step rhythm.
                </p>
              </div>

              <div className="mt-10 lg:mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                {/* Left Photo */}
                <div className="lg:col-span-5">
                  <div className="overflow-hidden rounded-[20px] border border-white/15 bg-[#123D2E] aspect-[4/3] lg:aspect-[4/4.4]">
                    <img
                      src="/images/how-it-works-interview.jpg"
                      alt="Candidate practicing a voice mock interview calmly at a minimalist desk"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>

                {/* Right Vertical Dotted Timeline */}
                <div className="lg:col-span-7 relative pl-7 sm:pl-9">
                  {/* Dotted Vertical Connector Line */}
                  <div
                    aria-hidden="true"
                    className="absolute left-[10px] sm:left-[12px] top-7 bottom-7 border-l-2 border-dotted border-white/25"
                  />

                  <div className="space-y-4">
                    {HOW_IT_WORKS_STEPS.map((step, index) => {
                      const isActive = activeStepIndex === index;
                      return (
                        <div key={step.number} className="relative">
                          {/* Lime Dot Marker on Timeline */}
                          <span
                            aria-hidden="true"
                            className={`absolute -left-[23px] sm:-left-[29px] top-7 h-3.5 w-3.5 rounded-full border-2 border-[#0B2E22] transition-colors ${
                              isActive ? 'bg-[#C6F432]' : 'bg-[#86B33E]'
                            }`}
                          />

                          {/* Small Lime Blob/Star Accent on Step 01 (matching reference) */}
                          {index === 0 && (
                            <span
                              aria-hidden="true"
                              className="hidden sm:inline-flex items-center justify-center absolute -left-5 -top-3 z-10 h-11 w-11 rounded-full bg-[#C6F432] text-[#0B2E22] shadow-md -rotate-12"
                            >
                              <Sparkles className="h-4 w-4" />
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => setActiveStepIndex(index)}
                            className={`w-full text-left rounded-[16px] border p-5 sm:p-6 transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432] ${
                              isActive
                                ? 'border-[#C6F432]/60 bg-[#124B38] shadow-sm'
                                : 'border-white/15 bg-white/[0.03] lg:hover:border-white/30 lg:hover:bg-white/[0.06]'
                            }`}
                          >
                            <span
                              className={`block text-xs font-medium ${
                                isActive ? 'text-[#C6F432]' : 'text-white/65'
                              }`}
                            >
                              {step.number}
                            </span>
                            <h3 className="mt-1 text-lg sm:text-xl font-medium text-white">
                              {step.title}
                            </h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-white/75">
                              {step.description}
                            </p>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 4. EVERYTHING YOU NEED (White Section) */}
          <section
            id="features"
            ref={featuresSectionRef}
            className="bg-white py-16 lg:py-24 px-5 sm:px-8 lg:px-12"
          >
            <div className="mx-auto max-w-[1100px]" data-reveal>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-8 lg:mb-10">
                <div className="lg:col-span-6">
                  <h2
                    className="pp-serif font-normal text-[#0B2E22]"
                    style={{ fontSize: 'clamp(2.1rem, 4vw, 3.25rem)', lineHeight: 1.08 }}
                  >
                    Everything You Need to Ace Interviews
                  </h2>
                  <p className="mt-3 max-w-[420px] text-sm sm:text-base leading-relaxed text-[#0B2E22]/75">
                    Focused tools built to evaluate your thinking, refine spoken answers, and
                    show clear proof of progress before interview day.
                  </p>
                </div>

                {/* Desktop Floating Summary Preview Card + Floating Lime Pill */}
                <div className="hidden lg:flex lg:col-span-6 justify-end items-center gap-4 pt-2">
                  <div className="relative w-full max-w-[360px] rounded-[18px] border border-[#0B2E22]/12 bg-[#FAF6D8] p-4 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#0B2E22] mb-2">
                      <span>{activeFeature.metricLabel}</span>
                      <span>{activeFeature.metricValue}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#0B2E22]/15 mb-3">
                      <div
                        className="h-full rounded-full bg-[#0B2E22] transition-all duration-300"
                        style={{ width: `${activeFeature.metricValue}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs font-semibold text-[#0B2E22] mb-2">
                      <span>{activeFeature.secondaryLabel}</span>
                      <span>{activeFeature.secondaryValue}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#0B2E22]/15">
                      <div
                        className="h-full rounded-full bg-[#0B2E22] transition-all duration-300"
                        style={{ width: `${activeFeature.secondaryValue}%` }}
                      />
                    </div>
                  </div>

                  {/* Floating Lime Pill Badge */}
                  <div className="shrink-0 rounded-full bg-[#C6F432] px-4 py-2 text-xs font-semibold text-[#0B2E22] shadow-sm border border-[#0B2E22]/10">
                    {activeFeature.badge}
                  </div>
                </div>
              </div>

              {/* Desktop Interactive Feature Rows + Floating Mini Card */}
              <div className="hidden lg:block relative border-t border-[#0B2E22]/12">
                {FEATURES_LIST.map((feature) => {
                  const isActive = feature.id === activeFeatureId;
                  return (
                    <div
                      key={feature.id}
                      onMouseEnter={() => setActiveFeatureId(feature.id)}
                      className={`relative border-b border-[#0B2E22]/12 transition-colors ${
                        isActive ? 'bg-[#0B2E22] text-white rounded-[16px] my-1 px-6' : 'px-3'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveFeatureId(feature.id)}
                        className="flex w-full min-h-[72px] items-center justify-between py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432]"
                      >
                        <div>
                          <span
                            className={`block text-lg font-medium ${
                              isActive ? 'text-white' : 'text-[#0B2E22]'
                            }`}
                          >
                            {feature.title}
                          </span>
                          {isActive && (
                            <span className="mt-1 block text-sm text-white/75">
                              {feature.subtitle}
                            </span>
                          )}
                        </div>
                        <ArrowRight
                          className={`h-5 w-5 transition-transform shrink-0 ${
                            isActive ? 'text-[#C6F432] translate-x-0.5' : 'text-[#0B2E22]/40'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Mobile & Tablet Stacked Tappable Accordion (badge sits inside card) */}
              <div className="lg:hidden space-y-2.5">
                {FEATURES_LIST.map((feature) => {
                  const isActive = feature.id === activeFeatureId;
                  return (
                    <div
                      key={feature.id}
                      className={`rounded-[16px] border transition-colors ${
                        isActive
                          ? 'border-[#0B2E22] bg-[#0B2E22] text-white'
                          : 'border-[#0B2E22]/15 bg-[#FAFAF7] text-[#0B2E22]'
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isActive}
                        onClick={() => setActiveFeatureId(feature.id)}
                        className="flex w-full min-h-[52px] items-center justify-between gap-3 px-4 py-3.5 text-left active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432]"
                      >
                        <span className="text-base font-medium">{feature.title}</span>
                        <ChevronDown
                          className={`h-5 w-5 shrink-0 transition-transform ${
                            isActive ? 'rotate-180 text-[#C6F432]' : 'text-[#0B2E22]/55'
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {isActive && (
                        <div className="px-4 pb-4">
                          <p className="text-sm text-white/80 mb-3">{feature.subtitle}</p>
                          <div className="rounded-[14px] bg-white p-4 text-[#0B2E22] border border-[#0B2E22]/10">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                              <span className="inline-flex items-center rounded-full bg-[#C6F432] px-3 py-1 text-xs font-semibold text-[#0B2E22]">
                                {feature.badge}
                              </span>
                              <span className="text-xs text-[#0B2E22]/60">Instant Evaluation</span>
                            </div>

                            <div className="space-y-2.5 mb-3">
                              <div>
                                <div className="flex justify-between text-xs font-medium mb-1">
                                  <span>{feature.metricLabel}</span>
                                  <span>{feature.metricValue}%</span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-[#E8EDE9]">
                                  <div
                                    className="h-full rounded-full bg-[#0B2E22]"
                                    style={{ width: `${feature.metricValue}%` }}
                                  />
                                </div>
                              </div>
                              <div>
                                <div className="flex justify-between text-xs font-medium mb-1">
                                  <span>{feature.secondaryLabel}</span>
                                  <span>{feature.secondaryValue}%</span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-[#E8EDE9]">
                                  <div
                                    className="h-full rounded-full bg-[#0B2E22]"
                                    style={{ width: `${feature.secondaryValue}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            <p className="text-xs leading-relaxed text-[#0B2E22]/80">
                              {feature.summary}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 5. WHY CANDIDATES CHOOSE PREPPILOT (Dark Green #0B2E22) */}
          <section
            id="why-preppilot"
            className="bg-[#0B2E22] text-white py-16 lg:py-24 px-5 sm:px-8 lg:px-12"
          >
            <div className="mx-auto max-w-[1100px]" data-reveal>
              <div className="text-center max-w-[540px] mx-auto">
                <h2
                  className="pp-serif font-normal text-white"
                  style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.25rem)', lineHeight: 1.08 }}
                >
                  Why Candidates Choose PrepPilot
                </h2>
                <p className="mt-3 text-sm sm:text-base text-white/75 leading-relaxed">
                  Focused practice, clear feedback, and measurable readiness built into one calm
                  interview studio.
                </p>
                <div className="mt-6">
                  <Link
                    to="/register"
                    className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-full bg-[#C6F432] px-6 py-2.5 text-sm font-semibold text-black transition-transform lg:hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B2E22]"
                  >
                    Start Practicing Today
                  </Link>
                </div>
              </div>

              <div className="mt-10 lg:mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {WHY_CHOOSE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.title}
                      className="rounded-[20px] border border-white/15 bg-white/[0.03] p-6 text-center transition-transform lg:hover:-translate-y-1 lg:hover:border-white/30"
                    >
                      <div
                        className="mx-auto flex h-12 w-12 items-center justify-center rounded-full text-[#0B2E22]"
                        style={{ backgroundColor: item.circleBg }}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="mt-5 text-base font-medium text-white">{item.title}</h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-white/75">
                        {item.description}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 6. STATS SECTION (White with thin decorative arc) */}
          <section className="relative bg-white py-16 lg:py-24 px-5 sm:px-8 lg:px-12 overflow-hidden">
            <div className="mx-auto max-w-[1100px] relative" data-reveal>
              {/* Thin faint circular arc line matching reference layout */}
              <svg
                aria-hidden="true"
                viewBox="0 0 280 280"
                className="hidden sm:block pointer-events-none absolute -top-10 -left-16 h-56 w-56 text-[#0B2E22]/15"
                fill="none"
              >
                <circle cx="140" cy="140" r="132" stroke="currentColor" strokeWidth="1" />
                <circle cx="140" cy="140" r="106" stroke="currentColor" strokeWidth="1" />
              </svg>

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 pb-10">
                <h2
                  className="pp-serif font-normal text-[#0B2E22] max-w-[420px]"
                  style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.35rem)', lineHeight: 1.06 }}
                >
                  Interview Results at a Glance
                </h2>
                <p className="max-w-[440px] text-sm sm:text-base leading-relaxed text-[#0B2E22]/75">
                  Every practice session turns spoken answers into concrete metrics so you know
                  exactly how close you are to offer-ready.
                </p>
              </div>

              {/* 3 Stats: horizontal with vertical dividers on desktop, stacked with horizontal dividers on mobile */}
              <div className="relative z-10 border-t border-[#0B2E22]/15 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#0B2E22]/15">
                {STATS_ITEMS.map((stat) => (
                  <div key={stat.label} className="py-7 sm:py-8 sm:px-7 first:sm:pl-0 last:sm:pr-0">
                    <span
                      className="pp-serif inline-flex items-center rounded-full px-4 py-1 text-3xl sm:text-4xl font-normal text-[#0B2E22]"
                      style={{ backgroundColor: stat.pillBg }}
                    >
                      {stat.value}
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-[#0B2E22]">{stat.label}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#0B2E22]/70">
                      {stat.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 7. TESTIMONIALS + PRICING + RESOURCES (Light Section #FAFAF7) */}
          <section
            id="testimonials"
            className="bg-[#FAFAF7] border-t border-[#0B2E22]/10 py-16 lg:py-24"
          >
            <div className="mx-auto max-w-[1100px] px-5 sm:px-8 lg:px-12" data-reveal>
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
                <div>
                  <h2
                    className="pp-serif font-normal text-[#0B2E22]"
                    style={{ fontSize: 'clamp(2rem, 3.8vw, 3rem)', lineHeight: 1.08 }}
                  >
                    Trusted by Job Seekers
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-[#0B2E22]/70">
                    Candidates use PrepPilot to sharpen real stories before final rounds.
                  </p>
                </div>
              </div>
            </div>

            {/* Desktop 3-column grid / Mobile horizontal scroll-snap 1 card per view */}
            <div className="mx-auto max-w-[1100px] sm:px-8 lg:px-12">
              <div className="pp-no-scrollbar flex md:grid md:grid-cols-3 gap-4 sm:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory px-5 sm:px-0">
                {TESTIMONIALS.map((item) => (
                  <article
                    key={item.name}
                    className="w-[86vw] sm:w-[70vw] md:w-auto shrink-0 snap-center flex flex-col justify-between rounded-[20px] border border-[#0B2E22]/12 bg-white p-6 transition-transform lg:hover:-translate-y-0.5"
                  >
                    <p className="text-sm sm:text-base leading-relaxed text-[#0B2E22]/85">
                      “{item.quote}”
                    </p>
                    <div className="mt-6 flex items-center gap-3 pt-4 border-t border-[#0B2E22]/10">
                      <img
                        src={item.avatar}
                        alt={`${item.name}, ${item.role} at ${item.company}`}
                        className="h-11 w-11 rounded-full object-cover border border-[#0B2E22]/15"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#0B2E22]">{item.name}</p>
                        <p className="text-xs text-[#0B2E22]/65">
                          {item.role} · {item.company}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Simple Pricing & Resources Anchor Blocks */}
            <div
              id="pricing"
              className="mx-auto max-w-[1100px] px-5 sm:px-8 lg:px-12 mt-16 lg:mt-20 pt-14 border-t border-[#0B2E22]/10"
              data-reveal
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-4">
                  <h2
                    className="pp-serif font-normal text-[#0B2E22]"
                    style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.5rem)', lineHeight: 1.08 }}
                  >
                    Simple, Transparent Pricing
                  </h2>
                  <p className="mt-2.5 text-sm text-[#0B2E22]/75 leading-relaxed">
                    Start practicing for free. Upgrade only when you want unlimited voice rounds.
                  </p>
                </div>

                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {PRICING_PLANS.map((plan) => (
                    <div
                      key={plan.name}
                      className={`rounded-[20px] border p-6 flex flex-col justify-between ${
                        plan.featured
                          ? 'border-[#0B2E22] bg-[#0B2E22] text-white'
                          : 'border-[#0B2E22]/12 bg-white text-[#0B2E22]'
                      }`}
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-base font-semibold">{plan.name}</h3>
                          <div>
                            <span className="pp-serif text-3xl">{plan.price}</span>
                            <span
                              className={`ml-1 text-xs ${
                                plan.featured ? 'text-white/70' : 'text-[#0B2E22]/60'
                              }`}
                            >
                              {plan.period}
                            </span>
                          </div>
                        </div>
                        <p
                          className={`mt-2 text-sm ${
                            plan.featured ? 'text-white/75' : 'text-[#0B2E22]/70'
                          }`}
                        >
                          {plan.description}
                        </p>
                        <ul className="mt-4 space-y-2">
                          {plan.points.map((pt) => (
                            <li key={pt} className="flex items-center gap-2 text-sm">
                              <Check
                                className={`h-4 w-4 shrink-0 ${
                                  plan.featured ? 'text-[#C6F432]' : 'text-[#0B2E22]'
                                }`}
                                aria-hidden="true"
                              />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {plan.href ? (
                        <a
                          href={plan.href}
                          className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 text-sm font-semibold text-[#0B2E22] underline decoration-[#C6F432] decoration-2 underline-offset-4 hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] rounded-md"
                        >
                          <span>{plan.cta}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      ) : (
                        <Link
                          to={plan.to}
                          className={`mt-6 inline-flex min-h-[44px] w-full items-center justify-center rounded-full px-5 text-sm font-semibold transition-transform lg:hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 ${
                            plan.featured
                              ? 'bg-[#C6F432] text-black focus-visible:ring-white'
                              : 'bg-black text-white focus-visible:ring-[#0B2E22]'
                          }`}
                        >
                          {plan.cta}
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Resources Row */}
            <div
              id="resources"
              className="mx-auto max-w-[1100px] px-5 sm:px-8 lg:px-12 mt-14 pt-12 border-t border-[#0B2E22]/10"
              data-reveal
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
                <h2
                  className="pp-serif font-normal text-[#0B2E22]"
                  style={{ fontSize: 'clamp(1.75rem, 3vw, 2.25rem)', lineHeight: 1.1 }}
                >
                  Interview Prep Resources
                </h2>
                <Link
                  to="/resumes"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#0B2E22] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] rounded-md"
                >
                  <span>Open Resume Studio</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {RESOURCE_GUIDES.map((guide) => (
                  <Link
                    key={guide.title}
                    to="/register"
                    className="group rounded-[16px] border border-[#0B2E22]/12 bg-white p-5 transition-transform lg:hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
                  >
                    <div className="flex items-center justify-between text-xs text-[#0B2E22]/60 mb-2">
                      <span className="inline-flex items-center gap-1 font-medium text-[#0B2E22]">
                        <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                        {guide.tag}
                      </span>
                      <span>{guide.readTime}</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-medium text-[#0B2E22] group-hover:underline">
                      {guide.title}
                    </h3>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {/* 8. FINAL CTA BAND + FOOTER */}
          <section className="bg-[#0B2E22] text-white py-16 lg:py-20 px-5 sm:px-8 lg:px-12 text-center">
            <div className="mx-auto max-w-[700px]" data-reveal>
              <h2
                className="pp-serif font-normal text-white"
                style={{
                  fontSize: 'clamp(2.15rem, 4.5vw, 3.5rem)',
                  lineHeight: 1.06,
                  textWrap: 'balance',
                }}
              >
                Your Next Job Starts With One Practice Session
              </h2>
              <p className="mt-4 text-sm sm:text-base text-white/75 max-w-[480px] mx-auto">
                Build calm, structured delivery with an AI interviewer tailored to your resume and
                role.
              </p>
              <div className="mt-7 flex justify-center">
                <a
                  href="#features"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 text-sm sm:text-base font-semibold text-[#C6F432] underline decoration-[#C6F432]/60 underline-offset-4 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-md px-2"
                >
                  <span>Explore features</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </section>
        </main>

        {/* FOOTER */}
        <footer id="footer" className="bg-white border-t border-[#0B2E22]/10 px-5 sm:px-8 lg:px-12 py-12 lg:py-16">
          <div className="mx-auto max-w-[1100px]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10 border-b border-[#0B2E22]/10">
              {/* Brand Column */}
              <div className="lg:col-span-4">
                <a
                  href="#home"
                  className="pp-serif inline-flex items-center text-[28px] leading-none text-[#0B2E22]"
                >
                  PrepPilot
                </a>
                <p className="mt-3 max-w-[260px] text-sm leading-relaxed text-[#0B2E22]/70">
                  Practice spoken interviews, get clear feedback, and step into every round
                  prepared.
                </p>

                {/* Social Icons */}
                <div className="mt-5 flex items-center gap-2">
                  {[
                    { icon: Twitter, label: 'PrepPilot on X', href: 'https://x.com' },
                    { icon: Linkedin, label: 'PrepPilot on LinkedIn', href: 'https://linkedin.com' },
                    { icon: Github, label: 'PrepPilot on GitHub', href: 'https://github.com' },
                    { icon: Mail, label: 'Email PrepPilot', href: 'mailto:hello@preppilot.ai' },
                  ].map((social) => {
                    const SocialIcon = social.icon;
                    return (
                      <a
                        key={social.label}
                        href={social.href}
                        target={social.href.startsWith('http') ? '_blank' : undefined}
                        rel={social.href.startsWith('http') ? 'noreferrer' : undefined}
                        aria-label={social.label}
                        className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#0B2E22]/15 text-[#0B2E22] transition-colors lg:hover:bg-[#0B2E22] lg:hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
                      >
                        <SocialIcon className="h-4 w-4" aria-hidden="true" />
                      </a>
                    );
                  })}
                </div>
              </div>

              {/* 2-col grid on mobile, 4-col on desktop */}
              <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
                {FOOTER_GROUPS.map((group) => (
                  <div key={group.heading}>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0B2E22]/55 mb-3">
                      {group.heading}
                    </h3>
                    <ul className="space-y-1.5">
                      {group.links.map((link) => (
                        <li key={link.label}>
                          {link.to ? (
                            <Link
                              to={link.to}
                              className="inline-flex min-h-[36px] items-center text-sm text-[#0B2E22]/80 hover:text-[#0B2E22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] rounded"
                            >
                              {link.label}
                            </Link>
                          ) : (
                            <a
                              href={link.href}
                              className="inline-flex min-h-[36px] items-center text-sm text-[#0B2E22]/80 hover:text-[#0B2E22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] rounded"
                            >
                              {link.label}
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#0B2E22]/60">
              <p>© {new Date().getFullYear()} PrepPilot. All rights reserved.</p>
              <div className="inline-flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Built for calm, deliberate interview practice.</span>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Root-level Session Snapshot Popup (shown once per browser session, auto-hides after 7s) */}
      {showSessionSnapshot && (
        <aside
          role="status"
          aria-label="Session Snapshot"
          onClick={(e) => e.stopPropagation()}
          className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-[320px] rounded-[16px] border border-[#0B2E22]/15 bg-white p-4 text-[#0B2E22] shadow-xl"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-[#0B2E22]/65">
              Session Snapshot
            </span>
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-[#C6F432] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B2E22]">
                Live AI
              </span>
              <button
                type="button"
                aria-label="Close session snapshot"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowSessionSnapshot(false);
                }}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#0B2E22]/60 hover:bg-[#FAFAF7] hover:text-[#0B2E22] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#0B2E22]/85 mb-3">
            {activeFeature.summary}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {activeFeature.tags.map((tag, tagIdx) => (
              <span
                key={tag}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  tagIdx === 0
                    ? 'bg-[#C6F432] text-[#0B2E22]'
                    : 'border border-[#0B2E22]/15 text-[#0B2E22]'
                }`}
              >
                {tag}
              </span>
            ))}
          </div>
        </aside>
      )}
    </div>
  );
}
