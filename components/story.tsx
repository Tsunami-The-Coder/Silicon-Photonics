'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { chapters } from '@/lib/content';
import { connectJourneyMedia } from '@/lib/journey-media';
import { Footer, Header, SourcesButton } from './chrome';

const CLIP_END = 20 + 1 / 24;
const STILL_VIEW = '(prefers-reduced-motion: reduce), (max-height: 34rem)';

function subscribeToStillView(notify: () => void) {
  const media = window.matchMedia(STILL_VIEW);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}

function chapterAt(time: number) {
  return chapters.findLastIndex((chapter) => chapter.time <= time);
}

function still(index: number) {
  return `/journey/chapter-${index}.webp`;
}

function ChapterCopy({ index }: { index: number }) {
  const { label, title, body, optical } = chapters[index];
  const Heading = index === 0 ? 'h1' : 'h2';

  return (
    <>
      <p className={optical ? 'journey-topic optical' : 'journey-topic'}>{label}</p>
      <Heading>
        {title.map((line) => (
          <span className="journey-title-line" key={line}><span>{line}</span></span>
        ))}
      </Heading>
      <p className="journey-description">{body}</p>
    </>
  );
}

export function Story() {
  const stillView = useSyncExternalStore(
    subscribeToStillView,
    () => window.matchMedia(STILL_VIEW).matches,
    () => false,
  );
  const areaRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);
  const [overlay, setOverlay] = useState(true);

  useEffect(() => {
    const area = areaRef.current;
    const stage = stageRef.current;
    const progress = progressRef.current;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (stillView || !area || !stage || !progress || !video || !canvas) return;

    let chapter = -1;
    let requestedTime = 0;
    let state: 'waiting' | 'video' | 'stills' = 'waiting';
    let headerOverlay: boolean | undefined;

    function showChapter(time: number) {
      const index = chapterAt(time);
      if (index === chapter) return;
      chapter = index;
      setActive(index);
    }

    const frameWidth = canvas.getBoundingClientRect().width;
    if (frameWidth === 0) return;
    const source = frameWidth * window.devicePixelRatio > 1280 ? '1080' : '720';
    const media = connectJourneyMedia(video, canvas, `/journey/seedance-${source}.mp4`, (time) => {
      state = 'video';
      canvas.dataset.ready = 'true';
      showChapter(time);
    }, () => {
      state = 'stills';
      delete canvas.dataset.ready;
      showChapter(requestedTime);
    });

    const sync = (trigger: ScrollTrigger) => {
      requestedTime = trigger.progress * CLIP_END;
      const showOverlay = trigger.progress < 1;
      if (showOverlay !== headerOverlay) {
        headerOverlay = showOverlay;
        setOverlay(showOverlay);
      }
      progress.style.transform = `scaleX(${trigger.progress})`;
      if (state !== 'video') showChapter(requestedTime);
      if (state !== 'stills') media.seek(requestedTime);
    };

    gsap.registerPlugin(ScrollTrigger);
    const trigger = ScrollTrigger.create({
      trigger: area,
      start: () => `top top+=${getComputedStyle(stage).top}`,
      end: 'bottom bottom',
      onUpdate: sync,
      onRefresh: sync,
    });
    triggerRef.current = trigger;
    sync(trigger);

    return () => {
      trigger.kill();
      triggerRef.current = null;
      media.dispose();
      delete canvas.dataset.ready;
    };
  }, [stillView]);

  function jump(index: number) {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const time = chapters[index].time + (index === 0 ? 0 : 0.06);
    const top = trigger.start + (trigger.end - trigger.start) * time / CLIP_END;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  return (
    <>
      <Header cinematic={!stillView && overlay} />
      <main className="journey">
        <noscript><style>{'.journey-scroll{display:none!important}.journey-stills{display:block!important}'}</style></noscript>
        <div className="journey-scroll" ref={areaRef}>
          <section className="journey-stage" ref={stageRef} aria-label="Scroll through the photonic chip">
            <div className="journey-visual">
              <div className="journey-media">
                {/* The opening still stays under later images and the canvas during loading. */}
                {/* eslint-disable @next/next/no-img-element -- pre-encoded stills share the canvas framing */}
                <img className="journey-frame" src="/journey/opening.webp" alt="" fetchPriority="high" width={1920} height={1080} />
                {active > 0 && <img className="journey-frame" src={still(active)} alt="" width={1280} height={720} />}
                {/* eslint-enable @next/next/no-img-element */}
                <video className="journey-decoder" ref={videoRef} muted playsInline preload="auto" tabIndex={-1} aria-hidden="true" />
                <canvas className="journey-frame journey-canvas" ref={canvasRef} aria-hidden="true" />
                <button className="journey-scroll-prompt" type="button" onClick={() => jump(1)} aria-controls="journey-copy">
                  {active === 0 ? 'Scroll to explore' : 'Package overview'}
                  {active > 1 ? <ArrowUp size={14} aria-hidden="true" /> : <ArrowDown size={14} aria-hidden="true" />}
                </button>
              </div>
              <div className="journey-copy" id="journey-copy" aria-live="polite">
                <div className="journey-reveal" key={active}>
                  <ChapterCopy index={active} />
                </div>
                {active === chapters.length - 1 && (
                  <Link className="primary-button journey-cta" href="/explore">
                    Open the 3D explorer <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
            <div className="journey-controls">
              <span className="journey-disclosure">Conceptual visualization</span>
              <nav className="journey-chapters" aria-label="Journey chapters">
                {chapters.map((chapter, index) => (
                  <button type="button" key={chapter.label} onClick={() => jump(index)} aria-label={chapter.label}
                    title={chapter.label} aria-current={index === active ? 'step' : undefined} aria-controls="journey-copy">
                    <span />
                  </button>
                ))}
              </nav>
              <Link href="/explore" className="journey-skip">
                Skip to the explorer <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <div className="journey-progress" aria-hidden="true"><div ref={progressRef} /></div>
          </section>
        </div>
        <section className="journey-stills" aria-label="Illustrated photonics journey">
          <div className="journey-stills-header">
            <span className="journey-disclosure">Conceptual visualization</span>
            <Link href="/explore" className="journey-skip">Skip to the explorer <ArrowUpRight size={14} aria-hidden="true" /></Link>
          </div>
          {chapters.map((chapter, index) => (
            <article key={chapter.label} className="journey-still">
              <div className="journey-still-image">
                {/* eslint-disable-next-line @next/next/no-img-element -- pre-encoded local still */}
                <img src={still(index)} alt="" width={1280} height={720} loading={index === 0 ? 'eager' : 'lazy'} />
                <span aria-hidden="true">3D Visual</span>
              </div>
              <div className="journey-still-copy"><ChapterCopy index={index} /></div>
            </article>
          ))}
        </section>
        <section className="journey-end">
          <div>
            <h2>Get closer to the chip.</h2>
            <p>Rotate the package, separate its layers, and follow a wavelength from laser to receiver.</p>
          </div>
          <div className="journey-end-actions">
            <Link className="primary-button" href="/explore">Open the 3D explorer <ArrowUpRight size={17} aria-hidden="true" /></Link>
            <SourcesButton />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
