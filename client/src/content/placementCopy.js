/**
 * Centralized UI copy for Placement Drive, Round 2 Technical Interview,
 * and Round 1 Company-Wise Aptitude screens.
 *
 * Rules:
 * - Strictly organized into three top-level sections: placementDrive, technicalRound, aptitude.
 * - All UI copy is English except intentional short Hinglish lines inside `helper` (< 10 entries).
 */

export const PLACEMENT_COPY = {
  placementDrive: {
    loading: 'Loading AI Placement Drive...',
    backToOverview: '← Back to Placement Arena Overview',
    header: {
      title: 'AI Placement Drive',
      completedBadge: 'Drive Completed',
      subtitle: 'Prepare for all 4 placement rounds.',
      progressSuffix: 'of 4 rounds completed',
      targetRoleLabel: 'Target Role:',
      roleSelectAriaLabel: 'Select Target Engineering Role',
      customRoleOption: 'Other — enter custom role',
      customRolePlaceholder: 'Enter your target job role',
      applyButton: 'Apply',
      applyTitle: 'Apply custom role',
      cancelButton: 'Cancel',
      cancelTitle: 'Cancel custom role',
      customBadgePrefix: 'Custom:',
      resetButton: 'Reset Drive',
      resetTitle: 'Reset drive and start over',
      scorecardButton: 'Scorecard',
    },
    validation: {
      roleRequired: 'Please enter a role title.',
      roleMaxLength: 'Maximum 100 characters allowed.',
    },
    dialogs: {
      confirmReset:
        'Are you sure you want to start a new Placement Drive? This will reset your current round progress.',
      resetFailed: 'Failed to reset drive. Please try again.',
      startAptitudeFailed: 'Could not start Aptitude test.',
      startPyqFailed: 'Could not start Company PYQ test.',
      startTechnicalFailed: 'Could not start Technical Interview.',
      syncTechnicalFailed: 'Could not sync Technical round.',
      startGdFailed: 'Could not start Group Discussion.',
      startResumeFailed: 'Could not start Resume Interview. Ensure you have uploaded a resume.',
      syncResumeFailed: 'Could not sync Resume round.',
      finalReportFailed: 'Failed to generate final report.',
    },
    statusBadges: {
      cleared: 'Cleared',
      available: 'Available',
      locked: 'Locked',
    },
    metrics: {
      attemptsLabel: 'Attempts:',
      scoreLabel: 'Score:',
      cutoffLabel: 'Cutoff:',
      evaluatedScoreLabel: 'Evaluated Score:',
      finalScoreLabel: 'Final Score:',
    },
    round1: {
      label: 'Round 1',
      title: 'Aptitude Test',
      description: 'Timed MCQs and company-wise verified PYQs.',
      pyqArenaButton: 'Company-Wise PYQ Arena',
      reviewDiagnosticButton: 'Review Diagnostic Test',
      startDiagnosticButton: 'Diagnostic Test (15 Qs)',
      pastAttemptsButton: 'Past Attempts',
      adminStudioButton: 'Admin Studio',
    },
    round2: {
      label: 'Round 2',
      title: 'Technical Interview',
      description: 'AI-powered technical questions.',
      lockedHint: 'Pass Round 1 Aptitude Test to unlock.',
      lockedButton: 'Pass Round 1 to Unlock',
      companySelectLabel: 'Company Pattern:',
      companySelectAriaLabel: 'Select Company for Technical Round',
      companySelectPlaceholder: 'Choose a company',
      selectCompanyPrompt: 'Select a company to continue',
      resumeButton: 'Resume Round 2',
      startButton: 'Start Round 2',
      syncButton: 'Sync & Verify Session Score',
    },
    round3: {
      label: 'Round 3',
      title: 'Group Discussion',
      description: 'AI-moderated discussion practice.',
      lockedHint: 'Pass Round 2 Technical Interview to unlock.',
      lockedButton: 'Pass Round 2 to Unlock',
      reviewButton: 'Review GD Simulation',
      enterButton: 'Enter GD Simulation',
    },
    round4: {
      label: 'Round 4',
      title: 'Project & Resume Round',
      description: 'Practice questions based on your projects and resume',
      lockedHint: 'Pass Round 3 Group Discussion to unlock.',
      lockedButton: 'Pass Round 3 to Unlock',
      resumeButton: 'Resume Final Interview',
      startButton: 'Start Resume Interview',
      syncButton: 'Sync & Finalize Report',
    },
    finalBanner: {
      eyebrow: 'Assessment Complete',
      title: 'Placement Performance Scorecard Ready',
      description: 'Review your 4-round scores, AI breakdown, and hiring readiness index.',
      openScorecardButton: 'Open Scorecard',
    },
  },

  technicalRound: {
    // Only intentional Hinglish helper lines belong under `helper` (max < 10 entries)
    helper: {
      emptyTitle: 'Questions generate nahi hue',
      genericCompanyNote: 'Company select karoge to questions us company ke pattern ke hisaab se honge.',
    },
    emptyFallbackMessage: 'Technical problems could not be loaded right now. Please retry.',
    retryButton: 'Retry',
    backToDriveButton: 'Back to Placement Drive',
    dialogs: {
      unsavedChangesConfirm:
        'You have unsaved code or answer edits. Are you sure you want to leave this round?',
    },
    validation: {
      emptyCode: 'Please write your solution before submitting.',
      emptyAnswer: 'Please write your answer before submitting.',
      submitFailed: 'Submission failed. Please check your connection and try again.',
    },
    topBar: {
      backButton: 'Drive',
      title: 'Technical Round',
      targetRoleLabel: 'Target Role:',
    },
    problemPanel: {
      mobileTogglePrefix: 'Problem Details:',
      codingBadge: 'Coding',
      conceptBadge: 'Concept',
      constraintsHeading: 'Constraints',
      examplesHeading: 'Examples',
      exampleLabel: 'Example',
    },
    editorPanel: {
      languageLabel: 'Language:',
      conceptHeader: 'Written Conceptual Explanation',
      conceptPlaceholder:
        'Explain your technical reasoning clearly with concrete mechanisms, edge cases, and examples...',
      evaluatingButton: 'Evaluating...',
      resubmitButton: 'Resubmit Solution',
      submitButton: 'Submit Solution',
    },
    resultCard: {
      aiEstimateLabel: 'AI estimate',
      aiUnavailablePending: 'AI unavailable, result pending',
      strongPassBadge: 'Strong Pass',
      needsImprovementBadge: 'Needs Improvement',
      subscores: {
        correctness: 'Correctness',
        complexity: 'Complexity',
        clarity: 'Clarity',
        communication: 'Communication',
      },
      strengthsHeading: 'Strengths',
      weaknessesHeading: 'Areas to Improve',
      tipLabel: 'Tip:',
      nextProblemButton: 'Next problem',
      finishRoundButton: 'Finish round',
    },
    progressStrip: {
      done: 'done',
      current: 'current',
      pending: 'pending',
      finishRoundButton: 'Finish round',
    },
    summary: {
      eyebrow: 'Technical Round Summary',
      headingSuffix: 'Technical Assessment',
      targetRoleLabel: 'Target Role:',
      passedBadge: 'Passed',
      notClearedBadge: 'Not Cleared',
      averageScoreLabel: 'Average Score (AI estimate)',
      codingSubmittedLabel: 'Coding Submitted',
      totalCompletedLabel: 'Total Completed',
      gdUnlockedTitle: 'Group Discussion unlocked',
      gdUnlockedDescription:
        'You cleared the Technical Round cutoff. Proceed to Round 3 in your Placement Drive.',
      reviewProblemsButton: 'Review Problems',
      returnToDriveButton: 'Return to Placement Drive',
    },
  },

  aptitude: {
    banner: {
      eyebrow: 'Recruitment Assessment Engine',
      subtitleBadge: 'Campus Placement Aptitude Arena',
      heading: 'Company-Wise Aptitude Assessment Module',
      description:
        'Practice authenticated previous-year aptitude papers and realistic simulations modeled after official hiring patterns of TCS, Infosys, Accenture, Wipro, Capgemini, Cognizant, HCLTech, Tech Mahindra, and Deloitte.',
      analyticsButton: 'Analytics',
      attemptHistoryButton: 'Attempt History',
      adminStudioButton: 'Admin Studio',
    },
    tabs: {
      companyPrep: '1. Company-Wise Preparation',
      companiesBadge: '9 Companies + Custom',
      topicPractice: '2. Topic-Wise Practice',
      subtopicsBadge: '72 Subtopics',
      analytics: '3. Performance Analytics',
    },
    grid: {
      heading: 'Target Campus Hiring Assessments',
      subheading:
        'Choose a company to view verified exam patterns, practice quick drills, or launch a full timed mock test.',
      configureOtherButton: 'Configure Other Company',
      verifiedBadge: 'Verified Pattern',
      simulationBadge: 'Practice Simulation',
      durationLabel: 'Duration',
      cutoffLabel: 'Cutoff',
      questionsLabel: 'Questions',
      difficultyMixLabel: 'Difficulty Mix:',
      practiceButton: 'Practice (10 Qs)',
      fullMockPrefix: 'Full Mock',
      viewPatternButton: 'View Exam Pattern & Syllabus',
      customSetupButton: 'Custom Setup',
    },
    otherCompanyCard: {
      title: '10. Other Tech Companies',
      subtitle: 'Configurable Question-Bank Management',
      description:
        'Targeting Amazon, Cisco, Oracle, or Mindtree? Configure a custom simulated placement test with tailored timers, questions, and section weightages.',
      button: 'Configure Custom Assessment',
    },
    customModal: {
      titlePrefix: 'Configure Test for',
      closeLabel: '✕',
      targetCategoryLabel: 'Target Category',
      difficultyLevelLabel: 'Difficulty Level',
      questionsLabel: 'Questions',
      negativeMarkLabel: 'Negative Mark',
      cancelButton: 'Cancel',
      launchButton: 'Launch Test',
      topicOptions: {
        all: 'All Comprehensive Topics',
        quant: 'Quantitative Aptitude',
        logical: 'Logical Reasoning',
        verbal: 'Verbal Ability',
        pseudocode: 'Pseudocode',
        programming: 'Programming',
      },
      difficultyOptions: {
        all: 'All Levels',
        easy: 'Easy',
        medium: 'Medium',
        hard: 'Hard',
      },
      questionCountSuffix: 'Qs',
      negativeMarkOptions: {
        none: '0 (None)',
        quarter: '-0.25',
        third: '-0.33',
      },
    },
  },
};

export default PLACEMENT_COPY;

