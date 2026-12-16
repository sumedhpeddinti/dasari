import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight, Flame, MapPin } from 'lucide-react';
import { FloralFleuronDivider } from './FloralMotifs';
import { useEditableFields, useSitePreview } from '../content/site-context';
import { imageProps, type ContentItem } from '../content/model';

const AUTOPLAY_INTERVAL = 4500;

export function TopHeroCarousel() {
  const fields = useEditableFields();
  const slides = fields.items("slides").filter(slide => slide.image);
  if (!slides.length) return null;
  return <Carousel key={slides.map(slide => slide.id).join(",")} slides={slides} text={fields.text} />;
}

function Carousel({ slides, text }: { slides: ContentItem[]; text: (key: string) => string }) {
  const preview = useSitePreview();
  const slideCount = slides.length;
  const canSlide = slideCount > 1;
  const extendedSlides = canSlide ? [
    slides[slideCount - 1],
    ...slides,
    slides[0]
  ] : slides;

  const [currentIndex, setCurrentIndex] = useState(canSlide ? 1 : 0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const autoplayTimerRef = useRef<number | null>(null);
  const dragged = useRef(false);
  const lastTouch = useRef(0);

  const goToNext = useCallback(() => {
    setIsTransitioning(true);
    setCurrentIndex(prev => Math.min(prev + 1, slideCount + 1));
  }, [slideCount]);

  const goToPrev = useCallback(() => {
    setIsTransitioning(true);
    setCurrentIndex(prev => Math.max(prev - 1, 0));
  }, []);

  // Handle seamless infinite loop jump on transition end
  const handleTransitionEnd = useCallback((event: React.TransitionEvent) => {
    if (!canSlide || event.target !== event.currentTarget || event.propertyName !== 'transform') return;
    if (currentIndex >= slideCount + 1) {
      // Reached the right clone (slide 1) -> jump back to real slide 1
      setIsTransitioning(false);
      setCurrentIndex(1);
    } else if (currentIndex <= 0) {
      // Reached the left clone (slide 4) -> jump back to real slide 4
      setIsTransitioning(false);
      setCurrentIndex(slideCount);
    }
  }, [canSlide, currentIndex, slideCount]);

  // Autoplay loop
  useEffect(() => {
    if (preview || slideCount < 2 || isPaused || isDragging) {
      if (autoplayTimerRef.current) clearInterval(autoplayTimerRef.current);
      return;
    }

    autoplayTimerRef.current = window.setInterval(() => {
      goToNext();
    }, AUTOPLAY_INTERVAL);

    return () => {
      if (autoplayTimerRef.current) clearInterval(autoplayTimerRef.current);
    };
  }, [preview, slideCount, isPaused, isDragging, goToNext]);

  // Touch gesture handlers for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    lastTouch.current = Date.now();
    dragged.current = false;
    setIsPaused(true);
    setIsDragging(true);
    setTouchStartX(e.touches[0].clientX);
    setDragOffset(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const currentX = e.touches[0].clientX;
    const diff = currentX - touchStartX;
    if (Math.abs(diff) > 12) dragged.current = true;
    setDragOffset(diff);
  };

  const resetDrag = () => {
    setTouchStartX(null);
    setDragOffset(0);
    setIsDragging(false);
    setIsPaused(false);
  };

  const handleTouchEnd = () => {
    lastTouch.current = Date.now();
    if (dragOffset < -45) goToNext();
    else if (dragOffset > 45) goToPrev();
    resetDrag();
  };

  // Mouse drag handlers for desktop
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || Date.now() - lastTouch.current < 450) return;
    dragged.current = false;
    setIsPaused(true);
    setIsDragging(true);
    setTouchStartX(e.clientX);
    setDragOffset(0);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || touchStartX === null) return;
    const diff = e.clientX - touchStartX;
    if (Math.abs(diff) > 12) dragged.current = true;
    setDragOffset(diff);
  };

  const handleMouseUp = () => {
    if (!isDragging) return;
    const threshold = 55;
    if (dragOffset < -threshold) {
      goToNext();
    } else if (dragOffset > threshold) {
      goToPrev();
    }
    resetDrag();
  };

  // Transform calculation
  const slidePercent = -currentIndex * 100;
  const transformStyle = isDragging && touchStartX !== null && containerRef.current
    ? `translateX(calc(${slidePercent}% + ${dragOffset}px))`
    : `translateX(${slidePercent}%)`;

  return (
    <section
      id="highlights"
      className="top-hero-carousel-section"
      aria-label={text("featured-rotisserie-and-fusion-grill-showcase")}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => {
        if (!isDragging) setIsPaused(false);
      }}
    >
      {/* Background ambient lighting */}
      <div className="top-hero-ambient-glow" aria-hidden="true" />

      {/* Section Head for Second Section */}
      <div className="top-hero-section-head">
        <p className="eyebrow top-hero-head-eyebrow">{text("featured-highlights-amp-specials")}</p>
        <h2 className="top-hero-head-title">{text("fresh-off-the-spit-amp")}{' '}<i>{text("tandoor")}</i></h2>
        <FloralFleuronDivider color="#d4a74a" size={36} opacity={0.75} />
      </div>

      <div className="top-hero-gallery">
        <div
          className="top-hero-carousel-viewport"
          ref={containerRef}
          onTouchStart={canSlide ? handleTouchStart : undefined}
          onTouchMove={canSlide ? handleTouchMove : undefined}
          onTouchEnd={canSlide ? handleTouchEnd : undefined}
          onTouchCancel={canSlide ? resetDrag : undefined}
          onMouseDown={canSlide ? handleMouseDown : undefined}
          onMouseMove={canSlide ? handleMouseMove : undefined}
          onMouseUp={canSlide ? handleMouseUp : undefined}
          onMouseLeave={canSlide ? resetDrag : undefined}
        >
          {/* Slides Track */}
          <div
            className="top-hero-carousel-track"
            style={{
              transform: transformStyle,
              transition: isTransitioning && !isDragging ? 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)' : 'none'
            }}
            onTransitionEnd={handleTransitionEnd}
          >
            {extendedSlides.map((slide, idx) => (
              <div
                key={`${slide.id}-${idx}`}
                className="top-hero-carousel-slide"
                aria-hidden={idx !== currentIndex}
              >
                <a
                  href={slide.href || undefined}
                  className="top-hero-slide-link"
                  tabIndex={idx === currentIndex ? 0 : -1}
                  aria-label={`${slide.name}: ${slide.description}`}
                  draggable={false}
                  onClick={(event) => {
                    if (!event.detail || !dragged.current) return;
                    dragged.current = false;
                    event.preventDefault();
                  }}
                >
                  <div
                    className="top-hero-slide-bg-glow"
                    style={{ backgroundImage: `url(${slide.image})` }}
                    aria-hidden="true"
                  />
                  <img
                    {...imageProps(slide)}
                    alt={slide.alt || slide.name}
                    className="top-hero-image-main"
                    loading={idx === 1 || idx === 0 ? "eager" : "lazy"}
                    decoding="async"
                    draggable={false}
                  />
                </a>
              </div>
            ))}
          </div>
        </div>

        {canSlide && <div className="top-hero-controls">
          <button
            type="button"
            className="top-hero-nav-btn top-hero-prev-btn"
            onClick={goToPrev}
            aria-label="Previous slide"
          >
            <ChevronLeft size={20} />
          </button>

          <div className="top-hero-minimal-dots" role="group" aria-label="Slide indicators">
            {slides.map((slide, idx) => {
              const isActive = idx === ((currentIndex - 1 + slideCount) % slideCount);
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-current={isActive ? 'true' : undefined}
                  aria-label={`Slide ${idx + 1}`}
                  className={`top-hero-dot ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    setIsTransitioning(true);
                    setCurrentIndex(idx + 1);
                  }}
                />
              );
            })}
          </div>

          <button
            type="button"
            className="top-hero-nav-btn top-hero-next-btn"
            onClick={goToNext}
            aria-label="Next slide"
          >
            <ChevronRight size={20} />
          </button>
        </div>}
      </div>

      {/* Quick Action Ribbon Bar directly under carousel */}
      <div className="top-hero-action-ribbon">
        <div className="top-hero-ribbon-item">
          <Flame size={16} className="ribbon-icon-fire" />
          <span>{text("slow-roasted-rotisserie-fresh-tandoori-naan")}</span>
        </div>
        <div className="top-hero-ribbon-actions">
          <a href={text("link-menu")} className="top-hero-ribbon-btn primary-btn">{text("explore-menu")}{' '}<ArrowRight size={15} />
          </a>
          <a href={text("link-menu-2")} className="top-hero-ribbon-btn secondary-btn">{text("curry-bowls-12-99")}</a>
          <a
            href={text("link-https-maps-app-goo-gl-sfdw3psq3yrctps77")}
            target="_blank"
            rel="noopener noreferrer"
            className="top-hero-ribbon-btn ghost-btn"
          >
            <MapPin size={14} />{' '}{text("get-directions")}</a>
        </div>
      </div>
    </section>
  );
}
