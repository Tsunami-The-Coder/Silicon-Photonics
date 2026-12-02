import type { PartId } from './content';

export type PartPhoto = {
  src: string;
  thumbnail: string;
  alt: string;
  caption: string;
  credit: string;
  sourceUrl: string;
  licenseUrl?: string;
};

const bondedPackage = {
  src: '/explorer/bonded-package.webp',
  alt: 'Three views of a fabricated photonic assembly. The left shows the mounted electronic and photonic dies with a fiber array. The right shows the copper pillar bonds in two microscope views.',
  credit: 'Lee Carroll et al., Photonic Packaging, Fig. 12 (2016)',
  sourceUrl: 'https://www.mdpi.com/2076-3417/6/12/426#fig_body_display_applsci-06-00426-f012',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
};

// Images supplied for this explorer. Full figures are retained for context.
export const partPhotos: Readonly<Partial<Record<PartId, PartPhoto>>> = {
  engine: {
    ...bondedPackage,
    thumbnail: '/explorer/engine-thumb.webp',
    caption: 'Panel (a) shows a fabricated optical assembly. The electronic die (EIC) sits on top of the silicon photonic die (Si-PIC). In the interactive model, the dies sit side by side.',
  },
  eic: {
    ...bondedPackage,
    thumbnail: '/explorer/engine-thumb.webp',
    caption: 'Find the electronic die outlined in panel (a). Panel (b) shows where that die meets the photonic die.',
  },
  bumps: {
    ...bondedPackage,
    thumbnail: '/explorer/bumps-thumb.webp',
    caption: 'Panels (b) and (c) show copper pillars and solder connecting the electronic and photonic dies. The 25 µm dimension belongs to this device.',
  },
  fibers: {
    ...bondedPackage,
    thumbnail: '/explorer/fibers-thumb.webp',
    caption: 'At upper left in panel (a), the annotation traces the fiber array to the photonic die. The colors mark the fibers for the figure.',
  },
  ring: {
    src: '/explorer/microring-sem.webp',
    thumbnail: '/explorer/tx-ring-thumb.webp',
    alt: 'Scanning electron micrograph of a ring modulator next to an optical bus waveguide, with nearby analog and digital electronics and a 5 µm scale bar.',
    caption: 'Look for the thin bus running beside the circular modulator. The 5 µm scale bar gives a sense of its size. This research chip integrates the photonic and electronic devices on the same die.',
    credit: 'Amir H. Atabaki et al., Nature, Fig. 1c (2018), detail supplied by the user',
    sourceUrl: 'https://www.nature.com/articles/s41586-018-0028-z',
  },
  detector: {
    src: '/explorer/coherent-pic.webp',
    thumbnail: '/explorer/ge-thumb.webp',
    alt: 'Diagram and microscope images of a silicon photonic transmitter, with a germanium photodetector labeled in the middle image of panel (c).',
    caption: 'The middle micrograph in panel (c) shows a germanium photodetector next to a drop port. In this transmitter, the detector monitors the circuit. In the interactive receiver, a detector converts incoming data light to photocurrent.',
    credit: 'Alireza Geravand et al., Nature Photonics, Fig. 4 (2025), figure supplied by the user',
    sourceUrl: 'https://www.nature.com/articles/s41566-025-01686-1',
  },
};
