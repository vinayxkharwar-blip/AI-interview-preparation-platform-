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

  // 1. APTITUDE TEST LAUNCH (Official & Practice)
  const handleStartAptitude = async (mode = 'official') => {
    if (!drive) return;
    try {
      setActionLoading(true);
      const testData = await startAptitudeTest(drive._id, mode);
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

  // 2. TECHNICAL INTERVIEW LAUNCH (Official & Practice) & SYNC
  const handleStartTechnical = async () => {
    if (!drive || !companyId) return;
    try {
      setActionLoading(true);
      const res = await startTechnicalRound(drive._id, 'mid', companyId, 'official');
      setDrive(res.drive);
      if (res.sessionId) {
        navigate(`/placement/technical/${res.sessionId}`, {
          state: { companyId, mode: 'official', driveId: drive._id },
        });
      }
    } catch (err) {
      console.error('Failed to start technical round:', err);
      alert(err.response?.data?.message || copy.dialogs.startTechnicalFailed);
    } finally {
      setActionLoading(false);
    }
  };

  const handlePracticeTechnical = async () => {
    if (!drive) return;
    const targetCompany = companyId || 'generic';
    try {
      setActionLoading(true);
      const res = await startTechnicalRound(drive._id, 'mid', targetCompany, 'practice');
      if (res.sessionId) {
        navigate(`/placement/technical/${res.sessionId}`, {
          state: { companyId: targetCompany, mode: 'practice', driveId: drive._id },
        });
      }
    } catch (err) {
      console.error('Failed to start practice technical round:', err);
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

  // 3. GROUP DISCUSSION LAUNCH (Official & Practice)
  const handleStartGD = async (mode = 'official') => {
    if (!drive) return;
    try {
      setActionLoading(true);
      const res = await startGDRound(drive._id, 0, mode);
      if (mode === 'official' && res.drive) {
        setDrive(res.drive);
      }
      setActiveGD(res);
    } catch (err) {
      console.error('Failed to start GD round:', err);
      alert(err.response?.data?.message || copy.dialogs.startGdFailed);
    } finally {
      setActionLoading(false);
    }
  };

  // 4. RESUME-BASED INTERVIEW LAUNCH (Official & Practice) & SYNC
  const handleStartResume = async (mode = 'official') => {
    if (!drive) return;
    try {
      setActionLoading(true);
      const res = await startResumeRound(drive._id, null, mode);
      if (mode === 'official' && res.drive) {
        setDrive(res.drive);
      }
      if (res.sessionId) {
        navigate(`/interview/${res.sessionId}`, {
          state: { mode, driveId: drive._id },
        });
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
        <Loader2 className="w-8 h-8 animate-spin text-[#0B2E22] mb-2.5" />
        <span className="text-xs font-medium text-[#0B2E22]/70">{copy.loading}</span>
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
          onPracticeAgain={() => handleStartAptitude('practice')}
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
            if (updatedDrive) setDrive(updatedDrive);
          }}
          onPracticeAgain={() => handleStartGD('practice')}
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
          className="inline-flex min-h-[40px] items-center space-x-2 text-xs font-semibold text-[#0B2E22] bg-white border border-[#0B2E22]/15 hover:bg-[#FAFAF7] px-4 py-2 rounded-full transition-colors cursor-pointer"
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 animate-fadeIn">
      {/* ================= 1. SIMPLIFIED COMPACT HEADER ================= */}
      <div className="bg-[#0B2E22] text-white rounded-[24px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/12">
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-full bg-[#C6F432] text-[#0B2E22] flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4" />
              </div>
              <h1 className="font-serif-headline text-2xl sm:text-3xl font-normal text-white">
                {copy.header.title}
              </h1>
              {drive?.status === 'completed' && (
                <span className="bg-[#C6F432] text-[#0B2E22] px-3 py-0.5 rounded-full text-xs font-semibold shrink-0">
                  {copy.header.completedBadge}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-white/75">
              {copy.header.subtitle}
            </p>
          </div>

          <div className="flex items-center space-x-2.5 bg-white/10 px-4 py-2 rounded-full border border-white/15 self-start sm:self-auto shrink-0">
            <div className="w-2 h-2 rounded-full bg-[#C6F432]" />
            <span className="text-xs font-semibold text-white">
              {passedRoundsCount} {copy.header.progressSuffix}
            </span>
            <div className="w-16 bg-white/15 rounded-full h-1.5 overflow-hidden ml-1">
              <div
                className="bg-[#C6F432] h-full rounded-full transition-all duration-500"
                style={{ width: `${(passedRoundsCount / 4) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Controls Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <span className="text-xs font-medium text-white/75 shrink-0">
              {copy.header.targetRoleLabel}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={isCustomSelected ? 'CUSTOM' : targetRole}
                onChange={handleDropdownSelect}
                disabled={actionLoading}
                aria-label={copy.header.roleSelectAriaLabel}
                className="min-h-[40px] px-3.5 py-1.5 bg-white border border-white/20 rounded-full text-xs font-semibold text-[#0B2E22] focus:outline-none cursor-pointer"
              >
                {PREDEFINED_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
                <option value="CUSTOM">{copy.header.customRoleOption}</option>
              </select>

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
                    className="min-h-[40px] px-3 py-1.5 bg-white rounded-full text-xs text-[#0B2E22] placeholder-[#0B2E22]/40 focus:outline-none w-full xs:w-44 sm:w-52"
                  />
                  <button
                    type="submit"
                    disabled={actionLoading || !customInput.trim()}
                    title={copy.header.applyTitle}
                    className="min-h-[40px] px-3.5 py-1.5 bg-[#C6F432] text-[#0B2E22] hover:brightness-95 rounded-full text-xs font-semibold transition-all disabled:opacity-40 flex items-center space-x-1 cursor-pointer"
                  >
                    <Check className="w-3 h-3" />
                    <span>{copy.header.applyButton}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelCustomRole}
                    disabled={actionLoading}
                    title={copy.header.cancelTitle}
                    className="min-h-[40px] px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-full text-xs font-medium border border-white/15 transition-colors cursor-pointer"
                  >
                    {copy.header.cancelButton}
                  </button>
                </form>
              )}

              {!isCustomSelected && !isPredefined && (
                <span className="text-xs font-medium text-white bg-white/10 px-3 py-1.5 rounded-full border border-white/15">
                  {copy.header.customBadgePrefix} <strong>{targetRole}</strong>
                </span>
              )}
            </div>

            {roleError && (
              <span className="text-xs font-medium text-rose-300">
                {roleError}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
            <button
              onClick={handleStartFresh}
              disabled={actionLoading}
              title={copy.header.resetTitle}
              className="min-h-[40px] px-4 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-full text-xs font-medium border border-white/15 transition-colors flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#C6F432]" />
              <span>{copy.header.resetButton}</span>
            </button>

            {drive?.status === 'completed' && (
              <button
                onClick={handleViewFinalReport}
                className="min-h-[40px] px-4 py-1.5 bg-[#C6F432] hover:brightness-95 text-[#0B2E22] rounded-full text-xs font-semibold transition-all flex items-center space-x-1.5 cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{copy.header.scorecardButton}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ================= 2. FOUR COMPACT ROUND CARDS (2-COLUMN GRID) ================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
            const maxAttempts = r.maxAttempts || 3;
            const attemptsUsed = r.attempts || 0;
            const isAttemptsExhausted = !r.passed && attemptsUsed >= maxAttempts;
            const practiceList = drive?.practiceResults?.[round.id] || [];
            const latestPractice =
              Array.isArray(practiceList) && practiceList.length > 0
                ? practiceList[practiceList.length - 1]
                : null;

            const statusBadgeLabel = isLocked
              ? copy.statusBadges.locked
              : r.passed
              ? copy.statusBadges.cleared
              : isRound1
              ? r.status?.replace('_', ' ') || copy.statusBadges.available
              : copy.statusBadges.available;

            const statusBadgeClass = r.passed
              ? 'bg-[#C6F432] text-[#0B2E22]'
              : isLocked
              ? 'bg-[#FAFAF7] border border-[#0B2E22]/12 text-[#0B2E22]/50'
              : isRound1 && r.status === 'failed'
              ? 'bg-rose-100 text-rose-800'
              : isRound1 && r.status !== 'in_progress'
              ? 'bg-[#FAFAF7] border border-[#0B2E22]/12 text-[#0B2E22]/70'
              : 'bg-[#F7E45A] text-[#0B2E22]';

            return (
              <div
                key={round.id}
                data-testid={`round-card-${round.id}`}
                className={`p-5 sm:p-6 rounded-[20px] border flex flex-col justify-between transition-all ${
                  r.passed
                    ? 'bg-white border-[#0B2E22] shadow-[0_10px_28px_rgba(11,46,34,0.06)]'
                    : isLocked
                    ? 'bg-[#FAFAF7] border-[#0B2E22]/10 opacity-80'
                    : 'bg-white border-[#0B2E22]/12 shadow-[0_8px_24px_rgba(11,46,34,0.04)]'
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-10 h-10 rounded-full ${accentStyle.badgeBg} border ${accentStyle.badgeBorder} ${accentStyle.badgeText} flex items-center justify-center shrink-0`}
                      >
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-medium text-[#0B2E22]/60">
                          {roundCopy.label || round.label}
                        </span>
                        <h3 className="font-serif-headline text-xl sm:text-2xl font-normal text-[#0B2E22] leading-tight">
                          {roundCopy.title || round.title}
                        </h3>
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-semibold px-3 py-1 rounded-full ${statusBadgeClass}`}
                    >
                      {statusBadgeLabel}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#0B2E22]/75 leading-relaxed">
                    {roundCopy.description || round.description}
                  </p>

                  {isLocked ? (
                    <p className="text-xs font-medium text-[#0B2E22]/75 flex items-center space-x-1.5 bg-white px-3.5 py-2 rounded-xl border border-[#0B2E22]/10">
                      <Lock className="w-3.5 h-3.5 text-[#0B2E22]/55 shrink-0" />
                      <span>{roundCopy.lockedHint}</span>
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {roundMeta.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#0B2E22]/75 bg-[#FAFAF7] px-3.5 py-2 rounded-xl border border-[#0B2E22]/10">
                          {roundMeta.map((chip) => (
                            <span key={chip.label}>
                              {chip.label}: <strong className="text-[#0B2E22]">{chip.value}</strong>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#0B2E22]/70 px-1 pt-0.5">
                        <span>
                          {copy.metrics.attemptsLabel}{' '}
                          <strong className="text-[#0B2E22]">
                            {attemptsUsed}/{maxAttempts}
                          </strong>
                        </span>
                        <div className="flex items-center gap-3">
                          {latestPractice && (
                            <span className="text-[#0B2E22]/80">
                              {copy.metrics.practiceScoreLabel}{' '}
                              <strong className="text-[#0B2E22]">{latestPractice.score}%</strong>
                            </span>
                          )}
                          {r.score > 0 && (
                            <span>
                              {copy.metrics.scoreLabel}{' '}
                              <strong className="text-[#0B2E22]">{r.score}%</strong>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                  {isLocked && latestPractice && (
                    <div className="text-xs text-[#0B2E22]/80 px-1">
                      {copy.metrics.practiceScoreLabel}{' '}
                      <strong className="text-[#0B2E22]">{latestPractice.score}%</strong>
                    </div>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-[#0B2E22]/10 space-y-2.5">
                  {round.id === 'round1_aptitude' ? (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          onClick={handleLaunchPYQSelector}
                          className="w-full min-h-[44px] bg-[#C6F432] hover:brightness-95 text-[#0B2E22] py-2 px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
                        >
                          <Building2 className="w-4 h-4 text-[#0B2E22] shrink-0" />
                          <span>{roundCopy.pyqArenaButton}</span>
                        </button>

                        <button
                          type="button"
                          data-testid="practice-round-round1_aptitude"
                          onClick={() => handleStartAptitude('practice')}
                          disabled={actionLoading}
                          className="w-full min-h-[44px] bg-[#FAFAF7] hover:bg-[#F1F4EF] text-[#0B2E22] border border-[#0B2E22]/20 py-2 px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <span>{copy.actions.practiceButton}</span>
                          <ArrowRight className="w-4 h-4 text-[#0B2E22]" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-xs font-medium pt-0.5 px-1">
                        <button
                          data-testid="official-round-round1_aptitude"
                          onClick={() => handleStartAptitude('official')}
                          disabled={actionLoading || isAttemptsExhausted}
                          className="text-[#0B2E22]/80 hover:text-[#0B2E22] hover:underline disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-semibold"
                        >
                          {isAttemptsExhausted
                            ? copy.metrics.attemptsExhaustedLabel
                            : r.passed
                            ? roundCopy.reviewDiagnosticButton
                            : attemptsUsed > 0
                            ? copy.actions.retryOfficialButton
                            : roundCopy.startDiagnosticButton}
                        </button>

                        <button
                          onClick={() => setShowHistoryModal(true)}
                          className="text-[#0B2E22] font-semibold hover:underline cursor-pointer"
                        >
                          {roundCopy.pastAttemptsButton}
                        </button>

                        {user?.role === 'admin' && (
                          <button
                            onClick={() => navigate('/admin')}
                            className="text-purple-700 hover:underline cursor-pointer"
                          >
                            {roundCopy.adminStudioButton}
                          </button>
                        )}
                      </div>
                    </div>
                  ) : round.id === 'round2_technical' ? (
                    <div className="space-y-2.5">
                      <div>
                        <label
                          htmlFor="round2-company-select"
                          className="block text-xs font-medium text-[#0B2E22]/75 mb-1"
                        >
                          {roundCopy.companySelectLabel}
                        </label>
                        <select
                          id="round2-company-select"
                          aria-label={roundCopy.companySelectAriaLabel}
                          value={companyId}
                          onChange={(e) => setCompanyId(e.target.value)}
                          disabled={actionLoading}
                          className="w-full min-h-[42px] px-3.5 py-2 bg-[#FAFAF7] border border-[#0B2E22]/15 rounded-xl text-xs font-semibold text-[#0B2E22] focus:outline-none focus:bg-white cursor-pointer"
                        >
                          <option value="">{roundCopy.companySelectPlaceholder}</option>
                          {listCompanyProfiles().map((comp) => (
                            <option key={comp.id} value={comp.id}>
                              {comp.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-testid="official-round-round2_technical"
                          onClick={handleStartTechnical}
                          disabled={isLocked || isAttemptsExhausted || !companyId || actionLoading}
                          className="w-full min-h-[44px] bg-[#0B2E22] hover:bg-black disabled:bg-[#E8EDE9] disabled:text-[#0B2E22]/45 disabled:cursor-not-allowed text-white py-2 px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                        >
                          {isLocked && <Lock className="w-3.5 h-3.5 shrink-0" />}
                          <span>
                            {isLocked
                              ? copy.actions.lockedOfficialButton
                              : isAttemptsExhausted
                              ? copy.metrics.attemptsExhaustedLabel
                              : r.sessionId && !r.passed
                              ? roundCopy.resumeButton
                              : attemptsUsed > 0 && !r.passed
                              ? roundCopy.retryButton
                              : roundCopy.startButton}
                          </span>
                        </button>

                        <button
                          type="button"
                          data-testid="practice-round-round2_technical"
                          onClick={handlePracticeTechnical}
                          disabled={actionLoading}
                          className="w-full min-h-[44px] bg-[#C6F432] hover:brightness-95 text-[#0B2E22] py-2 px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <span>{copy.actions.practiceButton}</span>
                          <ArrowRight className="w-4 h-4 text-[#0B2E22]" />
                        </button>
                      </div>

                      {!isLocked && !isAttemptsExhausted && !companyId && (
                        <p className="text-xs text-[#0B2E22]/60 text-center">
                          {roundCopy.selectCompanyPrompt}
                        </p>
                      )}

                      {!isLocked && r.sessionId && !r.passed && !isAttemptsExhausted && (
                        <button
                          onClick={handleSyncTechnical}
                          disabled={actionLoading}
                          className="w-full text-center text-xs font-semibold text-[#0B2E22] underline decoration-[#C6F432] decoration-2 pt-0.5 cursor-pointer"
                        >
                          {roundCopy.syncButton}
                        </button>
                      )}
                    </div>
                  ) : round.id === 'round3_gd' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-testid="official-round-round3_gd"
                        onClick={() => handleStartGD('official')}
                        disabled={isLocked || isAttemptsExhausted || actionLoading}
                        className="w-full min-h-[44px] bg-[#0B2E22] hover:bg-black disabled:bg-[#E8EDE9] disabled:text-[#0B2E22]/45 disabled:cursor-not-allowed text-white py-2 px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                      >
                        {isLocked && <Lock className="w-3.5 h-3.5 shrink-0" />}
                        <span>
                          {isLocked
                            ? copy.actions.lockedOfficialButton
                            : isAttemptsExhausted
                            ? copy.metrics.attemptsExhaustedLabel
                            : r.passed
                            ? roundCopy.reviewButton
                            : attemptsUsed > 0
                            ? copy.actions.retryOfficialButton
                            : roundCopy.enterButton}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="practice-round-round3_gd"
                        onClick={() => handleStartGD('practice')}
                        disabled={actionLoading}
                        className="w-full min-h-[44px] bg-[#C6F432] hover:brightness-95 text-[#0B2E22] py-2 px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <span>{copy.actions.practiceButton}</span>
                        <ArrowRight className="w-4 h-4 text-[#0B2E22]" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-testid="official-round-round4_resume"
                          onClick={() => handleStartResume('official')}
                          disabled={isLocked || isAttemptsExhausted || actionLoading}
                          className="w-full min-h-[44px] bg-[#0B2E22] hover:bg-black disabled:bg-[#E8EDE9] disabled:text-[#0B2E22]/45 disabled:cursor-not-allowed text-white py-2 px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                        >
                          {isLocked && <Lock className="w-3.5 h-3.5 shrink-0" />}
                          <span>
                            {isLocked
                              ? copy.actions.lockedOfficialButton
                              : isAttemptsExhausted
                              ? copy.metrics.attemptsExhaustedLabel
                              : r.sessionId && !r.passed
                              ? roundCopy.resumeButton
                              : attemptsUsed > 0 && !r.passed
                              ? copy.actions.retryOfficialButton
                              : roundCopy.startButton}
                          </span>
                        </button>

                        <button
                          type="button"
                          data-testid="practice-round-round4_resume"
                          onClick={() => handleStartResume('practice')}
                          disabled={actionLoading}
                          className="w-full min-h-[44px] bg-[#C6F432] hover:brightness-95 text-[#0B2E22] py-2 px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <span>{copy.actions.practiceButton}</span>
                          <ArrowRight className="w-4 h-4 text-[#0B2E22]" />
                        </button>
                      </div>

                      {!isLocked && r.sessionId && !r.passed && !isAttemptsExhausted && (
                        <button
                          onClick={handleSyncResume}
                          disabled={actionLoading}
                          className="w-full text-center text-xs font-semibold text-[#0B2E22] underline decoration-[#C6F432] decoration-2 pt-0.5 cursor-pointer"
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
        <div className="p-5 sm:p-6 rounded-[24px] bg-[#0B2E22] text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-[#C6F432]">
              {copy.finalBanner.eyebrow}
            </span>
            <h3 className="font-serif-headline text-2xl sm:text-3xl font-normal text-white">
              {copy.finalBanner.title}
            </h3>
            <p className="text-xs sm:text-sm text-white/75">
              {copy.finalBanner.description}
            </p>
          </div>

          <button
            onClick={handleViewFinalReport}
            className="min-h-[44px] bg-[#C6F432] hover:brightness-95 text-[#0B2E22] px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold shrink-0 flex items-center space-x-2 transition-transform hover:-translate-y-0.5 cursor-pointer"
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
