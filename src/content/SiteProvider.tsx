import type { ReactNode } from 'react';
import type { EditableFields, SiteData } from './model';
import { FieldsContext, RootFieldsContext, SiteContext } from './site-context';

export function SiteProvider({ data, preview = false, children }: { data: SiteData; preview?: boolean; children: ReactNode }) {
  return <SiteContext.Provider value={{ data, preview }}>{children}</SiteContext.Provider>;
}

export function FieldsProvider({ fields, root, children }: { fields: EditableFields; root?: boolean; children: ReactNode }) {
  const element = <FieldsContext.Provider value={fields}>{children}</FieldsContext.Provider>;
  if (root) return <RootFieldsContext.Provider value={fields}>{element}</RootFieldsContext.Provider>;
  return element;
}
