import type { CSSProperties, ReactNode } from 'react';
import { OriginalLayout, OriginalSection } from '../App';
import { categoryAnchor, defaultFields, definitions, optionalUrl, type BlockData, type EditableFields } from './model';
import { FieldsProvider } from './SiteProvider';
import { useEditableFields, useSiteData, useSitePreview } from './site-context';

function mergeFields(type: string, fields: EditableFields): EditableFields {
  const initial = defaultFields(type);
  const copy = { ...initial.copy, ...fields.copy };
  for (const [key, field] of Object.entries(definitions[type].copy)) {
    if (field.kind === 'link' && !optionalUrl.safeParse(copy[key]).success) copy[key] = '';
  }
  return {
    ...initial, ...fields, copy,
    images: { ...initial.images, ...fields.images },
    lists: { ...initial.lists, ...fields.lists },
    appearance: { ...initial.appearance, ...fields.appearance },
    category: { ...initial.category, ...fields.category },
  };
}

export function SiteLayout({ fields, children }: { fields: EditableFields; children: ReactNode }) {
  return <FieldsProvider root fields={mergeFields('site', fields)}><OriginalLayout>{children}</OriginalLayout></FieldsProvider>;
}

export function SiteBlock({ type, id, fields, children }: { type: string; id: string; fields: EditableFields; children?: ReactNode }) {
  const preview = useSitePreview();
  fields = mergeFields(type, fields);
  if (!fields.visible) return preview ? <div className="managed-hidden-note">{definitions[type].title} is hidden</div> : null;
  if (type === 'custom-category') fields.category.anchor = categoryAnchor({ type, props: { ...fields, id } });
  const appearance = fields.appearance;
  const style = {
    '--block-background': appearance.background || undefined,
    '--block-foreground': appearance.foreground || undefined,
    '--block-accent': appearance.accent || undefined,
    '--block-sauces-background': appearance.saucesBackground || undefined,
    '--block-drinks-background': appearance.drinksBackground || undefined,
    '--block-flavors-background': appearance.flavorsBackground || undefined,
  } as CSSProperties;
  return (
    <div className="managed-section" data-block={type} data-placement={appearance.placement} data-alignment={appearance.alignment} style={style}>
      <FieldsProvider fields={fields}>
        {type === 'menu' ? <MenuSection>{children}</MenuSection> : type === 'photo-section' ? <PhotoSection /> : <OriginalSection type={type} />}
      </FieldsProvider>
    </div>
  );
}

function MenuSection({ children }: { children: ReactNode }) {
  const data = useSiteData();
  const menu = data?.root.props.sections.find((entry) => entry.type === 'menu' && entry.props.visible);
  const categories = (menu?.props.entries ?? []).filter((entry) => entry.props.visible && entry.props.category.label);
  const curry = data?.root.props.sections.find((entry) => entry.type === 'curry-bowls' && entry.props.visible);
  return (
    <section className="menu-section section-pad" id={curry ? undefined : 'menu'}>
      <nav className="category-bar" aria-label="Menu categories">
        {curry && <a className="active" href="#menu">{curry.props.category.label || 'INDIAN CURRY BOWLS'}</a>}
        {categories.map((entry) => <a key={entry.props.id} href={'#' + categoryAnchor(entry)}>{entry.props.category.label}</a>)}
      </nav>
      {children}
    </section>
  );
}

function PhotoSection() {
  const { text, media } = useEditableFields();
  const photo = media('photo');
  return (
    <section className="section-pad managed-photo-section" data-has-image={!!photo.src}>
      {photo.src && <img {...photo} loading="lazy" />}
      <div>
        <h2>{text('heading')}</h2>
        <p>{text('body')}</p>
        {text('action') && text('link') && <a className="button" href={text('link')}>{text('action')}</a>}
      </div>
    </section>
  );
}

export function PublishedBlock({ block }: { block: BlockData }) {
  return <SiteBlock type={block.type} id={block.props.id} fields={block.props}>
    {block.props.entries?.map((child) => <PublishedBlock key={child.props.id} block={child} />)}
  </SiteBlock>;
}
