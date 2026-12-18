import React from 'react';
import { TopNav, type AppSection } from './components/TopNav';
import { selectMatchQuestions } from './engine/gameLogic';
import type {
  BankData,
  CommonExercisesData,
  GameConfig,
  PlayerProfile,
  Question,
  RoundHistoryEntry,
  StudyGuideData,
  SyllabusUnit,
} from './engine/types';
import { CommonExercisesScreen } from './screens/CommonExercisesScreen';
import { FormulasScreen } from './screens/FormulasScreen';
import { PlayScreen } from './screens/PlayScreen';
import { SetupScreen } from './screens/SetupScreen';
import { SummaryScreen } from './screens/SummaryScreen';
import { TheoryScreen } from './screens/TheoryScreen';

type Screen =
  | { kind: 'setup' }
  | { kind: 'play'; matchId: number; questions: Question[]; reusedCount: number }
  | {
      kind: 'summary';
      p1: PlayerProfile;
      p2: PlayerProfile;
      history: RoundHistoryEntry[];
    };

const DEFAULT_CONFIG: GameConfig = {
  p1Name: 'Jugador 1',
  p2Name: 'Jugador 2',
  selectedUnits: [3],
  questionCount: 10,
  mixMode: 'balanced',
  hintsPerPlayer: 3,
  timerEnabled: false,
  teoricaSeconds: 45,
  practicaSeconds: 120,
};

