function TempleWireframe({ className = "", light = false }: { className?: string; light?: boolean }) {
  const strokeColor = light ? "#d4a74a" : "#3a5c3a";
  return (
    <svg
      className={`temple-wireframe-svg ${className}`}
      viewBox="0 0 400 650"
      fill="none"
      stroke={strokeColor}
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Blueprint Construction Grid */}
      <g strokeDasharray="3 3" opacity="0.25" strokeWidth="0.75">
        <line x1="200" y1="10" x2="200" y2="620" />
        <line x1="10" y1="575" x2="390" y2="575" />
        <line x1="30" y1="480" x2="370" y2="480" />
        <line x1="60" y1="360" x2="340" y2="360" />
        <line x1="100" y1="220" x2="300" y2="220" />
        <line x1="130" y1="120" x2="270" y2="120" />
      </g>

      {/* 1. SACRED DHVAJA (TEMPLE FLAG) & KALASH FINIAL */}
      <path d="M200 8 L200 45 M200 12 L235 22 L200 32 Z" strokeWidth="1.4" />
      <path d="M200 45 C212 52 212 62 200 70 C188 62 188 52 200 45 Z" strokeWidth="1.3" />
      <path d="M192 70 L208 70 M190 60 L210 60" />

      {/* 2. AMALAKA (RIBBED CROWN WHEEL) */}
      <ellipse cx="200" cy="76" rx="28" ry="8" strokeWidth="1.4" />
      <ellipse cx="200" cy="80" rx="34" ry="10" strokeWidth="1.4" />
      <path d="M172 80 Q200 72 228 80 M176 77 L176 83 M188 74 L188 84 M200 72 L200 85 M212 74 L212 84 M224 77 L224 83" opacity="0.8" />

      {/* 3. NAGARA SHIKHARA TOWER SPIRE */}
      <path d="M166 80 C130 180 115 250 110 320 L290 320 C285 250 270 180 234 80 Z" strokeWidth="1.6" />
      <path d="M180 120 C165 170 155 220 150 280 L250 280 C245 220 235 170 220 120 Z" strokeWidth="1.1" />
      <path d="M188 150 C180 190 175 230 170 280 L230 280 C225 230 220 190 212 150 Z" strokeWidth="0.9" />

      {/* Horizontal Bhumi Stepped Tiers */}
      <path d="M156 120 L244 120 M150 145 L250 145 M144 170 L256 170 M138 195 L262 195 M132 220 L268 220 M126 245 L274 245 M120 270 L280 270 M114 295 L286 295" opacity="0.85" />

      {/* Vertical Lattice Mesh */}
      <path d="M200 80 L200 320" strokeWidth="1.3" />
      <path d="M180 80 C160 170 150 240 145 320 M220 80 C240 170 250 240 255 320" opacity="0.75" />

      {/* Gavaksha Arch Windows on Shikhara */}
      <path d="M190 145 Q200 130 210 145 Q200 142 190 145 Z" />
      <path d="M185 195 Q200 175 215 195 Q200 190 185 195 Z" />
      <path d="M180 245 Q200 220 220 245 Q200 238 180 245 Z" />
      <path d="M175 295 Q200 268 225 295 Q200 286 175 295 Z" />

      {/* 4. CORNICE / SHIKHARA BASE MOLDING */}
      <rect x="95" y="320" width="210" height="18" rx="3" strokeWidth="1.5" />
      <path d="M95 329 L305 329" />
      <path d="M105 338 L105 342 M125 338 L125 342 M145 338 L145 342 M165 338 L165 342 M185 338 L185 342 M205 338 L205 342 M225 338 L225 342 M245 338 L245 342 M265 338 L265 342 M285 338 L285 342" />

      {/* 5. MAIN MANDAPAM (PILLARED HALL & SANCTUM) */}
      <path d="M85 338 L315 338 L330 460 L70 460 Z" strokeWidth="1.4" />
      <path d="M95 338 L88 460 M105 338 L98 460" />
      <rect x="91" y="348" width="18" height="10" rx="1" />
      <circle cx="100" cy="400" r="5" />
      <path d="M135 338 L130 460 M145 338 L140 460" />
      <rect x="133" y="348" width="14" height="10" rx="1" />
      <path d="M255 338 L260 460 M265 338 L270 460" />
      <rect x="253" y="348" width="14" height="10" rx="1" />
      <path d="M295 338 L302 460 M305 338 L312 460" />
      <rect x="291" y="348" width="18" height="10" rx="1" />
      <circle cx="300" cy="400" r="5" />
      <path d="M82 352 L112 352 M124 352 L154 352 M246 352 L276 352 M286 352 L316 352" strokeWidth="1.3" />

      {/* 6. MAKAR TORANA (ORNATE TEMPLE ARCH) & HANGING BELL */}
      <path d="M150 460 L150 395 C150 355 250 355 250 395 L250 460 Z" strokeWidth="1.8" />
      <path d="M158 460 L158 400 C158 367 242 367 242 400 L242 460 Z" strokeWidth="1.2" />
      <path d="M200 365 L200 380 M194 380 Q200 376 206 380 M192 388 C192 380 208 380 208 388 L210 394 L190 394 Z M200 394 L200 398" strokeWidth="1.3" />
      <circle cx="200" cy="399" r="1.8" />
      <line x1="200" y1="400" x2="200" y2="460" strokeWidth="1.4" />
      <rect x="166" y="405" width="28" height="55" rx="1" opacity="0.85" />
      <rect x="206" y="405" width="28" height="55" rx="1" opacity="0.85" />
      <circle cx="180" cy="420" r="1.5" />
      <circle cx="180" cy="435" r="1.5" />
      <circle cx="180" cy="450" r="1.5" />
      <circle cx="220" cy="420" r="1.5" />
      <circle cx="220" cy="435" r="1.5" />
      <circle cx="220" cy="450" r="1.5" />

      {/* 7. ADHISTHANA (PLINTH & LOTUS PATTERN BASE) */}
      <rect x="60" y="460" width="280" height="22" rx="2" strokeWidth="1.5" />
      <path d="M60 471 L340 471" />
      <path d="M55 482 Q65 470 75 482 Q85 470 95 482 Q105 470 115 482 Q125 470 135 482 Q145 470 155 482 Q165 470 175 482 Q185 470 195 482 Q205 470 215 482 Q225 470 235 482 Q245 470 255 482 Q265 470 275 482 Q285 470 295 482 Q305 470 315 482 Q325 470 335 482 Q345 470 355 482" strokeWidth="1.1" opacity="0.85" />
      <rect x="45" y="482" width="310" height="28" rx="3" strokeWidth="1.6" />
      <path d="M45 496 L355 496" />
      <rect x="30" y="510" width="340" height="30" rx="4" strokeWidth="1.8" />
      <path d="M30 525 L370 525" />
      <rect x="15" y="540" width="370" height="35" rx="5" strokeWidth="2" />
      <path d="M15 558 L385 558" />
      <line x1="0" y1="575" x2="400" y2="575" strokeWidth="2.8" />
      <line x1="0" y1="582" x2="400" y2="582" strokeWidth="1.2" opacity="0.5" />
    </svg>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Flame, Leaf, MapPin, Menu, X } from 'lucide-react';
