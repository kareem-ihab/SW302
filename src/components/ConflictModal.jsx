import { Dialog } from './ConfirmDialog.jsx';

export default function ConflictModal({ local, server, days, onKeepMine, onUseServer }) {
  const dayName = (id) => days.find((day) => day.id === id)?.title ?? '—';
  const isCard = 'duration' in server;
  const fields = isCard
    ? [
        ['Title', (item) => item.title],
        ['Cost (L.E.)', (item) => item.cost],
        ['Duration (min)', (item) => item.duration],
        ['Day', (item) => dayName(item.dayId)],
        ['Notes', (item) => item.notes],
        ['Tags', (item) => item.tags.join(', ')],
      ]
    : [
        ['Title', (item) => item.title],
        ['Archived', (item) => (item.archived ? 'Yes' : 'No')],
      ];

  // Escape keeps the local draft (nothing the user typed is lost).
  return (
    <Dialog title="Sync conflict" onClose={onKeepMine}>
      <p className="mb-3 text-sm">
        The server has a different version of this item. Highlighted rows differ.
      </p>
      <table className="mb-4 w-full text-left text-sm">
        <thead>
          <tr>
            <th scope="col">Field</th>
            <th scope="col">My version</th>
            <th scope="col">Server version</th>
          </tr>
        </thead>
        <tbody>
          {fields.map(([label, read]) => {
            const mine = local ? String(read(local)) : '(deleted)';
            const theirs = String(read(server));
            const differs = mine !== theirs;
            return (
              <tr
                key={label}
                className={differs ? 'bg-amber-100 font-semibold dark:bg-amber-950' : ''}
              >
                <th scope="row" className="py-1 pr-2">
                  {label}
                  {differs && <span className="sr-only"> (different)</span>}
                </th>
                <td className="pr-2">{mine}</td>
                <td>{theirs}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-primary" onClick={onKeepMine}>
          Keep My Version
        </button>
        <button type="button" className="btn" onClick={onUseServer}>
          Use Server Version
        </button>
      </div>
    </Dialog>
  );
}