export const App: React.FC = () => {
  const [bank, setBank] = React.useState<BankData | null>(null);
  const [studyGuide, setStudyGuide] = React.useState<StudyGuideData | null>(null);
  const [commonExercises, setCommonExercises] =
    React.useState<CommonExercisesData | null>(null);
  const [studyError, setStudyError] = React.useState<string | null>(null);
  const [commonError, setCommonError] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [config, setConfig] = React.useState<GameConfig>(DEFAULT_CONFIG);
  const [usedIds, setUsedIds] = React.useState<Set<string>>(() => new Set());
  const [activeTab, setActiveTab] = React.useState<AppSection>('game');
  const [studyUnitFilter, setStudyUnitFilter] = React.useState<number | 'all'>('all');
  const [screen, setScreen] = React.useState<Screen>({ kind: 'setup' });
  const matchSeqRef = React.useRef(1);

  React.useEffect(() => {
    let active = true;
    fetch('./bank.json', { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} al cargar bank.json`);
        return res.json() as Promise<BankData>;
      })
      .then((data) => {
        if (!active) return;
        setBank(data);
        const availableUnits = Array.from(
          new Set(data.questions.map((q) => q.unidad))
        ).sort((a, b) => a - b);
        if (availableUnits.length > 0) {
          setConfig((prev) => ({
            ...prev,
            selectedUnits: availableUnits,
            questionCount: Math.min(10, data.questions.length),
          }));
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Error cargando el banco de preguntas.');
      });

    fetch('./study_guide.json', { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} al cargar study_guide.json`);
        return res.json() as Promise<StudyGuideData>;
      })
      .then((data) => {
        if (!active) return;
        setStudyGuide(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setStudyError(
          err instanceof Error ? err.message : 'No se pudo cargar la guía de estudio.'
        );
      });

    fetch('./common_exercises.json', { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} al cargar common_exercises.json`);
        return res.json() as Promise<CommonExercisesData>;
      })
      .then((data) => {
        if (!active) return;
        setCommonExercises(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setCommonError(
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar los ejercicios clásicos.'
        );
      });

    return () => {
      active = false;
    };
  }, []);

  const syllabusByNum = React.useMemo(() => {
    const map = new Map<number, SyllabusUnit>();
    if (!bank) return map;
    for (const u of bank.syllabus) {
      map.set(u.unidad, u);
    }
    return map;
  }, [bank]);

  const startMatch = (cfg: GameConfig, currentUsed: Set<string>) => {
    if (!bank) return;
    const { questions, reusedCount } = selectMatchQuestions(
      bank.questions,
      cfg,
      currentUsed
    );
    if (questions.length === 0) return;

    setConfig(cfg);
    matchSeqRef.current += 1;
    setScreen({
      kind: 'play',
      matchId: matchSeqRef.current,
      questions,
      reusedCount,
    });
  };

  const handlePracticeUnit = (unit: number) => {
    setConfig((prev) => ({
      ...prev,
      selectedUnits: [unit],
    }));
    setScreen({ kind: 'setup' });
    setActiveTab('game');
  };

  if (error) {
    return (
      <div className="app-shell">
        <div className="arena-card error-card">
          <h1>No se pudo cargar el banco de preguntas</h1>
          <p>{error}</p>
          <p>
            Asegurate de haber corrido <code>python scripts/verify_bank.py</code> para generar{' '}
            <code>web/public/bank.json</code>.
          </p>
        </div>
      </div>
    );
  }

  if (!bank) {
    return (
      <div className="app-shell">
        <div className="arena-card loading-card">Cargando banco de Física I...</div>
      </div>
    );
  }

  const showTopNav = !(activeTab === 'game' && screen.kind === 'play');

  const renderStudyFallback = () => (
    <div className="app-shell">
      <div className="arena-card error-card">
        <h1>Guía de estudio no disponible</h1>
        <p>{studyError ?? 'Cargando guía teórica y fórmulas...'}</p>
        <p>
          Ejecutá <code>python scripts/verify_bank.py</code> para compilar{' '}
          <code>web/public/study_guide.json</code>.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {showTopNav && <TopNav activeTab={activeTab} onSelectTab={setActiveTab} />}

      {activeTab === 'teoria' ? (
        studyGuide ? (
          <TheoryScreen
            syllabus={bank.syllabus}
            guides={studyGuide.units}
            unitFilter={studyUnitFilter}
            onUnitFilterChange={setStudyUnitFilter}
            onGoToFormulas={(unit) => {
              setStudyUnitFilter(unit);
              setActiveTab('formulas');
            }}
            onPracticeUnit={handlePracticeUnit}
          />
        ) : (
          renderStudyFallback()
        )
      ) : activeTab === 'formulas' ? (
        studyGuide ? (
          <FormulasScreen
            syllabus={bank.syllabus}
            guides={studyGuide.units}
            unitFilter={studyUnitFilter}
            onUnitFilterChange={setStudyUnitFilter}
            onGoToTheory={(unit) => {
              setStudyUnitFilter(unit);
              setActiveTab('teoria');
            }}
            onPracticeUnit={handlePracticeUnit}
          />
        ) : (
          renderStudyFallback()
        )
      ) : activeTab === 'frecuentes' ? (
        commonExercises ? (
          <CommonExercisesScreen
            syllabus={bank.syllabus}
            exercises={commonExercises.exercises}
            unitFilter={studyUnitFilter}
            onUnitFilterChange={setStudyUnitFilter}
            onGoToTheory={(unit) => {
              setStudyUnitFilter(unit);
              setActiveTab('teoria');
            }}
            onGoToFormulas={(unit) => {
              setStudyUnitFilter(unit);
              setActiveTab('formulas');
            }}
            onPracticeUnit={handlePracticeUnit}
          />
        ) : (
          <div className="app-shell">
            <div className="arena-card error-card">
              <h1>Ejercicios clásicos no disponibles</h1>
              <p>{commonError ?? 'Cargando ejercicios frecuentes...'}</p>
              <p>
                Ejecutá <code>python scripts/verify_bank.py</code> para compilar{' '}
                <code>web/public/common_exercises.json</code>.
              </p>
            </div>
          </div>
        )
      ) : screen.kind === 'setup' ? (
        <SetupScreen
          key={`${config.selectedUnits.join('-')}-${config.mixMode}`}
          syllabus={bank.syllabus}
          questions={bank.questions}
          initialConfig={config}
          usedCount={usedIds.size}
          onStartMatch={(cfg) => startMatch(cfg, usedIds)}
          onResetSessionHistory={() => setUsedIds(new Set())}
        />
      ) : screen.kind === 'play' ? (
        <PlayScreen
          key={screen.matchId}
          config={config}
          questions={screen.questions}
          syllabusByNum={syllabusByNum}
          reusedCount={screen.reusedCount}
          onFinishMatch={(finalP1, finalP2, history) => {
            const nextUsed = new Set(usedIds);
            for (const item of history) {
              nextUsed.add(item.question.id);
            }
            setUsedIds(nextUsed);
            setScreen({ kind: 'summary', p1: finalP1, p2: finalP2, history });
          }}
          onExitMatch={() => setScreen({ kind: 'setup' })}
        />
      ) : (
        <SummaryScreen
          p1={screen.p1}
          p2={screen.p2}
          history={screen.history}
          syllabusByNum={syllabusByNum}
          onRematch={() => startMatch(config, usedIds)}
          onBackToSetup={() => setScreen({ kind: 'setup' })}
        />
      )}
    </>
  );
};
