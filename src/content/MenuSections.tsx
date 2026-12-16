import { imageProps, type ContentItem } from './model';
import { useEditableFields } from './site-context';
import './menu-sections.css';

function MenuItemPhoto({ item }: { item: ContentItem }) {
  return item.image ? <img className="print-menu-photo" {...imageProps(item)} loading="lazy" /> : null;
}

function MenuPrice({ price }: { price?: string }) {
  return price ? <span className="print-menu-price">{price}</span> : null;
}

export function MenuRows({ items }: { items: ContentItem[] }) {
  if (!items.length) return null;
  return <div className="print-menu">
    <ul className="print-menu-list print-menu-dishes" role="list">
      {items.map((item) => (
        <li key={item.id}>
          <MenuItemPhoto item={item} />
          <div className="print-menu-item">
            <div className="print-menu-item-heading"><strong>{item.name}</strong><MenuPrice price={item.price} /></div>
            {item.description && <p>{item.description}</p>}
            {(item.badge || item.calories) && <p className="print-menu-meta">{[item.badge, item.calories].filter(Boolean).join(' · ')}</p>}
          </div>
        </li>
      ))}
    </ul>
  </div>;
}

function DrinkGroup({ title, note, drinks }: { title: string; note?: string; drinks: ContentItem[] }) {
  if (!drinks.length) return null;
  return <div className="print-menu-drink-group">
    {title && <h4>{title}</h4>}
    {note && <p className="print-menu-note">{note}</p>}
    <ul className="print-menu-list print-menu-drink-list" role="list">
      {drinks.map((drink) => (
        <li key={drink.id}>
          <MenuItemPhoto item={drink} />
          <div className="print-menu-item">
            <div className="print-menu-item-heading"><strong>{drink.name}</strong><MenuPrice price={drink.price} /></div>
            {drink.description && <p>{drink.description}</p>}
          </div>
        </li>
      ))}
    </ul>
  </div>;
}

function CurryExtras() {
  const { text, items, appearance } = useEditableFields();
  const sauces = items('sauces');
  const sodas = items('sodas');
  const teas = items('teas');
  const lassis = items('lassis');
  const saucesPanel = sauces.length > 0 && <div className="print-menu-panel print-menu-sauces">
    <header className="print-menu-heading">
      {text('chutneys') && <p className="print-menu-label">{text('chutneys')}</p>}
      <h3>{text('fresh-sauces-chutneys')}</h3>
    </header>
    <ul className="print-menu-list print-menu-sauce-list" role="list">
      {sauces.map((sauce) => (
        <li key={sauce.id} data-included={sauce.included || undefined}>
          <MenuItemPhoto item={sauce} />
          <div className="print-menu-item">
            <div className="print-menu-item-heading"><strong>{sauce.name}</strong><MenuPrice price={sauce.price} /></div>
            {sauce.description && <p>{sauce.description}</p>}
          </div>
        </li>
      ))}
    </ul>
  </div>;
  const drinksPanel = (sodas.length > 0 || teas.length > 0 || lassis.length > 0) && <div className="print-menu-panel print-menu-drinks">
    <header className="print-menu-heading">
      {text('individual-drinks') && <p className="print-menu-label">{text('individual-drinks')}</p>}
      <h3>{text('chilled-drinks-amp-lassis')}</h3>
    </header>
    <DrinkGroup title={text('chilled-sodas-med-2-99-lrg-3-25')} note={text('each-soda-served-crisp-and-chilled-over-ice')} drinks={sodas} />
    <DrinkGroup title={text('fresh-brewed-teas-amp-craft-drinks')} drinks={teas} />
    <DrinkGroup title={text('house-specialty-lassis')} drinks={lassis} />
  </div>;

  if (!saucesPanel && !drinksPanel) return null;
  return <div className="print-menu print-menu-extras">
    {appearance.extrasOrder === 'drinks-first' ? <>{drinksPanel}{saucesPanel}</> : <>{saucesPanel}{drinksPanel}</>}
  </div>;
}