import {
  PuneFloralBorder,
  FloralFleuronDivider,
  SerlioArabesqueTailpiece
} from './components/FloralMotifs';
import { TopHeroCarousel } from './components/TopHeroCarousel';
import { themeStyle, useEditableFields, useSitePreview, useSiteText } from './content/site-context';
import { safeMapEmbed } from './content/model';
import { CrispyChickenMenu, CurryBowlsMenu, MenuRows } from './content/MenuSections';

function AppleIcon({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 170 170" width={size} height={size} fill="currentColor" style={{ display: 'inline-block', verticalAlign: '-0.15em' }}>
      <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.7.13-9.43-1.92-14.19-6.14-3.23-2.76-7.14-7.46-11.75-14.1-6.19-8.9-11.01-18.78-14.46-29.62-3.46-10.84-5.19-21.2-5.19-31.08 0-14.54 3.73-26.6 11.2-36.19 7.47-9.59 16.9-14.48 28.29-14.67 4.96 0 10.38 1.25 16.27 3.74 5.89 2.49 9.87 3.74 11.94 3.74 1.8 0 5.86-1.32 12.18-3.97 6.32-2.65 11.76-3.83 16.32-3.54 8.71.61 16.03 3.66 21.95 9.15 5.92 5.49 9.87 12.21 11.85 20.16-10.6 6.4-15.8 15.22-15.6 26.46.2 9.07 3.74 16.7 10.63 22.89 6.89 6.19 14.88 9.77 23.97 10.74-2.22 6.64-5.16 13.06-8.82 19.26zM119.22 31.08c0-7.25 2.68-14.28 8.04-21.09 5.36-6.81 12.1-10.87 20.22-12.18.23 1.18.35 2.23.35 3.17 0 7.37-2.74 14.47-8.22 21.3-5.48 6.83-12.3 10.92-20.46 12.27-.12-.82-.18-1.98-.18-3.47z" />
    </svg>
  );
}

function Logo({ light = false }: { light?: boolean }) {
  const { text, media } = useEditableFields();

  return <a className={`logo ${light ? 'logo-light' : ''}`} href="#top" aria-label={text("dasari-fusion-grill-home")}><img className="brand-banner-logo" {...media("dasari-logo-banner")}  /></a>;
}

function LoadingScreen() {
  const { text, media } = useEditableFields();

  const [progress, setProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setTimeout(() => setFadingOut(true), 350);
          setTimeout(() => setLoaded(true), 1050);
          return 100;
        }
        return prev + 4;
      });
    }, 30);
    return () => clearInterval(timer);
  }, []);

  if (loaded) return null;

  return (
    <div className={`loading-screen ${fadingOut ? 'fade-out' : ''}`}>
      <div className="loading-content">
        <div className="loading-art-wrapper">
          <img {...media("dasari-loading-art")}  className="loading-art-img" />
          <div className="loading-art-glow" />
        </div>
        <div className="loading-text">
          <h2>{text("dasari-fusion-grill")}</h2>
          <p className="loading-tag">{text("authentic-flavors-fusion-experience")}</p>
          <div className="loading-bar-container">
            <div className="loading-bar-fill" style={{ width: `${progress}%` }} />
          </div>
          <span className="loading-percentage">{progress}{text("label")}</span>
        </div>
      </div>
    </div>
  );
}

