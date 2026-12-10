import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Trophy,
  Brain,
  Code2,
  Users,
  FileText,
  Lock,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  Building2,
  Loader2,
  Check,
  X
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import {
  getCurrentPlacementDrive,
  startPlacementDrive,
  startAptitudeTest,
  startTechnicalRound,
  syncTechnicalRound,
  startGDRound,
  startResumeRound,
  syncResumeRound,
  getPlacementFinalReport,
  updatePlacementDriveRole
} from '../api/placementApi';
import AptitudeTestView from '../components/placement/AptitudeTestView';
import GDSimulationView from '../components/placement/GDSimulationView';
import PlacementReportView from '../components/placement/PlacementReportView';
import { CompanySelector } from '../components/aptitude/CompanySelector';
import { PYQTestEngine } from '../components/aptitude/PYQTestEngine';
import { PYQResultView } from '../components/aptitude/PYQResultView';
import { AttemptHistoryModal } from '../components/aptitude/AttemptHistoryModal';
import { startPYQTest } from '../api/aptitudePYQApi';
import { listCompanyProfiles } from '../../../shared/companyProfiles';
import {
  PLACEMENT_ROUNDS,
  ROUND_ACCENT_STYLES,
  getPlacementRoundMeta,
} from '../../../shared/placementRounds';
import { PLACEMENT_COPY } from '../content/placementCopy';

const copy = PLACEMENT_COPY.placementDrive;

const ROUND_ICON_MAP = {
  Brain,
  Code2,
  Users,
  FileText,
};

export const PREDEFINED_ROLES = [
  'Full Stack Engineer',
  'Backend Engineer',
  'Frontend Engineer',
  'DevOps & Cloud Engineer',
  'AI / Machine Learning Engineer',
];

