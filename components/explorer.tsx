'use client';

import { useCallback, useState, type CSSProperties } from 'react';
import dynamic from 'next/dynamic';
import { ArrowLeft, ArrowRight, ArrowUpRight, Eye, EyeOff, Layers3, Microscope, Pause, Play, Rotate3D, RotateCcw, Scan, Tags } from 'lucide-react';
import { channels, parts, packageParts, circuitParts, sources, type PartId, type ViewMode } from '@/lib/content';
import { partPhotos } from '@/lib/part-photos';
import { useReducedMotion } from '@/lib/use-reduced-motion';
import { Header, Footer } from './chrome';
import type { GuideFocus } from './scene';

const Scene = dynamic(() => import('./scene'), {
  ssr: false,
  loading: () => <div className="scene-loading"><span />Preparing the 3D view</div>,
});

const guideSteps: { title: string; description: string; part: PartId; focus: GuideFocus }[] = [
  { title: 'Find the optical engine', description: 'The optical engine sits beside the compute die on a shared package. Rotate the model to see the electrical interposer below them.', part: 'engine', focus: 'assembly' },
  { title: 'Follow the transmit bus', description: 'The photonic die contains waveguides and electrically driven ring modulators. The rings encode data onto light following the same bus.', part: 'ring', focus: 'pic' },
  { title: 'Follow one channel to the detector', description: 'Incoming light enters from the right. Each receive ring drops one wavelength to a germanium detector. Follow the gold electrical trace from the detector to its amplifier (TIA).', part: 'receiveFilter', focus: 'receive' },
];

const questions = [
  { q: 'Does the photonic die replace the GPU’s electronic computation?', a: 'The GPU computes electronically. Photonic I/O moves information to and from remote systems.' },
  { q: 'Do the four colors need four separate fibers?', a: 'They share one waveguide or fiber through wavelength division multiplexing, or WDM. The colors make invisible infrared channels easier to distinguish.' },
  { q: 'Does a germanium detector output finished digital data?', a: 'It produces analog photocurrent. A TIA and additional receiver circuits amplify the signal and recover the symbols.' },
];