function Header({ scrolled, pastHero, onMenuToggle }: { scrolled: boolean; pastHero: boolean; onMenuToggle?: (open: boolean) => void }) {
  const { text, items, media } = useEditableFields();

  const [open, setOpen] = useState(false);
  const links = items("navigation");
  const mapsUrl = text("google-maps");
  const halalBadge = media("halal-badge");
  const toggleMenu = () => {
    const next = !open;
    setOpen(next);
    onMenuToggle?.(next);
  };
  const closeMenu = () => {
    setOpen(false);
    onMenuToggle?.(false);
  };
  return (
    <header className={`site-header ${scrolled ? 'header-scrolled' : ''} ${pastHero ? 'header-past-hero' : ''} ${open ? 'header-menu-open' : ''}`}>
      <div className="header-inner">
        <Logo light />
        <nav>
          {links.map(({ id, name, href }) => <a key={id} href={href}>{name}</a>)}
        </nav>
        <div className="header-actions">
          <a className="text-link" href={mapsUrl} target="_blank" rel="noreferrer">{text("get-directions")}</a>
          <a className="button button-small" href={text("link-menu")}>{text("view-menu")}{' '}<ArrowRight size={15} /></a>
        </div>
        <div className="mobile-header-actions">
          {halalBadge.src && <a className="mobile-halal-badge" href={text("link-about")} aria-label={text("100-halal-food-certified-2")} onClick={closeMenu}>
            <img {...halalBadge} alt="" />
          </a>}
          <button type="button" className="menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={toggleMenu}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <div className="mobile-nav" id="mobile-menu" hidden={!open}>
        {links.map(({ id, name, href }) => (
          <a key={id} href={href} onClick={closeMenu}>
            {name}<ArrowRight size={18} />
          </a>
        ))}
        <a href={mapsUrl} target="_blank" rel="noreferrer" onClick={closeMenu}>{text("get-directions-2")}<ArrowRight size={18} /></a>
      </div>
    </header>
  );
}

