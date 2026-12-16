import { imageProps, type ContentItem } from './model';
import { useEditableFields } from './site-context';
import './menu-sections.css';

function MenuItemPhoto({ item }: { item: ContentItem }) {
  return item.image ? <img className="print-menu-photo" {...imageProps(item)} loading="lazy" /> : null;
}

function MenuPrice({ price }: { price?: string }) {
  return price ? <span className="print-menu-price">{price}</span> : null;
}

function DrinkGroup({ title, note, drinks }: { title: string; note?: string; drinks: ContentItem[] }) {
  if (!drinks.length) return null;
  return <div className="print-menu-drink-group">
    {title && <h4>{title}</h4>}
    {note && <p className="print-menu-note">{note}</p>}
    <ul className="print-menu-drink-list">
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

export function CurryExtras() {
  const { text, items, appearance } = useEditableFields();
  const sauces = items('sauces');
  const sodas = items('sodas');
  const teas = items('teas');
  const lassis = items('lassis');
  const hasOtherDrinks = teas.length > 0 || lassis.length > 0;
  const saucesPanel = sauces.length > 0 && <div className="print-menu-panel print-menu-sauces">
    <header className="print-menu-heading">
      {text('chutneys') && <p className="print-menu-label">{text('chutneys')}</p>}
      <h3>{text('fresh-sauces-chutneys')}</h3>
    </header>
    <ul className="print-menu-sauce-list">
      {sauces.map((sauce) => (
        <li key={sauce.id} data-included={sauce.included || undefined}>
          <MenuItemPhoto item={sauce} />
          <div className="print-menu-item">
            <strong>{sauce.name}</strong>
            {sauce.description && <p>{sauce.description}</p>}
            <MenuPrice price={sauce.price} />
          </div>
        </li>
      ))}
    </ul>
  </div>;
  const drinksPanel = (sodas.length > 0 || hasOtherDrinks) && <div className="print-menu-panel print-menu-drinks">
    <header className="print-menu-heading">
      {text('individual-drinks') && <p className="print-menu-label">{text('individual-drinks')}</p>}
      <h3>{text('chilled-drinks-amp-lassis')}</h3>
    </header>
    <div className="print-menu-drink-columns" data-two-columns={sodas.length > 0 && hasOtherDrinks}>
      <DrinkGroup title={text('chilled-sodas-med-2-99-lrg-3-25')} note={text('each-soda-served-crisp-and-chilled-over-ice')} drinks={sodas} />
      {hasOtherDrinks && <div>
        <DrinkGroup title={text('fresh-brewed-teas-amp-craft-drinks')} drinks={teas} />
        <DrinkGroup title={text('house-specialty-lassis')} drinks={lassis} />
      </div>}
    </div>
  </div>;

  if (!saucesPanel && !drinksPanel) return null;
  return <div className="print-menu print-menu-extras">
    {appearance.extrasOrder === 'drinks-first' ? <>{drinksPanel}{saucesPanel}</> : <>{saucesPanel}{drinksPanel}</>}
  </div>;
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

      {combos.length > 0 && <ul className="print-menu-combos">
        {combos.map((combo) => (
          <li key={combo.id}>
            <MenuItemPhoto item={combo} />
            {combo.badge && <p className="print-menu-label">{combo.badge}</p>}
            <div className="print-menu-item-heading"><h3>{combo.name}</h3><MenuPrice price={combo.price} /></div>
            {combo.description && <p>{combo.description}</p>}
            {!!combo.includes?.some((item) => item.trim()) && (
              <ul className="print-menu-combo-details">
                {combo.includes.filter((item) => item.trim()).map((item, index) => <li key={index}>{item}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>}

      {flavors.length > 0 && <div className="print-menu-panel print-menu-flavors">
        <header className="print-menu-heading">
          {text('choose-your-flavor') && <p className="print-menu-label">{text('choose-your-flavor')}</p>}
          <h3>{text('4-signature-tossed-flavors')}</h3>
          {text('every-combo-comes-tossed-in-your-choice-of-our-scrat') && <p className="print-menu-note">{text('every-combo-comes-tossed-in-your-choice-of-our-scrat')}</p>}
        </header>
        <ul className="print-menu-flavor-list">
          {flavors.map((flavor) => (
            <li key={flavor.id}>
              <MenuItemPhoto item={flavor} />
              {flavor.tag && <p className="print-menu-label">{flavor.tag}</p>}
              <h4>{flavor.name}</h4>
              {flavor.description && <p>{flavor.description}</p>}
            </li>
          ))}
        </ul>
      </div>}
    </section>
  );
}