export default function PlacementDrive() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [drive, setDrive] = useState(null);
  const [targetRole, setTargetRole] = useState(() => {
    return localStorage.getItem('preppilot_target_role') || user?.targetRole || 'Full Stack Engineer';
  });

  // Simplified custom role inline state
  const [customInput, setCustomInput] = useState(() => {
    const current = localStorage.getItem('preppilot_target_role') || user?.targetRole || 'Full Stack Engineer';
    return PREDEFINED_ROLES.includes(current) ? '' : current;
  });
  const [isCustomSelected, setIsCustomSelected] = useState(() => {
    const current = localStorage.getItem('preppilot_target_role') || user?.targetRole || 'Full Stack Engineer';
    return !PREDEFINED_ROLES.includes(current);
  });
  const [roleError, setRoleError] = useState('');

  // Sub-views
  const [activeTest, setActiveTest] = useState(null);
  const [activeGD, setActiveGD] = useState(null);
  const [showReport, setShowReport] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // PYQ Sub-views
  const [pyqView, setPyqView] = useState('none'); // 'none' | 'selector' | 'test' | 'result'
  const [pyqTestConfig, setPyqTestConfig] = useState(null);
  const [pyqTestData, setPyqTestData] = useState(null);
  const [pyqResult, setPyqResult] = useState(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // Round 2 explicit company selection state
  const [companyId, setCompanyId] = useState('');

  useEffect(() => {
    fetchCurrentDrive();
  }, []);

  const fetchCurrentDrive = async () => {
    try {
      setLoading(true);
      const res = await getCurrentPlacementDrive();
      if (res.drive) {
        setDrive(res.drive);
        if (res.drive.targetRole) {
          setTargetRole(res.drive.targetRole);
          localStorage.setItem('preppilot_target_role', res.drive.targetRole);
          const isCustom = !PREDEFINED_ROLES.includes(res.drive.targetRole);
          setIsCustomSelected(isCustom);
          if (isCustom) setCustomInput(res.drive.targetRole);
        }
      }
    } catch (err) {
      console.error('Failed to load placement drive:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (newRole) => {
    const cleanRole = typeof newRole === 'string' ? newRole.trim() : newRole;
    setTargetRole(cleanRole);
    try {
      localStorage.setItem('preppilot_target_role', cleanRole);
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        parsed.targetRole = cleanRole;
        localStorage.setItem('user', JSON.stringify(parsed));
      }
    } catch (e) {}

    try {
      await updatePlacementDriveRole(cleanRole);
      setDrive((prev) => (prev ? { ...prev, targetRole: cleanRole } : prev));
    } catch (err) {
      console.warn('[PlacementDrive] Role update notice:', err);
    }
  };

  const handleDropdownSelect = async (e) => {
    const val = e.target.value;
    setRoleError('');
    if (val === 'CUSTOM') {
      setIsCustomSelected(true);
      if (!customInput && !PREDEFINED_ROLES.includes(targetRole)) {
        setCustomInput(targetRole);
      }
    } else {
      setIsCustomSelected(false);
      setCustomInput('');
      await handleRoleChange(val);
    }
  };

  const handleApplyCustomRole = async (e) => {
    if (e) e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) {
      setRoleError(copy.validation.roleRequired);
      return;
    }
    if (trimmed.length > 100) {
      setRoleError(copy.validation.roleMaxLength);
      return;
    }
    setRoleError('');
    await handleRoleChange(trimmed);
  };

  const handleCancelCustomRole = () => {
    setRoleError('');
    setIsCustomSelected(false);
    if (!PREDEFINED_ROLES.includes(targetRole)) {
      handleRoleChange(PREDEFINED_ROLES[0]);
    }
  };

  const handleStartFresh = async () => {
    const confirmReset = window.confirm(
      copy.dialogs.confirmReset
    );
    if (!confirmReset) return;

    try {
      setActionLoading(true);
      const res = await startPlacementDrive(targetRole);
      setDrive(res.drive);
      setActiveTest(null);
      setActiveGD(null);
      setShowReport(false);
    } catch (err) {
      console.error('Failed to start placement drive:', err);
      alert(copy.dialogs.resetFailed);
    } finally {
      setActionLoading(false);
    }
  };

  // 1. APTITUDE TEST LAUNCH (Diagnostic)
  const handleStartAptitude = async () => {
    if (!drive) return;
    try {
      setActionLoading(true);
      const testData = await startAptitudeTest(drive._id);
      setActiveTest(testData);
    } catch (err) {
      console.error('Failed to start aptitude test:', err);
      alert(err.response?.data?.message || copy.dialogs.startAptitudeFailed);
    } finally {
      setActionLoading(false);
    }
  };

  // 1.1 COMPANY-WISE PYQ ENGINE LAUNCHERS
  const handleLaunchPYQSelector = () => {
    setPyqView('selector');
  };

  const handleStartPYQTest = async (config) => {
    try {
      setActionLoading(true);
      setPyqTestConfig(config);
      const testRes = await startPYQTest(config);
      setPyqTestData(testRes);
      setPyqView('test');
    } catch (err) {
      console.error('Failed to start PYQ test:', err);
      alert(err.response?.data?.message || copy.dialogs.startPyqFailed);
    } finally {
      setActionLoading(false);
    }
  };

  const handlePYQComplete = async (result) => {
    setPyqResult(result);
    setPyqView('result');
    await fetchCurrentDrive();
  };

  const handleRetakePYQ = () => {
    if (pyqTestConfig) {
      handleStartPYQTest(pyqTestConfig);
    } else {
      setPyqView('selector');
    }
  };

  // 2. TECHNICAL INTERVIEW LAUNCH & SYNC
  const handleStartTechnical = async () => {
    if (!drive || !companyId) return;
    try {
      setActionLoading(true);
      const res = await startTechnicalRound(drive._id, 'mid', companyId);
      setDrive(res.drive);
      if (res.sessionId) {
        navigate(`/placement/technical/${res.sessionId}`, { state: { companyId } });
      }
    } catch (err) {
      console.error('Failed to start technical round:', err);
      alert(err.response?.data?.message || copy.dialogs.startTechnicalFailed);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSyncTechnical = async () => {
    if (!drive) return;
    try {
      setActionLoading(true);
      const res = await syncTechnicalRound(drive._id);
      setDrive(res.drive);
      alert(res.message);
    } catch (err) {
      console.error('Failed to sync technical round:', err);
      alert(err.response?.data?.message || copy.dialogs.syncTechnicalFailed);
    } finally {
      setActionLoading(false);
    }
  };

  // 3. GROUP DISCUSSION LAUNCH
  const handleStartGD = async () => {
    if (!drive) return;
    try {
      setActionLoading(true);
      const res = await startGDRound(drive._id);
      setDrive(res.drive);
      setActiveGD(res);
    } catch (err) {
      console.error('Failed to start GD round:', err);
      alert(err.response?.data?.message || copy.dialogs.startGdFailed);
    } finally {
      setActionLoading(false);
    }
  };

  // 4. RESUME-BASED INTERVIEW LAUNCH & SYNC
  const handleStartResume = async () => {
    if (!drive) return;
    try {
      setActionLoading(true);
      const res = await startResumeRound(drive._id);
      setDrive(res.drive);
      if (res.sessionId) {
        navigate(`/interview/${res.sessionId}`);
      }
    } catch (err) {
      console.error('Failed to start resume round:', err);
      alert(err.response?.data?.message || copy.dialogs.startResumeFailed);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSyncResume = async () => {
    if (!drive) return;
    try {
      setActionLoading(true);
      const res = await syncResumeRound(drive._id);
      setDrive(res.drive);
      alert(res.message);
      if (res.passed) {
        setShowReport(true);
      }
    } catch (err) {
      console.error('Failed to sync resume round:', err);
      alert(err.response?.data?.message || copy.dialogs.syncResumeFailed);
    } finally {
      setActionLoading(false);
    }
  };

  // FINAL REPORT
  const handleViewFinalReport = async () => {
    if (!drive) return;
    try {
      setActionLoading(true);
      const res = await getPlacementFinalReport(drive._id);
      setDrive(res.drive);
      setShowReport(true);
    } catch (err) {
      console.error('Failed to fetch report:', err);
      alert(copy.dialogs.finalReportFailed);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#F47721] mb-2.5" />
        <span className="text-xs font-bold text-[#10221D]/70">{copy.loading}</span>
      </div>
    );
  }

  // Active Aptitude test screen
  if (activeTest) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <AptitudeTestView
          driveId={drive._id}
          testData={activeTest}
          onComplete={(updatedDrive) => {
            if (updatedDrive) setDrive(updatedDrive);
          }}
          onCancel={async () => {
            setActiveTest(null);
            await fetchCurrentDrive();
          }}
        />
      </div>
    );
  }

  // Active Group Discussion screen
  if (activeGD) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <GDSimulationView
          driveId={drive._id}
          gdData={activeGD}
          onComplete={(updatedDrive) => {
            setDrive(updatedDrive);
          }}
          onCancel={() => {
            setActiveGD(null);
            fetchCurrentDrive();
          }}
        />
      </div>
    );
  }

  // Final Report modal view
  if (showReport) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <PlacementReportView
          reportData={drive?.finalReport}
          overallScore={drive?.overallScore}
          drive={drive}
          onClose={() => setShowReport(false)}
        />
      </div>
    );
  }

  // Company-Wise PYQ Selector view
  if (pyqView === 'selector') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <button
          onClick={() => setPyqView('none')}
          className="inline-flex items-center space-x-2 text-xs font-black uppercase tracking-wider text-[#10221D] bg-white border border-[#10221D] hover:bg-[#F5F2E6] px-3.5 py-2 rounded-xl transition-all"
        >
          <span>{copy.backToOverview}</span>
        </button>
        <CompanySelector
          user={user}
          onStartTest={handleStartPYQTest}
          onOpenHistory={() => setShowHistoryModal(true)}
          onOpenAdminStudio={() => navigate('/admin')}
          actionLoading={actionLoading}
        />
        <AttemptHistoryModal
          isOpen={showHistoryModal}
          onClose={() => setShowHistoryModal(false)}
          onViewResult={(res) => {
            setPyqResult(res);
            setPyqView('result');
            setShowHistoryModal(false);
          }}
        />
      </div>
    );
  }

  // Active PYQ Test Engine view
  if (pyqView === 'test') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <PYQTestEngine
          testData={pyqTestData}
          onComplete={handlePYQComplete}
          onExit={() => setPyqView('selector')}
        />
      </div>
    );
  }

  // PYQ Test Result view
  if (pyqView === 'result') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <PYQResultView
          result={pyqResult}
          onRetake={handleRetakePYQ}
          onBackToSelector={() => setPyqView('selector')}
          onBackToOverview={() => setPyqView('none')}
        />
        <AttemptHistoryModal
          isOpen={showHistoryModal}
          onClose={() => setShowHistoryModal(false)}
          onViewResult={(res) => {
            setPyqResult(res);
            setShowHistoryModal(false);
          }}
        />
      </div>
    );
  }

  const rounds = drive?.rounds || {};
  const r1 = rounds.round1_aptitude || {};
  const r2 = rounds.round2_technical || {};
  const r3 = rounds.round3_gd || {};
  const r4 = rounds.round4_resume || {};

  const passedRoundsCount = [r1.passed, r2.passed, r3.passed, r4.passed].filter(Boolean).length;
  const isPredefined = PREDEFINED_ROLES.includes(targetRole);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-4 sm:space-y-6 animate-fadeIn">
      {/* ================= 1. SIMPLIFIED COMPACT HEADER ================= */}
      <div className="bg-[#FDFBF3] rounded-2xl border-2 border-[#10221D] editorial-shadow-sm p-4 sm:p-5 space-y-4">
        {/* Top Header Row: Heading + Subtitle + Progress */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#10221D]/10">
          <div className="space-y-0.5">
            <div className="flex items-center space-x-2">
              <Trophy className="w-5 h-5 text-[#F47721] shrink-0" />
              <h1 className="font-serif-headline text-xl sm:text-3xl font-black text-[#10221D]">
                {copy.header.title}
              </h1>
              {drive?.status === 'completed' && (
                <span className="bg-emerald-100 text-emerald-800 border border-emerald-400 px-2 py-0.5 rounded-full text-[10px] font-black uppercase shrink-0">
                  {copy.header.completedBadge}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#10221D]/70 font-medium">
              {copy.header.subtitle}
            </p>
          </div>

          {/* Small Progress Indicator */}
          <div className="flex items-center space-x-2 bg-[#F5F2E6] px-3 py-1.5 rounded-xl border border-[#10221D]/15 self-start sm:self-auto shrink-0">
            <div className="w-2 h-2 rounded-full bg-[#F47721]" />
            <span className="text-xs font-bold text-[#10221D]">
              {passedRoundsCount} {copy.header.progressSuffix}
            </span>
            <div className="w-16 bg-[#10221D]/10 rounded-full h-1.5 overflow-hidden ml-1">
              <div
                className="bg-[#F47721] h-full rounded-full transition-all duration-500"
                style={{ width: `${(passedRoundsCount / 4) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Controls Row: Compact Target Role Dropdown & Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Target Role Dropdown & Inline Custom Input */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <span className="text-xs font-bold text-[#10221D]/70 shrink-0">
              {copy.header.targetRoleLabel}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={isCustomSelected ? 'CUSTOM' : targetRole}
                onChange={handleDropdownSelect}
                disabled={actionLoading}
                aria-label={copy.header.roleSelectAriaLabel}
                className="px-3 py-1.5 bg-white border border-[#10221D] rounded-xl text-xs font-bold text-[#10221D] focus:outline-hidden focus:ring-1 focus:ring-[#10221D] cursor-pointer"
              >
                {PREDEFINED_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
                <option value="CUSTOM">{copy.header.customRoleOption}</option>
              </select>

              {/* Small Inline Custom Text Input */}
              {isCustomSelected && (
                <form onSubmit={handleApplyCustomRole} className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    value={customInput}
                    onChange={(e) => {
                      setCustomInput(e.target.value);
                      if (roleError) setRoleError('');
                    }}
                    placeholder={copy.header.customRolePlaceholder}
                    maxLength={100}
                    autoFocus
                    disabled={actionLoading}
                    className="px-2.5 py-1.5 bg-white border border-[#10221D] rounded-xl text-xs font-medium text-[#10221D] placeholder-[#10221D]/40 focus:outline-hidden focus:ring-1 focus:ring-[#10221D] w-full xs:w-44 sm:w-52"
                  />
                  <button
                    type="submit"
                    disabled={actionLoading || !customInput.trim()}
                    title={copy.header.applyTitle}
                    className="px-2.5 py-1.5 bg-[#10221D] text-[#FAF8F0] hover:bg-[#1A332E] rounded-xl text-xs font-bold border border-[#10221D] transition-colors disabled:opacity-40 flex items-center space-x-1"
                  >
                    <Check className="w-3 h-3 text-[#FFC400]" />
                    <span>{copy.header.applyButton}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelCustomRole}
                    disabled={actionLoading}
                    title={copy.header.cancelTitle}
                    className="px-2 py-1.5 bg-white hover:bg-[#F5F2E6] text-[#10221D] rounded-xl text-xs font-medium border border-[#10221D]/30 transition-colors"
                  >
                    {copy.header.cancelButton}
                  </button>
                </form>
              )}

              {!isCustomSelected && !isPredefined && (
                <span className="text-xs font-medium text-[#10221D]/80 bg-white px-2.5 py-1 rounded-xl border border-[#10221D]/20">
                  {copy.header.customBadgePrefix} <strong>{targetRole}</strong>
                </span>
              )}
            </div>

            {roleError && (
              <span className="text-[11px] font-bold text-rose-700">
                {roleError}
              </span>
            )}
          </div>

          {/* Actions: Small Reset Drive + View Scorecard if Completed */}
          <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
            <button
              onClick={handleStartFresh}
              disabled={actionLoading}
              title={copy.header.resetTitle}
              className="px-3 py-1.5 bg-white hover:bg-[#F5F2E6] text-[#10221D] rounded-xl text-xs font-bold border border-[#10221D]/30 transition-colors flex items-center space-x-1.5 disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#10221D]/70" />
              <span>{copy.header.resetButton}</span>
            </button>

            {drive?.status === 'completed' && (
              <button
                onClick={handleViewFinalReport}
                className="px-3 py-1.5 bg-[#F47721] hover:bg-[#e06714] text-white rounded-xl text-xs font-bold border border-[#10221D] transition-colors flex items-center space-x-1.5 shadow-xs"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{copy.header.scorecardButton}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ================= 2. FOUR COMPACT ROUND CARDS (2-COLUMN GRID) ================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {[...PLACEMENT_ROUNDS]
          .sort((a, b) => a.order - b.order)
          .map((round) => {
            const r = rounds[round.id] || {};
            const roundCopy = copy[round.copyKey] || {};
            const accentStyle = ROUND_ACCENT_STYLES[round.accent] || ROUND_ACCENT_STYLES.purple;
            const IconComponent = ROUND_ICON_MAP[round.icon] || Brain;
            const roundMeta = getPlacementRoundMeta(round, {
              companyId,
              roundState: r,
            });
            const isRound1 = round.id === 'round1_aptitude';
            const isLocked = !isRound1 && r.status === 'locked';

            const statusBadgeLabel = isLocked
              ? copy.statusBadges.locked
              : r.passed
              ? copy.statusBadges.cleared
              : isRound1
              ? r.status?.replace('_', ' ') || copy.statusBadges.available
              : copy.statusBadges.available;

            const statusBadgeClass = r.passed
              ? 'bg-emerald-100 border-emerald-500 text-emerald-800'
              : isLocked
              ? 'bg-neutral-100 border-neutral-300 text-neutral-600'
              : isRound1 && r.status === 'failed'
              ? 'bg-rose-100 border-rose-400 text-rose-800'
              : isRound1 && r.status !== 'in_progress'
              ? 'bg-neutral-100 border-neutral-300 text-neutral-700'
              : 'bg-[#FFC400]/30 border-[#FFC400] text-[#10221D]';

            return (
              <div
                key={round.id}
                data-testid={`round-card-${round.id}`}
                className={`p-4 sm:p-5 rounded-2xl border-2 flex flex-col justify-between transition-all ${
                  r.passed
                    ? 'bg-emerald-50/60 border-emerald-600 editorial-shadow-sm'
                    : isLocked
                    ? 'bg-[#FAF8F0]/80 border-neutral-300 opacity-80'
                    : 'bg-[#FDFBF3] border-[#10221D] editorial-shadow-sm'
                }`}
              >
                <div className="space-y-3">
                  {/* Header: Icon + Round Label & Title + Status Pill */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl ${accentStyle.badgeBg} border ${accentStyle.badgeBorder} ${accentStyle.badgeText} flex items-center justify-center font-bold shrink-0`}
                      >
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#F47721]">
                          {roundCopy.label || round.label}
                        </span>
                        <h3 className="font-serif-headline text-lg sm:text-xl font-black text-[#10221D] leading-tight">
                          {roundCopy.title || round.title}
                        </h3>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${statusBadgeClass}`}
                    >
                      {statusBadgeLabel}
                    </span>
                  </div>

                  {/* Short Description */}
                  <p className="text-xs text-[#10221D]/75 leading-relaxed">
                    {roundCopy.description || round.description}
                  </p>

                  {/* Prerequisite or Meta Chips + Score */}
                  {isLocked ? (
                    <p className="text-xs font-medium text-amber-800 flex items-center space-x-1.5 bg-amber-50/80 px-3 py-1.5 rounded-xl border border-amber-300/60">
                      <Lock className="w-3 h-3 text-amber-700 shrink-0" />
                      <span>{roundCopy.lockedHint}</span>
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {roundMeta.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#10221D]/75 bg-[#F5F2E6] px-3 py-1.5 rounded-xl border border-[#10221D]/10">
                          {roundMeta.map((chip) => (
                            <span key={chip.label}>
                              {chip.label}: <strong>{chip.value}</strong>
                            </span>
                          ))}
                        </div>
                      )}

                      {(isRound1 || r.score > 0) && (
                        <div className="flex items-center justify-between text-[11px] text-[#10221D]/75 px-1">
                          {isRound1 ? (
                            <span>
                              {copy.metrics.attemptsLabel} <strong>{r.attempts}/{r.maxAttempts}</strong>
                            </span>
                          ) : (
                            <span />
                          )}
                          {r.score > 0 && (
                            <span>
                              {copy.metrics.scoreLabel} <strong>{r.score}%</strong>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Row (Bound strictly by round.id) */}
                <div className="pt-3 mt-3 border-t border-[#10221D]/10">
                  {isLocked ? (
                    <button
                      disabled
                      className="w-full bg-neutral-100 text-neutral-400 py-2 rounded-xl text-xs font-bold border border-neutral-300 flex items-center justify-center space-x-1.5 cursor-not-allowed"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{copy.statusBadges.locked}</span>
                    </button>
                  ) : round.id === 'round1_aptitude' ? (
                    <div className="space-y-2">
                      <button
                        onClick={handleLaunchPYQSelector}
                        className="w-full bg-[#10221D] hover:bg-[#1A332E] text-[#FAF8F0] py-2 px-3 rounded-xl text-xs font-bold border border-[#10221D] flex items-center justify-center space-x-1.5 transition-colors"
                      >
                        <Building2 className="w-3.5 h-3.5 text-[#FFC400]" />
                        <span>{roundCopy.pyqArenaButton}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#FFC400]" />
                      </button>

                      <div className="flex items-center justify-between text-[11px] font-bold pt-0.5">
                        <button
                          onClick={handleStartAptitude}
                          disabled={actionLoading || r.attempts >= r.maxAttempts}
                          className="text-[#10221D]/70 hover:text-[#10221D] hover:underline disabled:opacity-40"
                        >
                          {r.passed ? roundCopy.reviewDiagnosticButton : roundCopy.startDiagnosticButton}
                        </button>

                        <button
                          onClick={() => setShowHistoryModal(true)}
                          className="text-[#F47721] hover:underline"
                        >
                          {roundCopy.pastAttemptsButton}
                        </button>

                        {user?.role === 'admin' && (
                          <button
                            onClick={() => navigate('/admin')}
                            className="text-purple-700 hover:underline"
                          >
                            {roundCopy.adminStudioButton}
                          </button>
                        )}
                      </div>
                    </div>
                  ) : round.id === 'round2_technical' ? (
                    <div className="space-y-2">
                      <div>
                        <label
                          htmlFor="round2-company-select"
                          className="block text-[11px] font-bold text-[#10221D]/75 mb-1"
                        >
                          {roundCopy.companySelectLabel}
                        </label>
                        <select
                          id="round2-company-select"
                          aria-label={roundCopy.companySelectAriaLabel}
                          value={companyId}
                          onChange={(e) => setCompanyId(e.target.value)}
                          disabled={actionLoading}
                          className="w-full px-3 py-2 bg-white border border-[#10221D] rounded-xl text-xs font-bold text-[#10221D] focus:outline-hidden cursor-pointer"
                        >
                          <option value="">{roundCopy.companySelectPlaceholder}</option>
                          {listCompanyProfiles().map((comp) => (
                            <option key={comp.id} value={comp.id}>
                              {comp.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        onClick={handleStartTechnical}
                        disabled={!companyId || actionLoading}
                        className="w-full bg-[#10221D] hover:bg-[#1A332E] disabled:bg-neutral-200 disabled:text-neutral-500 disabled:border-neutral-300 disabled:cursor-not-allowed text-[#FAF8F0] py-2 px-3 rounded-xl text-xs font-bold border border-[#10221D] flex items-center justify-center space-x-1.5 transition-colors"
                      >
                        <span>{r.sessionId ? roundCopy.resumeButton : roundCopy.startButton}</span>
                        <ArrowRight className={`w-3.5 h-3.5 ${!companyId ? 'text-neutral-400' : 'text-[#FFC400]'}`} />
                      </button>

                      {!companyId && (
                        <p className="text-[11px] font-medium text-[#10221D]/65 text-center">
                          {roundCopy.selectCompanyPrompt}
                        </p>
                      )}

                      {r.sessionId && !r.passed && (
                        <button
                          onClick={handleSyncTechnical}
                          disabled={actionLoading}
                          className="w-full text-center text-[11px] font-bold text-[#F47721] hover:underline pt-0.5"
                        >
                          {roundCopy.syncButton}
                        </button>
                      )}
                    </div>
                  ) : round.id === 'round3_gd' ? (
                    <button
                      onClick={handleStartGD}
                      disabled={actionLoading}
                      className="w-full bg-[#10221D] hover:bg-[#1A332E] text-[#FAF8F0] py-2 px-3 rounded-xl text-xs font-bold border border-[#10221D] flex items-center justify-center space-x-1.5 transition-colors"
                    >
                      <span>{r.passed ? roundCopy.reviewButton : roundCopy.enterButton}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#FFC400]" />
                    </button>
                  ) : (
                    <div className="space-y-1.5">
                      <button
                        onClick={handleStartResume}
                        disabled={actionLoading}
                        className="w-full bg-[#10221D] hover:bg-[#1A332E] text-[#FAF8F0] py-2 px-3 rounded-xl text-xs font-bold border border-[#10221D] flex items-center justify-center space-x-1.5 transition-colors"
                      >
                        <span>{r.sessionId ? roundCopy.resumeButton : roundCopy.startButton}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#FFC400]" />
                      </button>

                      {r.sessionId && !r.passed && (
                        <button
                          onClick={handleSyncResume}
                          disabled={actionLoading}
                          className="w-full text-center text-[11px] font-bold text-[#F47721] hover:underline pt-0.5"
                        >
                          {roundCopy.syncButton}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
      </div>

      {/* ================= 3. FINAL COMPACT REPORT BANNER IF COMPLETED ================= */}
      {drive?.status === 'completed' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#10221D] text-[#FAF8F0] border-2 border-[#10221D] editorial-shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-0.5">
            <span className="text-[10px] font-black uppercase text-[#FFC400] tracking-wider">
              {copy.finalBanner.eyebrow}
            </span>
            <h3 className="font-serif-headline text-xl sm:text-2xl font-black">
              {copy.finalBanner.title}
            </h3>
            <p className="text-xs text-[#FAF8F0]/75">
              {copy.finalBanner.description}
            </p>
          </div>

          <button
            onClick={handleViewFinalReport}
            className="bg-[#F47721] hover:bg-[#e06714] text-white px-5 py-2.5 rounded-xl text-xs font-bold border border-white/20 shrink-0 flex items-center space-x-2 transition-transform hover:scale-105"
          >
            <Trophy className="w-4 h-4" />
            <span>{copy.finalBanner.openScorecardButton}</span>
          </button>
        </div>
      )}


      {/* Student Attempt History Modal */}
      <AttemptHistoryModal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        onViewResult={(res) => {
          setPyqResult(res);
          setPyqView('result');
          setShowHistoryModal(false);
        }}
      />
    </div>
  );
}