function ElephantFloralArt({ className = "", light = false }: { className?: string; light?: boolean }) {
  const strokeColor = light ? "#d4a74a" : "#3a5c3a";
  return (
    <svg
      className={`temple-wireframe-svg elephant-wireframe-svg ${className}`}
      viewBox="0 0 380 460"
      fill="none"
      stroke={strokeColor}
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* ── 1. ORNATE INDIAN TORANA (HAVELI ARCHWAY) ── */}
      <g strokeWidth="1.2">
        <path d="M 40 450 L 40 180 C 40 100 110 40 190 40 C 270 40 340 100 340 180 L 340 450" strokeWidth="1.4" opacity="0.8" />
        <path d="M 52 450 L 52 185 C 52 110 115 54 190 54 C 265 54 328 110 328 185 L 328 450" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.5" />

        {/* Multi-Cusped Mughal / Rajasthani Arch */}
        <path d="M 60 210 C 60 170 85 155 105 160 C 125 140 150 135 168 148 C 178 128 202 128 212 148 C 230 135 255 140 275 160 C 295 155 320 170 320 210" strokeWidth="1.5" />
        <path d="M 70 210 C 70 178 92 165 110 170 C 128 152 150 148 166 158 C 176 140 204 140 214 158 C 230 148 252 152 270 170 C 288 165 310 178 310 210" strokeWidth="0.8" opacity="0.7" />

        {/* Arch Finial & Top Lotus Crest */}
        <path d="M 190 40 L 190 16 M 182 28 C 182 18 190 14 190 14 C 190 14 198 18 198 28 Z" strokeWidth="1.3" />
        <circle cx="190" cy="12" r="2.5" />

        {/* Hanging Palace Bells (Ghanta) from Arch Cusps */}
        <line x1="105" y1="160" x2="105" y2="185" strokeWidth="0.9" />
        <path d="M 100 193 C 100 185 110 185 110 193 Z" strokeWidth="1.1" />
        <line x1="97" y1="193" x2="113" y2="193" strokeWidth="1.3" />
        <circle cx="105" cy="196" r="1.5" />

        <line x1="190" y1="130" x2="190" y2="152" strokeWidth="0.9" />
        <path d="M 184 162 C 184 152 196 152 196 162 Z" strokeWidth="1.2" />
        <line x1="181" y1="162" x2="199" y2="162" strokeWidth="1.4" />
        <circle cx="190" cy="166" r="2" />

        <line x1="275" y1="160" x2="275" y2="185" strokeWidth="0.9" />
        <path d="M 270 193 C 270 185 280 185 280 193 Z" strokeWidth="1.1" />
        <line x1="267" y1="193" x2="283" y2="193" strokeWidth="1.3" />
        <circle cx="275" cy="196" r="1.5" />

        {/* Jasmine Flower Festoons */}
        <path d="M 105 165 Q 148 180 190 145 Q 232 180 275 165" strokeWidth="0.9" strokeDasharray="2 3" opacity="0.6" />
      </g>

      {/* ── 2. THE SACRED ROYAL ELEPHANT (GAJA) ── */}
      <g strokeWidth="1.2">
        {/* Head & Forehead */}
        <path d="M 172 230 C 158 210 128 210 112 226 C 100 238 96 254 94 276 C 92 298 80 312 66 310 C 56 308 54 296 61 286 C 68 274 84 276 83 290 C 82 296 77 298 72 296" strokeWidth="1.8" />
        <path d="M 112 254 C 106 268 102 282 100 298 C 98 308 92 314 80 314" strokeWidth="1.4" />

        {/* Trunk Ridges */}
        <path d="M 98 264 Q 104 268 108 263" strokeWidth="1" />
        <path d="M 96 276 Q 102 280 106 275" strokeWidth="1" />
        <path d="M 95 288 Q 100 292 104 287" strokeWidth="1" />
        <path d="M 94 300 Q 98 304 102 299" strokeWidth="1" />

        {/* Sacred Blooming Lotus held high in Trunk */}
        <path d="M 64 286 C 58 272 52 256 56 244" strokeWidth="1.5" />
        <path d="M 56 244 C 50 234 50 222 56 214 C 62 222 62 234 56 244 Z" strokeWidth="1.4" />
        <path d="M 56 244 C 44 238 40 228 46 220 C 52 227 54 236 56 244 Z" strokeWidth="1.2" />
        <path d="M 56 244 C 36 244 32 236 38 228 C 44 235 50 240 56 244 Z" strokeWidth="0.9" opacity="0.8" />
        <path d="M 56 244 C 68 238 72 228 66 220 C 60 227 58 236 56 244 Z" strokeWidth="1.2" />
        <path d="M 56 244 C 76 244 80 236 74 228 C 68 235 62 240 56 244 Z" strokeWidth="0.9" opacity="0.8" />
        <path d="M 48 245 Q 56 250 64 245" strokeWidth="1.4" />

        {/* Tusk with Royal Carved Bands */}
        <path d="M 115 256 C 101 262 90 256 83 246 C 93 249 106 251 118 248 Z" strokeWidth="1.5" />
        <line x1="97" y1="252" x2="100" y2="257" strokeWidth="1.2" />
        <line x1="104" y1="251" x2="107" y2="255" strokeWidth="1.2" />

        {/* Eye & Royal Forehead Ornament (Mathabana) */}
        <path d="M 126 238 Q 132 234 139 238 Q 132 243 126 238 Z" strokeWidth="1.3" />
        <circle cx="132" cy="238" r="1.5" fill="currentColor" />
        <path d="M 114 222 C 122 232 136 232 144 222" strokeWidth="1.4" />
        <path d="M 117 216 C 124 224 138 224 146 216" strokeWidth="0.9" opacity="0.7" />
        <circle cx="129" cy="228" r="2" />
        <circle cx="129" cy="234" r="1.3" />

        {/* Ornate Ear with Indian Paisley Curves */}
        <path d="M 148 224 C 168 228 180 246 172 272 C 164 284 148 282 142 268" strokeWidth="1.6" />
        <path d="M 150 234 C 162 240 166 254 160 266" strokeWidth="1" opacity="0.75" />
        <path d="M 154 242 C 160 248 162 254 158 260" strokeWidth="0.8" opacity="0.6" />

        {/* Neck Bell Garland */}
        <path d="M 140 274 C 146 284 158 290 170 290" strokeWidth="1.4" />
        <circle cx="148" cy="282" r="2" />
        <circle cx="158" cy="287" r="2.2" />
        <circle cx="168" cy="290" r="2" />

        {/* Back, Body Arch, Rump */}
        <path d="M 172 230 C 190 224 212 227 230 234 C 248 242 258 260 260 280 C 262 298 255 318 252 334" strokeWidth="1.8" />
        <path d="M 148 316 C 172 322 198 322 220 314" strokeWidth="1.5" />

        {/* Tail */}
        <path d="M 260 282 C 265 300 266 318 263 334" strokeWidth="1.4" />
        <path d="M 263 334 C 267 342 261 350 266 358 C 262 352 258 344 263 334 Z" strokeWidth="1.3" />

        {/* Front Legs */}
        <path d="M 121 285 L 118 350 L 129 350 L 132 305" strokeWidth="1.2" opacity="0.6" />
        <path d="M 136 292 C 134 312 133 330 131 360 L 146 360 C 147 342 148 324 151 306" strokeWidth="1.8" />
        <rect x="131" y="348" width="15" height="4" rx="1.5" strokeWidth="1.2" />
        <circle cx="134" cy="355" r="1.2" />
        <circle cx="139" cy="355" r="1.2" />
        <circle cx="144" cy="355" r="1.2" />
        <path d="M 131 358 Q 135 354 139 358" strokeWidth="1.1" />
        <path d="M 139 358 Q 143 354 146 358" strokeWidth="1.1" />

        {/* Hind Legs */}
        <path d="M 248 315 L 253 350 L 261 350 L 258 310" strokeWidth="1.2" opacity="0.6" />
        <path d="M 228 304 C 232 320 234 336 236 360 L 251 360 C 250 344 247 326 241 306" strokeWidth="1.8" />
        <rect x="236" y="348" width="15" height="4" rx="1.5" strokeWidth="1.2" />
        <circle cx="239" cy="355" r="1.2" />
        <circle cx="244" cy="355" r="1.2" />
        <circle cx="248" cy="355" r="1.2" />
        <path d="M 236 358 Q 240 354 244 358" strokeWidth="1.1" />
        <path d="M 244 358 Q 248 354 251 358" strokeWidth="1.1" />

        {/* ── CEREMONIAL SADDLE BLANKET (JHOOL) ── */}
        <path d="M 170 238 C 188 234 210 237 226 242 L 232 294 C 212 302 186 302 165 294 Z" strokeWidth="1.6" />
        <path d="M 168 244 C 186 240 208 243 223 248 L 228 288 C 211 295 188 295 170 288 Z" strokeWidth="1" opacity="0.8" />

        {/* Intricate Diamond Jaali & Lotus Center on Saddle */}
        <g opacity="0.85">
          <line x1="174" y1="250" x2="222" y2="284" strokeWidth="0.8" />
          <line x1="186" y1="246" x2="226" y2="272" strokeWidth="0.8" />
          <line x1="170" y1="262" x2="208" y2="291" strokeWidth="0.8" />
          <line x1="218" y1="246" x2="171" y2="282" strokeWidth="0.8" />
          <line x1="206" y1="244" x2="168" y2="270" strokeWidth="0.8" />
          <line x1="226" y1="258" x2="182" y2="291" strokeWidth="0.8" />
          <circle cx="198" cy="268" r="6" strokeWidth="1.2" />
          <circle cx="198" cy="268" r="2.5" />
          <path d="M 198 262 L 198 274 M 192 268 L 204 268" strokeWidth="0.8" />
        </g>

        {/* Fringed Beaded Tassels */}
        <path d="M 165 294 Q 172 301 179 294 Q 186 301 193 294 Q 200 301 207 294 Q 214 301 221 294 Q 227 301 232 294" strokeWidth="1.2" />
        <circle cx="172" cy="303" r="1.5" />
        <circle cx="186" cy="303" r="1.5" />
        <circle cx="200" cy="303" r="1.5" />
        <circle cx="214" cy="303" r="1.5" />
        <circle cx="227" cy="303" r="1.5" />

        {/* Royal Howdah Cushion & Canopy Finial */}
        <rect x="184" y="226" width="28" height="8" rx="2" strokeWidth="1.4" />
        <path d="M 190 226 Q 198 216 206 226 Z" strokeWidth="1.2" />
        <line x1="198" y1="216" x2="198" y2="208" strokeWidth="1.4" />
        <circle cx="198" cy="206" r="2.5" strokeWidth="1.2" />
      </g>

      {/* ── 3. STEPPED INDIAN LOTUS PEDESTAL (PADMASANA) ── */}
      <g strokeWidth="1.3">
        <rect x="75" y="360" width="230" height="14" rx="2" strokeWidth="1.4" />
        <path d="M 75 367 L 305 367" strokeWidth="0.8" />

        <path d="M 78 374 Q 86 384 94 374 Q 102 384 110 374 Q 118 384 126 374 Q 134 384 142 374 Q 150 384 158 374 Q 166 384 174 374 Q 182 384 190 374 Q 198 384 206 374 Q 214 384 222 374 Q 230 384 238 374 Q 246 384 254 374 Q 262 384 270 374 Q 278 384 286 374 Q 294 384 302 374" strokeWidth="1.2" />

        <rect x="60" y="386" width="260" height="16" rx="3" strokeWidth="1.5" />
        <path d="M 60 394 L 320 394" strokeWidth="0.8" />

        <rect x="42" y="412" width="296" height="20" rx="3" strokeWidth="1.7" />
        <path d="M 42 422 L 338 422" strokeWidth="0.8" />
        <line x1="25" y1="440" x2="355" y2="440" strokeWidth="2.2" />
        <line x1="15" y1="446" x2="365" y2="446" strokeWidth="1.2" opacity="0.6" />
      </g>

      {/* ── 4. FLANKING SACRED LOTUS PLANTS & VINES ── */}
      <g strokeWidth="1.1" opacity="0.85">
        <path d="M 70 410 C 50 380 44 330 52 280" strokeWidth="1.2" />
        <path d="M 48 340 C 30 330 30 355 46 360 C 56 362 58 350 48 340 Z" />
        <path d="M 48 340 L 42 352" strokeWidth="0.8" />

        <path d="M 310 410 C 330 370 335 320 324 265" strokeWidth="1.2" />
        <path d="M 324 265 C 330 252 338 252 344 265 C 338 274 330 274 324 265 Z" strokeWidth="1.2" />
        <path d="M 324 265 C 314 260 316 250 326 248 C 330 254 328 260 324 265 Z" strokeWidth="1" />
        <path d="M 344 265 C 354 260 352 250 342 248 C 338 254 340 260 344 265 Z" strokeWidth="1" />
        <circle cx="334" cy="260" r="2" />
        <path d="M 326 335 C 345 325 345 350 329 355 C 319 357 317 345 326 335 Z" />
      </g>
    </svg>
  );
}