export function CurryBowlsMenu() {
  const { text, media, items, appearance } = useEditableFields();
  const banner = media('hero-banner-indian-curry-bowls');
  const breadAndRice = media('rice-and-tandoor-bread');
  const bowls = items('dishes');
  return <section className="section-pad print-menu print-menu-curry" id="menu">
    <header className="print-menu-curry-heading">
      <p className="print-menu-label">{text('with-fresh-tandoori-bread-amp-white-basmati-rice')}</p>
      <h2>{text('indian-curry')} <i>{text('bowls')}</i></h2>
      <p>{text('choose-your-favorite-indian-curry-bowl-served-comple')}</p>
      <p className="print-menu-meta">{text('all-bowls')} <MenuPrice price={text('12-99')} /></p>
    </header>
    {banner.src && <img className="print-menu-curry-banner" {...banner} loading="lazy" />}
    {bowls.length > 0 && <div>
      <header className="print-menu-heading">
        {text('indian-curry-bowls') && <p className="print-menu-label">{text('indian-curry-bowls')}</p>}
        <h3>{text('6-classic-indian-curry-bowls')}</h3>
        <p>{text('includes-tandoori-bread-white-basmati-rice')}</p>
        {text('all-bowls-12-99') && <p className="print-menu-meta">{text('all-bowls-12-99')}</p>}
      </header>
      <MenuRows items={bowls} />
    </div>}
    <div className="print-menu-bread" data-placement={appearance.placement} data-has-photo={!!breadAndRice.src}>
      {breadAndRice.src && <img {...breadAndRice} loading="lazy" />}
      <div>
        <p className="print-menu-label">{text('all-bowls-come-with')}</p>
        <h3>{text('fresh-tandoori-bread-white-basmati-rice')}</h3>
        <p>{text('every-signature-indian-curry-bowl-is-served-complete')}</p>
        <dl>
          <div>
            <dt>{text('fresh-tandoori-bread')}</dt>
            <dd>{text('baked-fresh-in-clay-tandoor-oven')}</dd>
          </div>
          <div>
            <dt>{text('white-basmati-rice')}</dt>
            <dd>{text('slow-steamed-aromatic')}</dd>
          </div>
        </dl>
      </div>
    </div>
    <CurryExtras />
  </section>;
}

export function CrispyChickenMenu() {
  const { text, media, items, category, appearance } = useEditableFields();
  const photo = media('hero-banner-crazy-crispy-chicken');
  const inclusions = items('combo-inclusions').filter((item) => item.name.trim());
  const combos = items('dishes');
  const flavors = items('flavors');
  return (
    <section className="menu-block print-menu print-menu-chicken" id={category.anchor || 'crispy-chicken-combos'}>
      <header className="print-menu-feature" data-placement={appearance.placement} data-has-photo={!!photo.src}>
        <div className="print-menu-feature-copy">
          {text('extra-crunchy-extra-bold') && <p className="print-menu-label">{text('extra-crunchy-extra-bold')}</p>}
          <h2>{text('crazy-crispy-chicken-combos')}</h2>
          {text('every-combo-includes-golden-crispy-chicken-tossed-in') && <p>{text('every-combo-includes-golden-crispy-chicken-tossed-in')}</p>}
        </div>
        {photo.src && <img {...photo} loading="lazy" />}
      </header>

      {inclusions.length > 0 && <div className="print-menu-included">
        <p className="print-menu-label">{text('every-combo-includes')}</p>
        <ul>{inclusions.map((item) => <li key={item.id}>{item.name}</li>)}</ul>
      </div>}

      {combos.length > 0 && <ul className="print-menu-list print-menu-combos" role="list">
        {combos.map((combo) => (
          <li key={combo.id}>
            <MenuItemPhoto item={combo} />
            <div className="print-menu-item">
              {combo.badge && <p className="print-menu-meta">{combo.badge}</p>}
              <div className="print-menu-item-heading"><h3>{combo.name}</h3><MenuPrice price={combo.price} /></div>
              {combo.description && <p>{combo.description}</p>}
              {!!combo.includes?.some((item) => item.trim()) && (
                <ul className="print-menu-combo-details" role="list">
                  {combo.includes.filter((item) => item.trim()).map((item, index) => <li key={index}>{item}</li>)}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ul>}

      {flavors.length > 0 && <div className="print-menu-panel print-menu-flavors">
        <header className="print-menu-heading">
          {text('choose-your-flavor') && <p className="print-menu-label">{text('choose-your-flavor')}</p>}
          <h3>{text('4-signature-tossed-flavors')}</h3>
          {text('every-combo-comes-tossed-in-your-choice-of-our-scrat') && <p className="print-menu-note">{text('every-combo-comes-tossed-in-your-choice-of-our-scrat')}</p>}
        </header>
        <ul className="print-menu-list print-menu-flavor-list" role="list">
          {flavors.map((flavor) => (
            <li key={flavor.id}>
              <MenuItemPhoto item={flavor} />
              <div className="print-menu-item">
                <h4>{flavor.name}</h4>
                {flavor.description && <p>{flavor.description}</p>}
                {flavor.tag && <p className="print-menu-meta">{flavor.tag}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>}
    </section>
  );
}
