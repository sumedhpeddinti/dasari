import { useId, useState, type ReactNode } from 'react';

const groups: Record<string, string> = {
  lists: 'Items & links',
  images: 'Images',
  copy: 'Text & links',
  appearance: 'Style',
};

export function Inspector({ fields, children, isLoading, selection }: {
  fields: Partial<Record<string, ReactNode>>;
  children: ReactNode;
  isLoading: boolean;
  selection: string;
}) {
  const id = useId();
  const [selected, setSelected] = useState({ selection, field: '' });
  const available = Object.keys(groups).filter((key) => fields[key] != null);
  const active = selected.selection === selection && available.includes(selected.field) ? selected.field : available[0];
  if (isLoading || !active) return <>{children}</>;
  return (
    <div className="admin-inspector">
      <div className="admin-inspector-top">{fields.visible}{fields.category}</div>
      <div className="admin-inspector-tabs" role="group" aria-label="Section editing controls">
        {available.map((field) => (
          <button type="button" key={field} aria-pressed={field === active} aria-controls={id}
            onClick={() => setSelected({ selection, field })}>{groups[field]}</button>
        ))}
      </div>
      <div id={id} className="admin-inspector-field">{fields[active]}</div>
    </div>
  );
}