export function Explorer() {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<ViewMode>('package');
  const [selected, setSelected] = useState<PartId>('gpu');
  const [explode, setExplode] = useState(.38);
  const [lift, setLift] = useState(0);
  const [hidden, setHidden] = useState<PartId[]>([]);
  const [active, setActive] = useState(channels.map(() => true));
  const [playing, setPlaying] = useState(true);
  const [labels, setLabels] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [top, setTop] = useState(false);
  const [reset, setReset] = useState(0);
  const [guide, setGuide] = useState<number | null>(null);
  const [focus, setFocus] = useState<GuideFocus>();
  const current = parts[selected];
  const ids = mode === 'package' ? packageParts : circuitParts;
  const step = guide === null ? undefined : guideSteps[guide];
  const count = active.filter(Boolean).length;
  const partHidden = hidden.includes(selected) || (selected === 'eic' && hidden.includes('engine'));
  const canLift = mode === 'circuit' ? selected === 'soi' : selected !== 'fibers' && selected !== 'laser';
  const reference = sources.find((source) => source.id === current.source)?.url;

  const select = useCallback((id: PartId) => {
    setSelected(id);
    setLift(0);
  }, []);

  function changeMode(next: ViewMode) {
    if (next === mode) return;
    setMode(next);
    select(next === 'package' ? 'engine' : 'soi');
    setGuide(null);
    setFocus(undefined);
    setTop(false);
  }

  function showGuide(index: number) {
    const next = guideSteps[index];
    setGuide(index);
    setMode(parts[next.part].view);
    setFocus(next.focus);
    setTop(false);
    setAutoRotate(false);
    select(next.part);
    setHidden((previous) => previous.filter((part) => part !== next.part));
  }

  function resetAll() {
    setExplode(.38);
    setLift(0);
    setHidden([]);
    setActive(channels.map(() => true));
    setPlaying(true);
    setLabels(true);
    setAutoRotate(false);
    setTop(false);
    setFocus(undefined);
    setGuide(null);
    setReset((value) => value + 1);
  }

  return (
    <>
      <Header explorer />
      <main className="lab">
        <header className="lab-intro">
          <div>
            <h1>Explore the chip.</h1>
            <p>Rotate the model or select a component to see how it works.</p>
          </div>
          <button className="outline-button lab-guide-toggle" type="button" aria-expanded={guide !== null}
            onClick={() => guide === null ? showGuide(0) : setGuide(null)}>
            {guide === null ? 'Start guide' : 'Exit guide'}
            {guide === null && <ArrowRight size={15} aria-hidden="true" />}
          </button>
        </header>

        {guide !== null && step && (
          <section className="lab-guide" aria-label="Explorer guide">
            <div aria-live="polite">
              <span className="lab-kicker">Step {guide + 1} of {guideSteps.length}</span>
              <h2>{step.title}</h2>
              <p>{step.description}</p>
            </div>
            <div className="lab-guide-actions">
              <button className="outline-button" disabled={guide === 0} onClick={() => showGuide(guide - 1)}>
                <ArrowLeft size={14} aria-hidden="true" /> Back
              </button>
              <button className="primary-button" onClick={() => guide + 1 === guideSteps.length ? setGuide(null) : showGuide(guide + 1)}>
                {guide + 1 === guideSteps.length ? 'Finish guide' : 'Next step'} <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        <div className="lab-workspace">
          <section className="lab-model" aria-label="Interactive 3D model">
            <div className="lab-toolbar">
              <div className="lab-mode" role="group" aria-label="Model scale">
                <button aria-pressed={mode === 'package'} onClick={() => changeMode('package')}><Layers3 size={15} aria-hidden="true" /> Package</button>
                <button aria-pressed={mode === 'circuit'} onClick={() => changeMode('circuit')}><Microscope size={15} aria-hidden="true" /> Inside the PIC</button>
              </div>
              <div className="lab-tools" role="group" aria-label="Camera and labels">
                <button title="Reset camera and controls" aria-label="Reset camera and controls" onClick={resetAll}><RotateCcw size={16} /></button>
                <button title="Top view" aria-label="Top view" aria-pressed={top} onClick={() => { setTop(!top); setFocus(undefined); }}><Scan size={16} /></button>
                <button title="Toggle labels" aria-label="Toggle labels" aria-pressed={labels} onClick={() => setLabels(!labels)}><Tags size={16} /></button>
                <button title="Auto rotate" aria-label="Auto rotate" aria-pressed={autoRotate && !reduced} disabled={reduced}
                  onClick={() => setAutoRotate(!autoRotate)}><Rotate3D size={16} /></button>
              </div>
            </div>

            <div className="lab-canvas">
              <Scene mode={mode} selected={selected} onSelect={select} explode={explode} lift={lift}
                hidden={hidden} activeChannels={active} labels={labels} playing={playing && !reduced}
                autoRotate={autoRotate} resetToken={reset} top={top} focus={focus} reducedMotion={reduced}
                photo={partPhotos[selected]} />
            </div>

            <div className="lab-model-caption">
              <span>{mode === 'package' ? 'Conceptual assembly · Not to scale' : 'Magnified circuit · Device dimensions exaggerated'}</span>
              <span>Drag to orbit · Scroll or pinch to zoom</span>
            </div>
          </section>

          <aside className="lab-sidebar" aria-label="Component explorer">
            <nav className="lab-parts" aria-label="Components">
              <h2>{mode === 'package' ? 'Package components' : 'Photonic circuit components'}</h2>
              <div className="lab-part-options">
                {ids.map((id) => (
                  <button key={id} type="button" aria-pressed={selected === id} onClick={() => select(id)}>
                    {parts[id].short}{hidden.includes(id) && <EyeOff size={13} aria-label="Hidden from model" />}
                  </button>
                ))}
              </div>
            </nav>

            <section className="lab-inspector" aria-label="Selected component">
              <div aria-live="polite" aria-atomic="true">
                <p className="lab-kicker">{current.kind}</p>
                <h2>{current.name}</h2>
                <p>{current.intro}</p>
              </div>
              <details open><summary>How it works</summary><p>{current.mechanism}</p></details>
              <details><summary>Engineering trade-off</summary><p>{current.tradeoff}</p></details>
              <div className="lab-part-actions">
                <button className="outline-button" type="button" onClick={() => setHidden((previous) => partHidden
                  ? previous.filter((id) => id !== selected && !(selected === 'eic' && id === 'engine'))
                  : [...previous, selected])}>
                  {partHidden ? <Eye size={15} /> : <EyeOff size={15} />}
                  {partHidden ? 'Show component' : 'Hide component'}
                </button>
                {canLift && (
                  <div>
                    <label htmlFor="lift">Lift selected {mode === 'package' ? 'layer' : 'SOI stack'} <output htmlFor="lift">{lift.toFixed(1)}</output></label>
                    <input id="lift" type="range" min="0" max="3" step=".1" value={lift} disabled={partHidden}
                      onChange={(event) => setLift(Number(event.target.value))} />
                  </div>
                )}
              </div>
              <div className="lab-references">
                <span>Field guide pp. {current.pages}</span>
                {reference && <a href={reference} target="_blank" rel="noreferrer">Primary reference <ArrowUpRight size={13} aria-hidden="true" /></a>}
              </div>
              <button className="outline-button lab-scale-link" onClick={() => changeMode(mode === 'package' ? 'circuit' : 'package')}>
                {mode === 'package' ? 'Go inside the photonic die' : 'Return to the package'} <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            </section>
          </aside>
        </div>

        <section className="lab-controls" aria-label="Assembly and optical signal controls">
          <div className="lab-separation">
            <label htmlFor="explode">Separate the layers <output htmlFor="explode">{Math.round(explode * 100)}%</output></label>
            <input type="range" id="explode" min="0" max="100" value={Math.round(explode * 100)}
              onChange={(event) => setExplode(Number(event.target.value) / 100)} />
          </div>
          <div>
            <div className="lab-control-heading">Wavelength channels <span>{count} active</span></div>
            <div className="lab-channels">
              {channels.map((channel, index) => (
                <button key={channel.name} aria-label={`${channel.name} ${channel.wavelength} nanometers`} aria-pressed={active[index]}
                  style={{ '--channel': channel.color } as CSSProperties}
                  onClick={() => setActive((previous) => previous.map((value, i) => i === index ? !value : value))}>
                  <i aria-hidden="true" />{channel.name} <span>{channel.wavelength} nm</span>
                </button>
              ))}
            </div>
          </div>
          <button className="outline-button lab-play" onClick={() => setPlaying(!playing)} disabled={reduced}>
            {playing && !reduced ? <Pause size={15} /> : <Play size={15} />}
            {reduced ? 'Reduced motion' : playing ? 'Pause light' : 'Animate light'}
          </button>
        </section>

        <section className="lab-learning" aria-label="Understanding the optical link">
          <div>
            <h2>Follow the signal</h2>
            <dl className="lab-signal">
              <div><dt>Transmit</dt><dd>Driver → Ring modulator → Shared optical link</dd></div>
              <div><dt>Receive</dt><dd>Ring filter → Ge detector → Electrical amplifier (TIA)</dd></div>
            </dl>
            <p className="lab-capacity"><strong>{count} × 25 Gb/s = {count * 25} Gb/s gross</strong> in this example.</p>
          </div>
          <div className="lab-questions">
            <h2>Check your understanding</h2>
            {questions.map(({ q, a }) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