/* ── Lotus Flower Wireframe Decorator ── */


/* ── Royal Indian Floral Scroll Frieze (Directly modeled on the reference wireframe) ── */
function SectionIntro({ eyebrow, title, copy, light = false }: { eyebrow?: string; title: string; copy?: string; light?: boolean }) {
  return (
    <div className="section-intro">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2>{title}</h2>
      <FloralFleuronDivider color={light ? "#d4a74a" : "#3a5c3a"} size={36} opacity={light ? 0.75 : 0.65} />
      {copy && <p className="section-copy">{copy}</p>}
    </div>
  );
}

function handlePreviewLink(event: React.MouseEvent<HTMLDivElement>) {
  const target = event.target as Element;
  const href = target.closest?.('a[href]')?.getAttribute('href');
  if (href == null) return;

  // Fragment links in a srcdoc frame can resolve to the enclosing admin URL.
  event.preventDefault();
  if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (href.startsWith('#') || href.startsWith('/#')) {
    const id = href.slice(href.indexOf('#') + 1);
    event.currentTarget.ownerDocument.getElementById(id)?.scrollIntoView({ block: 'start' });
  }
}

export function OriginalLayout({children}: {children: React.ReactNode}) {
  const { text, media, items, appearance } = useEditableFields();
  const preview = useSitePreview();
  const mainRef = useRef<HTMLElement>(null);
  const [scrollPosition, setScrollPosition] = useState<'top' | 'hero' | 'past-hero'>('top');
  const [menuOpen, setMenuOpen] = useState(false);
  const mapsUrl = text("google-maps");
  const storePhone = text("phone");
  const storeEmail = text("email");
  const phoneHref = "tel:" + storePhone.replace(/[^+\d]/g, "");
  const emailHref = "mailto:" + storeEmail;
  useEffect(() => {
    if (preview) return;
    const onScroll = () => {
      const firstSection = mainRef.current?.firstElementChild;
      const pastHero = firstSection?.getAttribute('data-block') === 'hero'
        ? firstSection.getBoundingClientRect().bottom <= 0
        : window.scrollY >= window.innerHeight;
      setScrollPosition(pastHero ? 'past-hero' : window.scrollY > 32 ? 'hero' : 'top');
    };
    onScroll();
    window.addEventListener("scroll", onScroll, {passive: true});
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [preview]);
  return <div
    id="top"
    className="app"
    data-site-preview={preview}
    style={themeStyle(appearance)}
    onClickCapture={preview ? handlePreviewLink : undefined}
    onAuxClickCapture={preview ? handlePreviewLink : undefined}
  >
    {!preview && <LoadingScreen />}
    <Header scrolled={scrollPosition !== 'top'} pastHero={scrollPosition === 'past-hero'} onMenuToggle={setMenuOpen} />
    <main ref={mainRef}>{children}</main>
    <footer className="footer">
      <PuneFloralBorder color="#d4a74a" opacity={0.3} className="footer-pune-border" />
      <div className="footer-top">
        <div className="footer-brand-col">
          <Logo light />
          <p className="footer-tag">{text("indian-fusion-indian-flavors-bowls-naan")}</p>
          <div className="footer-contact">
            <a href={phoneHref} className="footer-contact-link">
              <span className="footer-contact-icon">{text("label-2")}</span>{storePhone}
            </a>
            <a href={emailHref} className="footer-contact-link">
              <span className="footer-contact-icon">{text("label-3")}</span>{storeEmail}
            </a>
          </div>
        </div>
        <div className="footer-halal-badge">
          <img
            {...media("halal-badge")}
            className="halal-badge-img"
          />
          <div className="halal-badge-copy">
            <span className="halal-pill-label">{text("100-certified")}</span>
            <strong>{text("halal-food")}</strong>
            <small>{text("all-meats-amp-ingredients-certified-halal")}</small>
          </div>
        </div>
        <p className="footer-services">{text("dine-in-take-out-catering")}</p>
        <a className="button button-cream" href={mapsUrl} target="_blank" rel="noreferrer">{text("get-directions-3")}{' '}<ArrowRight size={16} />
        </a>
      </div>
      <div className="footer-arabesque">
        <SerlioArabesqueTailpiece size={64} color="#d4a74a" opacity={0.65} />
      </div>
      <div className="footer-bottom">
        <div className="footer-halal-inline">
          <img
            {...media("halal-badge")}
            className="halal-badge-inline-img"
          />
          <span>{text("100-halal-food-certified-authentic-indian-taste-your")}</span>
        </div>
        <div className="footer-nav">
          {items("footer-links").map(({ id, name, href }) => (
            <a href={href} key={id}>{name}</a>
          ))}
        </div>
        <span>{text("gf-gluten-free-v-vegetarian-ve-vegan")}</span>
      </div>
    </footer>
    {!menuOpen && media("halal-badge").src && <a href={text("link-about")} className="floating-halal-badge" title={text("100-halal-food-certified")} aria-label={text("100-halal-food-certified-2")}>
        <img
          {...media("halal-badge")}
          className="floating-halal-img"
        />
      </a>}
  </div>;
}

export function OriginalSection({type}: {type: string}) {
  const {text, media, items, category} = useEditableFields();
  const siteText = useSiteText();
  const [selectedMap, setSelectedMap] = useState<"google" | "apple">("google");
  const mapsUrl = siteText("google-maps");
  const storePhone = siteText("phone");
  const storeEmail = siteText("email");
  const phoneHref = "tel:" + storePhone.replace(/[^+\d]/g, "");
  const emailHref = "mailto:" + storeEmail;
  const appleMapsUrl = siteText("apple-maps");
  const fullAddress = [siteText("street"), siteText("city")].filter(Boolean).join(", ");
  switch (type) {
    case "highlights": return <TopHeroCarousel />;
    case "hero":
      return (<section className="hero"><div className="hero-bg"><img {...media("hero-farm-mountains-bg")}  /></div><div className="hero-overlay" /><div className="hero-content"><p className="eyebrow hero-eyebrow">{text("indian-fusion-indian-flavors-bowls-naan")}</p><h1><span>{text("dasari")}</span><em>{text("fusion-grill")}</em></h1><p className="hero-subtitle">{text("authentic-indian-flavors")}<br />{text("built-your-way")}</p><p className="hero-body">{text("slow-roasted-and-spice-simmered")}</p></div><div className="hero-mark">{text("est-in-flavor")}<br /><span>01</span></div></section>);
    case "intro":
      return (<section className="intro section-pad" id="intro">
        <div className="intro-mark" title={text("sacred-indian-temple-architecture")}>
          <TempleWireframe />
        </div>
        <div className="intro-content">
          <p className="eyebrow">{text("the-dasari-way")}</p>
          <h2>{text("authentic-flavors")}<br /><i>{text("modern-fusion")}</i></h2>
          <p>{text("indian-classics-meet-authentic-homestyle-cooking-enj")}</p>
          <div style={{ margin: '14px 0 16px 0' }}>
            <FloralFleuronDivider color="#3a5c3a" size={42} opacity={0.6} />
          </div>
          <a className="underlined-link" href={text("link-about")}>{text("our-story")}{' '}<ArrowRight size={16} /></a>
        </div>
        <div className="intro-right" title={text("royal-indian-ceremonial-elephant")}>
          <ElephantFloralArt />
        </div>
      </section>);
    case "popular":
      return (<section className="popular section-pad section-dark" id="popular">
        <div className="section-head">
          <SectionIntro eyebrow={text("the-crowd-favorites")} title={text("popular-picks")} copy={text("the-plates-people-come-back-for")} light />
          <div className="section-number">01 <span>{text("04")}</span></div>
        </div>
        <MenuRows items={items("dishes")} />
      </section>);
    case "curry-bowls":
      return <CurryBowlsMenu />;
    case "about":
      return (<section className="about-section section-pad" id="about"><div className="about-art"><div className="art-circle"><img {...media("dasari-loading-art")}  loading="lazy" /></div><span className="art-label">{text("authentic")}<br />{text("taste")}</span></div><div className="about-copy"><p className="eyebrow">{text("more-than-a-meal")}</p><h2>{text("authentic-indian-taste")}<br /><i>{text("your-way")}</i></h2><p>{text("we-keep-the-classics-close-and-give-you-room-to-make")}</p><div className="service-list"><span>{text("dine-in")}</span><span>{text("take-out")}</span><span>{text("catering")}</span><span>{text("100-halal")}</span></div><p className="small-note">{text("ask-us-about-family-meals-catering-trays-and-party-s")}</p></div></section>);
    case "location":
      return (<section className="location-section section-pad" id="location">
        <div className="location-panel">
          <div className="location-copy">
            <p className="eyebrow">{text("make-a-little-room")}</p>
            <h2>{text("come-find-us")}</h2>
            <div className="location-address-block">
              <p className="location-restaurant-title">{text("dasari-fusion-grill")}</p>
              <p className="location-street-address">
                <MapPin size={18} className="location-pin-icon" />{' '}{siteText("street")}</p>
              <p className="location-city-state">{siteText("city")}</p>
              <span className="location-subtag">{text("indian-fusion-indian-flavors-bowls-naan")}</span>
            </div>
            {siteText("hours") && <p className="site-opening-hours">{siteText("hours")}</p>}
            <div className="location-actions">
              <div className="location-buttons-row">
                <a
                  className={`button map-select-btn ${selectedMap === 'google' ? 'active-google-btn' : 'inactive-map-btn'}`}
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSelectedMap('google')}
                >
                  <MapPin size={16} />{' '}{text("google-maps")}</a>
                <a
                  className={`button map-select-btn button-apple-maps ${selectedMap === 'apple' ? 'active-apple-btn' : 'inactive-map-btn'}`}
                  href={appleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSelectedMap('apple')}
                >
                  <AppleIcon size={14} />{' '}{text("apple-maps")}</a>
              </div>
            </div>
          </div>
          <div className="map-art">
            <div className="map-switch-tab-bar">
              <button
                type="button"
                className={`map-switch-tab ${selectedMap === 'google' ? 'tab-active-google' : ''}`}
                onClick={() => setSelectedMap('google')}
              >
                <MapPin size={14} />{' '}{text("google-maps-2")}</button>
              <button
                type="button"
                className={`map-switch-tab ${selectedMap === 'apple' ? 'tab-active-apple' : ''}`}
                onClick={() => setSelectedMap('apple')}
              >
                <AppleIcon size={13} />{' '}{text("apple-maps-2")}</button>
            </div>
            {selectedMap === 'google' ? (
              <iframe
                src={safeMapEmbed(text("map-embed-url"))}
                title={text("dasari-fusion-grill-location-on-google-maps-1163-e-t")}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="apple-map-view">
                <img
                  {...media("apple-map-preview")}
                  className="apple-map-bg-img"
                />
                <div className="apple-map-content-overlay">
                  <a
                    href={appleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="apple-map-pin-marker"
                    title={text("open-dasari-fusion-grill-in-apple-maps")}
                  >
                    <div className="apple-pin-pulse" />
                    <div className="apple-pin-head">
                      <MapPin size={22} className="apple-pin-icon" />
                    </div>
                    <div className="apple-pin-callout">
                      <strong>{text("dasari-fusion-grill-2")}</strong>
                      <span>{fullAddress}</span>
                    </div>
                  </a>

                  <a
                    href={appleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="apple-map-launch-btn"
                    title={text("open-in-apple-maps")}
                  >
                    <AppleIcon size={15} />{' '}{text("open-in-apple-maps-2")}</a>
                </div>
              </div>
            )}
            <div className="map-overlay-note">
              <MapPin size={17} />
              <div>
                <strong>{text("dasari-fusion-grill-3")}</strong>
                <span>{fullAddress}</span>
                <a href={phoneHref} className="map-contact-link">{text("label")}{' '}{storePhone}</a>
                <a href={emailHref} className="map-contact-link">{text("label-2")}{' '}{storeEmail}</a>
              </div>
            </div>
          </div>
        </div>
      </section>);
    case "crispy-chicken-combos":
      return <CrispyChickenMenu />;
    case "chef-select":
      return (<section className="menu-block" id="chef-select"><div className="menu-block-head"><SectionIntro eyebrow={text("choose-a-dasari-favorite")} title={text("chef-select-bowls")} copy={text("already-built-already-balanced-a-dasari-favorite-in")} /><span className="menu-index">03</span></div><MenuRows items={items("dishes")} /></section>);
    case "food-banner":
      return (<div className="visual-break"><img {...media("curry-masala-bowls")}  loading="lazy" /><div><p>{text("slow-roasted")}<br /><i>{text("fresh-baked")}</i><br />{text("spice-simmered")}</p><FloralFleuronDivider color="#d4a74a" size={38} opacity={0.75} /><span>{text("dasari-fusion-grill")}</span></div></div>);
    case "street-snacks":
      return (<section className="menu-block snack-block" id="street-snacks"><div className="menu-block-head"><SectionIntro eyebrow={text("small-plates-for-the-table")} title={text("street-snacks")} copy={text("or-for-one-determined-person")} /><span className="menu-index">04</span></div><MenuRows items={items("dishes")} /></section>);
    case "rotisserie":
      return (<section className="rotisserie-showcase-section" id="rotisserie">
          <div className="rotisserie-showcase-bg">
            <img {...media("rotisserie-farm-bg")}  className="rotisserie-bg-img" />
            <div className="rotisserie-bg-overlay" />
          </div>
          <div className="rotisserie-showcase-container">
            <div className="rotisserie-machine-col">
              <img {...media("rotisserie-machine")} className="rotisserie-machine-img" loading="lazy" />
            </div>
            <div className="rotisserie-content-col">
              <h2 className="rotisserie-hero-title">
                <span>{text("our-signature")}</span>
                <em>{text("rotisserie-chicken")}</em>
              </h2>
              <p className="rotisserie-hero-subtitle">{text("slow-roasted-spice-marinated-flame-seared")}</p>
              <p className="rotisserie-hero-description">{text("slow-roasted-daily-in-our-open-flame-rotisserie-oven")}</p>

              <div className="rotisserie-clean-specs">
                <div className="spec-bullet">
                  <Flame size={18} className="spec-icon" />
                  <div>
                    <strong>{text("slow-open-flame-roasting")}</strong>
                    <span>{text("cooked-naturally-over-open-heat-with-zero-heavy-oils")}</span>
                  </div>
                </div>
                <div className="spec-bullet">
                  <Leaf size={18} className="spec-icon" />
                  <div>
                    <strong>{text("100-whole-spices-amp-real-ingredients")}</strong>
                    <span>{text("house-ground-indian-masala-rub-free-from-artificial")}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rotisserie-dishes-header">
            <SectionIntro eyebrow={text("served-fresh-from-the-rotisserie")} title={text("rotisserie-chicken-plates")} copy={text("served-whole-half-or-over-basmati-rice-with-your-cho")} />
          </div>
          <MenuRows items={items("dishes")} />
        </section>);
    case "family-meals":
      return (<section className="menu-block compact-block" id="family-meals"><div className="menu-block-head"><SectionIntro eyebrow={text("serves-the-table-sold-by-the-pint-or-quart")} title={text("family-meals")} /><span className="menu-index">05</span></div><MenuRows items={items("dishes")} /></section>);
    case "lentils-and-masalas":
      return (<section className="menu-block compact-block" id="lentils-and-masalas"><div className="menu-block-head"><SectionIntro eyebrow={text("pint-or-quart-on-their-own-or-piled-over-rice")} title={text("lentils-masalas")} /><span className="menu-index">06</span></div><MenuRows items={items("dishes")} /></section>);
    case "sides-and-extras":
      return (<section className="menu-block compact-block" id="sides-and-extras"><div className="menu-block-head"><SectionIntro eyebrow={text("round-out-any-order")} title={text("sides-extras")} /><span className="menu-index">07</span></div><MenuRows items={items("dishes")} /></section>);
    case "beverages":
      return (<section className="menu-block compact-block" id="beverages"><div className="menu-block-head"><SectionIntro eyebrow={text("lassi-chilled-fountain-drinks")} title={text("beverages")} copy={text("refreshing-mango-rose-lassis-fountain-sodas-pepsi-co")} /><span className="menu-index">08</span></div><MenuRows items={items("dishes")} /></section>);
    default: return <section className="menu-block compact-block" id={category.anchor}><div className="menu-block-head"><SectionIntro title={category.label} copy={category.description} /></div><MenuRows items={items("dishes")} /></section>;
  }
}
