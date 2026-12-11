import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Header from './components/Header.jsx';
import ItineraryBoard from './components/ItineraryBoard.jsx';
import Toast from './components/Toast.jsx';
import Toolbar from './components/Toolbar.jsx';
import { useTripActions, useTripState } from './context/TripProvider.jsx';
import { getRecord } from './context/tripReducer.js';
import { setMockMode } from './services/api.js';
import { readPreference, writePreference } from './services/storage.js';
import {
  makeSampleTrip,
  makeSeedTrip,
  readFilters,
  writeFilters,
} from './utils/helpers.js';

// Code splitting: these two are downloaded only when first needed.
const ActivityDetailModal = lazy(() => import('./components/ActivityDetailModal.jsx'));
const ConflictModal = lazy(() => import('./components/ConflictModal.jsx'));

function Skeleton() {
  return (
    <div aria-busy="true" className="p-4">
      <p role="status" className="mb-3 text-sm">
        Loading your trip…
      </p>
      <div className="flex gap-3" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-96 w-72 animate-pulse rounded-lg bg-slate-300 dark:bg-slate-800"
          />
        ))}
      </div>
    </div>
  );
}

const loading = (text) => (
  <p
    role="status"
    className="fixed inset-x-0 top-4 z-20 mx-auto w-fit rounded bg-slate-900 px-4 py-2 text-white"
  >
    {text}
  </p>
);

function Bomb() {
  throw new Error('Test crash from the developer tools');
}

// Filters live in React state and are mirrored to the URL, in both directions.
function useUrlFilters() {
  const [filters, setFilters] = useState(() => readFilters(window.location.search));

  useEffect(() => {
    const onPopState = () => setFilters(readFilters(window.location.search));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const { pathname, search } = window.location;
    const next = writeFilters(search, filters);
    if (next === search) return;
    // Tag clicks get a history entry (Back works); typing does not.
    const tagsChanged = String(readFilters(search).tags) !== String(filters.tags);
    window.history[tagsChanged ? 'pushState' : 'replaceState'](null, '', pathname + next);
  }, [filters]);

  return [filters, setFilters];
}

function useShortcuts({ undo, redo, quickAdd }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      const key = event.key.toLowerCase();
      const mod = event.ctrlKey || event.metaKey;
      // Alt+N is a spare, because most browsers keep Ctrl/Cmd+N for a new window.
      const isNew =
        key === 'n' ? mod || event.altKey : event.altKey && event.code === 'KeyN';
      if (!isNew && !(mod && (key === 'z' || key === 'y'))) return;
      // Leave typing fields and open dialogs alone.
      const typing = event.target.closest?.(
        'input, textarea, select, [contenteditable="true"]',
      );
      if (typing || document.querySelector('[aria-modal="true"]')) return;
      event.preventDefault();
      if (isNew) quickAdd();
      else if (key === 'y' || event.shiftKey) redo();
      else undo();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, quickAdd]);
}

export default function App() {
  const { data, conflict, toast, announcement } = useTripState();
  const actions = useTripActions();
  const [filters, setFilters] = useUrlFilters();
  const [theme, setTheme] = useState(() => readPreference('theme', 'light'));
  const [currency, setCurrency] = useState(() => readPreference('currency', 'EGP'));
  const [mockMode, setMode] = useState('ok');
  const [modal, setModal] = useState(null); // { mode, cardId?, dayId? }
  const [confirm, setConfirm] = useState(null);
  const [crash, setCrash] = useState(false);

  // Lets the stable callbacks below read current data without being re-created.
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    writePreference('theme', theme);
  }, [theme]);

  useEffect(() => {
    writePreference('currency', currency);
  }, [currency]);

  useEffect(() => {
    setMockMode(mockMode);
  }, [mockMode]);

  // The 409 mode only fires once, so show "Normal" again.
  if (conflict && mockMode === '409') setMode('ok');

  const onView = useCallback((cardId) => setModal({ mode: 'view', cardId }), []);
  const onEdit = useCallback((cardId) => setModal({ mode: 'edit', cardId }), []);
  const onAdd = useCallback((dayId) => setModal({ mode: 'new', dayId }), []);

  const quickAdd = useCallback(() => {
    const first = dataRef.current?.days.find((day) => !day.archived);
    if (first) setModal({ mode: 'new', dayId: first.id });
  }, []);

  const { deleteCard, setArchived, replaceTrip } = actions;

  const onDelete = useCallback(
    (cardId) => {
      const { title } = getRecord(dataRef.current, `card:${cardId}`);
      setConfirm({
        title: 'Delete activity?',
        message: `"${title}" will be removed. You can undo this.`,
        confirmLabel: 'Delete',
        run: () => deleteCard(cardId),
      });
    },
    [deleteCard],
  );

  const onArchive = useCallback(
    (dayId) => {
      const { title } = getRecord(dataRef.current, `day:${dayId}`);
      setConfirm({
        title: 'Archive day?',
        message: `"${title}" and its activities will be hidden. You can restore it.`,
        confirmLabel: 'Archive',
        run: () => setArchived(dayId, true),
      });
    },
    [setArchived],
  );

  const askReplace = (title, makeTrip) =>
    setConfirm({
      title,
      message: 'This replaces your current trip and clears the undo history.',
      confirmLabel: 'Replace trip',
      run: () => replaceTrip(makeTrip()),
    });

  useShortcuts({ undo: actions.undo, redo: actions.redo, quickAdd });

  if (!data) return <Skeleton />;

  const modalCard = modal?.cardId ? getRecord(data, `card:${modal.cardId}`) : null;

  const saveActivity = (values, dayId) => {
    if (modalCard) actions.editCard(modalCard.id, values);
    else actions.addCard(dayId, values);
    setModal(null);
  };

  return (
    <>
      <Header
        currency={currency}
        onCurrency={setCurrency}
        theme={theme}
        onTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      />
      <main>
        <Toolbar
          filters={filters}
          onFilters={setFilters}
          mockMode={mockMode}
          onMockMode={setMode}
          onSeed={() => askReplace('Load 520 sample activities?', makeSeedTrip)}
          onReset={() => askReplace('Reset to the sample trip?', makeSampleTrip)}
          onCrash={() => setCrash(true)}
          onQuickAdd={quickAdd}
        />
        <ErrorBoundary onReset={() => setCrash(false)}>
          {crash && <Bomb />}
          <ItineraryBoard
            filters={filters}
            currency={currency}
            onView={onView}
            onEdit={onEdit}
            onAdd={onAdd}
            onDelete={onDelete}
            onArchive={onArchive}
          />
        </ErrorBoundary>
      </main>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {modal && (modal.mode === 'new' || modalCard) && (
        <Suspense fallback={loading('Loading activity editor…')}>
          <ActivityDetailModal
            mode={modal.mode}
            card={modalCard}
            dayId={modal.dayId}
            days={data.days.filter((day) => !day.archived)}
            currency={currency}
            onSave={saveActivity}
            onClose={() => setModal(null)}
          />
        </Suspense>
      )}
      {conflict && (
        <Suspense fallback={loading('Loading conflict details…')}>
          <ConflictModal
            local={getRecord(data, conflict.key)}
            server={conflict.server}
            days={data.days}
            onKeepMine={() => actions.resolveConflict(true)}
            onUseServer={() => actions.resolveConflict(false)}
          />
        </Suspense>
      )}
      {confirm && (
        <ConfirmDialog
          {...confirm}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            confirm.run();
            setConfirm(null);
          }}
        />
      )}
      <Toast message={toast} onClose={actions.clearToast} />
    </>
  );
}
