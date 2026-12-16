import { createContext, useContext, type CSSProperties } from 'react';
import { defaultFields, imageProps, type Appearance, type EditableFields, type SiteData } from './model';

export const SiteContext = createContext<{ data: SiteData; preview: boolean } | null>(null);
export const FieldsContext = createContext<EditableFields | null>(null);
export const RootFieldsContext = createContext<EditableFields | null>(null);
const fallback = defaultFields('site');

export function useEditableFields() {
  const fields = useContext(FieldsContext) ?? fallback;
  return {
    text: (key: string) => fields.copy?.[key] ?? '',
    media: (key: string) => imageProps(fields.images?.[key]),
    items: (key: string) => (fields.lists?.[key] ?? []).filter((item) => !item.hidden),
    category: fields.category,
    appearance: fields.appearance,
  };
}

export function useSiteText() {
  const fields = useContext(RootFieldsContext) ?? fallback;
  return (key: string) => fields.copy?.[key] ?? '';
}

export function useSiteData() {
  return useContext(SiteContext)?.data;
}

export function useSitePreview() {
  return !!useContext(SiteContext)?.preview;
}

export function themeStyle(appearance: Appearance = {}) {
  return {
    '--site-background': appearance.background || undefined,
    '--site-foreground': appearance.foreground || undefined,
    '--site-navigation': appearance.navigation || undefined,
    '--site-navigation-text': appearance.navigationText || undefined,
    '--site-footer': appearance.footer || undefined,
    '--site-footer-text': appearance.footerText || undefined,
    '--site-accent': appearance.accent || undefined,
    '--site-button-text': appearance.buttonText || undefined,
  } as CSSProperties;
}
