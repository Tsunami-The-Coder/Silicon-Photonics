export type PartId = 'gpu'|'engine'|'bumps'|'interposer'|'substrate'|'laser'|'fibers'|'eic'|'soi'|'waveguide'|'ring'|'receiveFilter'|'wdm'|'detector';
export type ViewMode = 'package'|'circuit';
export const channels = [
  {name:'λ₁', wavelength:1548, color:'#68caff'},
  {name:'λ₂', wavelength:1550, color:'#6de1bc'},
  {name:'λ₃', wavelength:1552, color:'#ffc56d'},
  {name:'λ₄', wavelength:1554, color:'#b69aff'},
];
export const sources = [
  {id:'guide',title:'Silicon Photonics — Engineering Field Guide',detail:'User-provided, 75-page educational guide and its machine-readable companion. Page numbers in the inspector refer to this guide. Numerical examples are illustrative.',url:null},
  {id:'imec',title:'imec · Silicon photonics foundry services',detail:'SOI platforms, silicon waveguides, ring modulators, germanium detectors and coupling interfaces.',url:'https://www.imeciclink.com/en/asic-fabrication/silicon-photonics-foundry-services'},
  {id:'packaging',title:'imec · Interfacing silicon photonics for CPO',detail:'Active photonic dies, packaging, optical redistribution and precision fiber coupling.',url:'https://www.imec-int.com/en/articles/interfacing-silicon-photonics-high-density-co-packaged-optics'},
  {id:'roadmap',title:'Shekhar et al. · Silicon photonics roadmap',detail:'Nature Communications 15, 751 (2024). Devices, integration and system-level challenges.',url:'https://www.nature.com/articles/s41467-024-44750-0'},
  {id:'ayar',title:'Ayar Labs · Co-packaged optical I/O',detail:'A commercial example of optical engines and external light sources. This scene is a generic teaching model.',url:'https://ayarlabs.com/products/'},
  {id:'ucsb',title:'UCSB Bowers group · Photodetectors',detail:'Why germanium is useful as an infrared absorbing material in silicon photonics.',url:'https://optoelectronics.ece.ucsb.edu/index.php/research'},
];
type Part = {name:string;short:string;kind:string;intro:string;mechanism:string;tradeoff:string;pages:string;source:string;view:ViewMode};
export const parts: Record<PartId,Part> = {
  gpu:{name:'Compute die',short:'GPU / ASIC',kind:'ELECTRONIC COMPUTATION',intro:'The processor performs arithmetic and logic with electronic circuits. Its optical engines help move data to other systems.',mechanism:'Electrical interfaces carry data over short package connections to nearby drivers and optical modulators.',tradeoff:'Compute heat, power delivery, memory and software still matter. Optical I/O does not turn this GPU into an all-optical computer.',pages:'4–6, 39, 50',source:'roadmap',view:'package'},
  engine:{name:'Optical I/O engine',short:'Optical engines',kind:'ELECTRICAL ↔ OPTICAL',intro:'A small optical engine sits beside the compute die in the same package. It combines photonic devices with supporting electronics.',mechanism:'Its PIC handles guided light; drivers and receiver electronics connect that optical circuit to the processor. Engines can support both TX and RX.',tradeoff:'PICs and EICs can be adjacent, stacked or co-integrated. The side-by-side layout shown here is one illustrative architecture.',pages:'38–41',source:'packaging',view:'package'},
  bumps:{name:'Microbump array',short:'Microbumps',kind:'FINE-PITCH CONNECTIONS',intro:'Tiny metal contacts electrically join dies to the interposer. This repeated contact array is greatly enlarged so it can be seen.',mechanism:'Contacts provide signal and power paths between semiconductor dies and the package routing beneath them.',tradeoff:'Contact pitch, alignment, reliability and assembly yield constrain real multi-die packages. Light does not travel through these metal bumps.',pages:'40–41',source:'packaging',view:'package'},
  interposer:{name:'Electrical interposer',short:'Interposer',kind:'DENSE PACKAGE ROUTING',intro:'An intermediate routing layer provides fine connections between the compute die and its neighboring engines.',mechanism:'Metal traces carry short electrical signals between dies. Our model chooses a silicon interposer for a 2.5D package.',tradeoff:'Not every CPO assembly uses this stack. Other interposers can also contain optical routing; this one is labeled electrical.',pages:'39–40',source:'packaging',view:'package'},
  substrate:{name:'Package substrate',short:'Package substrate',kind:'SUPPORT & BOARD INTERFACE',intro:'The broad base supports the multi-die assembly and connects package signals and power to the board beneath it.',mechanism:'Layered conductors and dielectric materials route electrical connections through the package.',tradeoff:'This substrate is different from the silicon handle inside a photonic die. An exploded drawing exaggerates spacing between these layers.',pages:'39–41',source:'packaging',view:'package'},
  laser:{name:'External laser source',short:'External laser',kind:'CONTINUOUS-WAVE CARRIER',intro:'An external module supplies several steady infrared wavelengths. It provides the optical carriers; the data is encoded later.',mechanism:'Laser light enters an optical engine through a supply fiber and coupler. An electrically controlled modulator changes that light to carry data.',tradeoff:'External lasers separate source heat from the hot processor package. Other systems use hybrid or integrated laser arrangements.',pages:'17–18, 33, 39',source:'ayar',view:'package'},
  fibers:{name:'Optical fibers',short:'Fibers & couplers',kind:'OFF-PACKAGE LIGHT PATHS',intro:'Fibers carry light between the source, package and remote systems. Supply, transmit and receive are separate paths in this example.',mechanism:'A chip-edge taper matches the small on-chip optical mode to the larger fiber mode. WDM channels can share a single fiber.',tradeoff:'Alignment, reflections, connector loss and polarization affect real links. Bright colors are false-color channel identifiers.',pages:'26, 28, 41, 43',source:'packaging',view:'package'},
  eic:{name:'Supporting electronics',short:'Driver / receiver',kind:'CONTROL & DATA RECOVERY',intro:'Electronics drive the modulators and process the small currents coming from photodetectors.',mechanism:'On TX, drivers produce electrical modulation waveforms. On RX, TIAs convert photocurrent to voltage and further circuits recover symbols.',tradeoff:'Lasers, drivers, receivers, heaters and controls all contribute to total link power. The optical devices alone are not a complete transceiver.',pages:'21, 30, 33–34, 38',source:'roadmap',view:'package'},
  soi:{name:'Silicon-on-insulator',short:'SOI layer stack',kind:'INSIDE THE PHOTONIC DIE',intro:'Thin patterned device silicon sits over buried silicon dioxide, supported by a thicker silicon handle.',mechanism:'The refractive-index contrast between silicon and surrounding oxide supports guided modes. BOX helps isolate them from the handle.',tradeoff:'220 nm silicon over 2 μm BOX is an example foundry stack, not a universal dimension. Our layers are separated and thickened for clarity.',pages:'10–13, 44',source:'imec',view:'circuit'},
  waveguide:{name:'Silicon waveguide',short:'Waveguide',kind:'A CONFINED OPTICAL MODE',intro:'A patterned silicon structure guides an infrared electromagnetic field along the circuit.',mechanism:'The field is concentrated near the high-index core, with an evanescent tail in the surrounding dielectric. It is not a visible ball bouncing in a trench.',tradeoff:'Bends, roughness, absorption and transitions introduce loss. The animated dots are slowed signal markers, not individual photons.',pages:'10–16',source:'imec',view:'circuit'},
  ring:{name:'Transmit ring modulator',short:'TX modulator',kind:'ELECTRICALLY CONTROLLED RESONANCE',intro:'A closed waveguide lies close to a bus. At selected wavelengths, evanescent coupling and round-trip phase create resonance.',mechanism:'Electrical drive changes the ring response, changing transmitted optical intensity at its assigned carrier wavelength and encoding symbols.',tradeoff:'Compact resonant devices are sensitive to temperature and fabrication variation. Heaters and feedback may keep the resonance aligned.',pages:'21, 23–25, 27, 42',source:'imec',view:'circuit'},
  receiveFilter:{name:'Receive ring filter',short:'RX filter',kind:'ONE WAVELENGTH → DROP GUIDE',intro:'A resonant receive ring selects one wavelength from the incoming shared bus.',mechanism:'The matching wavelength couples from the bus into the ring and then into a separate drop guide toward a germanium detector. Other wavelengths continue along the bus.',tradeoff:'The filter selects an existing data channel. Its resonance must stay aligned with that channel as temperature and fabrication vary.',pages:'23–28, 31',source:'imec',view:'circuit'},
  wdm:{name:'Wavelength multiplexing',short:'WDM channels',kind:'MANY CHANNELS · ONE GUIDE',intro:'Several independently modulated wavelengths share one optical path, then wavelength-selective filters separate them at the receiver.',mechanism:'Toggle λ₁–λ₄ to follow individual channels. The colored strands are drawn apart for readability; the wavelengths coexist in the same guide.',tradeoff:'The four wavelengths and 25 Gb/s per channel are teaching examples. 4 × 25 = 100 Gb/s gross line rate, before overheads—not a product specification.',pages:'26–27, 31, 52',source:'roadmap',view:'circuit'},
  detector:{name:'Germanium detector',short:'Ge photodetectors',kind:'OPTICAL POWER → PHOTOCURRENT',intro:'A germanium absorbing region converts received near-infrared light into an electrical current.',mechanism:'Absorption generates electron-hole carriers. The collected photocurrent feeds a TIA and further receiver circuitry that reconstructs symbols.',tradeoff:'Noise, responsivity, bandwidth and saturation matter. A photodiode produces analog current; it does not output finished digital packets.',pages:'29–30, 34, 54',source:'ucsb',view:'circuit'},
};
export const packageParts: PartId[]=['gpu','engine','eic','bumps','interposer','substrate','laser','fibers'];
export const circuitParts: PartId[]=['soi','waveguide','ring','wdm','receiveFilter','detector'];
export const chapters = [
  {
    time: 0,
    label: 'Co-packaged optics',
    title: ['From electrons', 'to photons.'],
    body: 'Processors work with electrical signals. Co-packaged optics brings light close to the chip so it can carry data between systems.',
    optical: false,
  },
  {
    time: 4.5,
    label: 'The package',
    title: ['One package.', 'Many layers.'],
    body: 'The package substrate supports the assembly. An interposer routes short electrical connections between the compute die and its neighboring optical engines.',
    optical: false,
  },
  {
    time: 8.5,
    label: 'The optical engine',
    title: ['Meet the', 'optical engine.'],
    body: 'Driver electronics pass signals from the processor to a separate photonic integrated circuit, or PIC. Its optical devices put that data onto light.',
    optical: false,
  },
  {
    time: 13,
    label: 'Inside the PIC',
    title: ['Inside the PIC.'],
    body: 'Thin, patterned silicon forms waveguides above an insulating oxide layer. Those guides carry light through the photonic circuit.',
    optical: true,
  },
  {
    time: 16,
    label: 'Wavelength division multiplexing',
    title: ['Four wavelengths.', 'One path.'],
    body: 'Electrically driven microrings encode data onto separate wavelengths. The channels can then share one waveguide and one fiber.',
    optical: true,
  },
  {
    time: 18.25,
    label: 'The receiver',
    title: ['Back to', 'electronics.'],
    body: 'At the receiver, germanium photodetectors turn incoming light into electrical current. Receiver electronics amplify the signal and recover the data.',
    optical: true,
  },
];
