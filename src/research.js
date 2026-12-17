// Fictional student projects inspired by Caltech faculty research. Keep each
// subject in student ID order so a student's project survives schedule changes.
export const research = {
  Physics: [
    [
      'Rana Adhikari',
      'I’m comparing LIGO’s strain spectrum with seismometer data. If the peaks line up, we might be seeing ocean waves shaking the mirrors.',
      'https://www.pma.caltech.edu/people/rana-adhikari',
    ],
    [
      'Jamie Bock',
      'I’m fitting spectral templates to SPHEREx data to estimate galaxy redshifts. Then I can turn a flat sky map into a 3D one.',
      'https://www.pma.caltech.edu/people/james-j-jamie-bock',
    ],
    [
      'Fiona Harrison',
      'I’m fitting the high-energy cutoff in NuSTAR spectra. It tells me how hot the electrons are in a black hole’s corona.',
      'https://www.pma.caltech.edu/people/fiona-a-harrison',
    ],
    [
      'David Hsieh',
      'I’m rotating a crystal under polarized light and plotting its second harmonic. The lobes in that plot tell me which symmetries the crystal lost.',
      'https://www.pma.caltech.edu/people/david-hsieh',
    ],
    [
      'Nick Hutzler',
      'I’m modeling how an electron electric dipole moment would shift molecular energy levels. The signal should flip when I reverse the electric field.',
      'https://www.pma.caltech.edu/people/nicholas-r-nick-hutzler',
    ],
    [
      'Lee McCuller',
      'I’m plotting LIGO’s quantum noise against the squeezing angle. The setting that quiets photon shot noise can make radiation pressure noise worse.',
      'https://www.pma.caltech.edu/people/lee-p-mcculler',
    ],
    [
      'Ryan Patterson',
      'I’m comparing neutrino energy spectra at two detectors. The dip in the far detector’s spectrum helps me estimate the mass-squared splitting.',
      'https://www.pma.caltech.edu/people/ryan-b-patterson',
    ],
    [
      'Oskar Painter',
      'I’m simulating sideband cooling in an optomechanical cavity. I’m tracking how many phonons are left in the vibrating beam.',
      'https://www.aphms.caltech.edu/people/opainter',
    ],
    [
      'John Preskill',
      'I’m simulating a surface code. I only get the error syndrome, so I have to infer which qubits flipped without measuring the encoded state.',
      'https://www.pma.caltech.edu/people/john-p-preskill',
    ],
    [
      'David Hitlin',
      'I’m fitting the decay-time distributions of neutral B mesons and their antiparticles. A difference in the curves can reveal CP violation.',
      'https://www.pma.caltech.edu/people/david-g-hitlin',
    ],
  ],
  Biology: [
    [
      'Michael Dickinson',
      'I’m tracking wing rotation in high-speed videos of fruit flies. I want to see how a tiny left-right asymmetry generates enough torque to bank.',
      'https://www.bbe.caltech.edu/people/michael-h-dickinson',
    ],
    [
      'Elizabeth Hong',
      'I’m comparing odor responses across glomeruli in a fly’s antennal lobe. Does a mixture look like the sum of its ingredients?',
      'https://www.bbe.caltech.edu/people/elizabeth-j-hong',
    ],
    [
      'David Prober',
      'I’m fitting sleep-bout distributions in zebrafish. Two fish can sleep the same total time and still have wildly different rates of waking up.',
      'https://www.bbe.caltech.edu/people/david-prober',
    ],
    [
      'Yuki Oka',
      'I’m comparing the timing of thirst-neuron activity with changes in blood osmolarity. The neural signal drops surprisingly early.',
      'https://neuroscience.caltech.edu/people/yuki-oka',
    ],
    [
      'Elliot Meyerowitz',
      'I’m mapping auxin peaks around the shoot apical meristem. I want to predict where the next leaf will emerge from the spacing between peaks.',
      'https://www.bbe.caltech.edu/people/elliot-meyerowitz',
    ],
    [
      'David Chan',
      'I’m annotating mitochondrial fusion and fission events in time-lapse images. I keep mistaking two mitochondria crossing for a merger.',
      'https://www.bbe.caltech.edu/people/david-c-chan',
    ],
    [
      'Marianne Bronner',
      'I’m tracing neural crest cell trajectories in embryo images. I’m measuring how long each cell keeps its direction as it migrates.',
      'https://www.bbe.caltech.edu/people/marianne-bronner',
    ],
    [
      'Markus Meister',
      'I’m plotting retinal ganglion cell firing rates against motion angle. Some tuning curves are so sharp I can almost guess which way the dot went.',
      'https://neuroscience.caltech.edu/people/markus-meister',
    ],
    [
      'Joseph Parker',
      'I’m comparing cuticular hydrocarbon profiles of rove beetles and their host ants. I want to know how close the chemical mimicry gets.',
      'https://www.bbe.caltech.edu/people/joseph-parker',
    ],
    [
      'Alina Patke',
      'I’m fitting circadian rhythms to sleep records. I’m curious how a small change in the clock’s intrinsic period shifts bedtime over a week.',
      'https://www.bbe.caltech.edu/people/alina-patke',
    ],
  ],
  Math: [
    [
      'David Conlon',
      'I’m working out a Ramsey bound for two-colorings of complete graphs. Try drawing six dots and avoiding a monochromatic triangle.',
      'https://www.pma.caltech.edu/people/david-conlon',
    ],
    [
      'Tom Graber',
      'I’m using intersection theory to count rational plane cubics through eight general points. The tricky part is accounting for degenerate curves.',
      'https://www.pma.caltech.edu/people/thomas-b-graber',
    ],
    [
      'Tom Hutchcroft',
      'I’m simulating bond percolation on a square lattice. I want to see how the crossing probability sharpens near the critical threshold as the grid grows.',
      'https://www.pma.caltech.edu/people/thomas-m-hutchcroft',
    ],
    [
      'Philip Isett',
      'I’m studying Onsager’s conjecture for the Euler equations. Why does one-third keep showing up as the critical Hölder exponent for energy conservation?',
      'https://www.pma.caltech.edu/people/philip-phil-isett',
    ],
    [
      'Nikolai Makarov',
      'I’m estimating harmonic measure on a jagged boundary. Brownian paths keep hitting the tips and almost never reach the deep inlets.',
      'https://www.pma.caltech.edu/people/nikolai-makarov',
    ],
    [
      'Elena Mantovan',
      'I’m comparing Newton strata in a Shimura variety reduced modulo a prime. I’m trying to work out which strata meet along their boundaries.',
      'https://www.pma.caltech.edu/people/elena-mantovan',
    ],
    [
      'Matilde Marcolli',
      'I’m tracing geodesics through the Farey tessellation. The lengths of the left and right turn sequences encode continued fraction digits.',
      'https://www.pma.caltech.edu/people/matilde-marcolli',
    ],
    [
      'Yi Ni',
      'I’m computing knot Floer homology for knots with the same Alexander polynomial. The extra grading can tell them apart.',
      'https://www.pma.caltech.edu/people/yi-ni',
    ],
    [
      'Joel Tropp',
      'I’m testing the Johnson–Lindenstrauss bound on random projections. How few dimensions can I keep before pairwise distances drift by ten percent?',
      'https://www.cms.caltech.edu/people/jtropp',
    ],
    [
      'Andrew Stuart',
      'I’m solving a Bayesian inverse problem for the heat equation. I’m mapping where the source could be given a few noisy temperature readings.',
      'https://www.cms.caltech.edu/people/astuart',
    ],
  ],
  'Computer science': [
    [
      'Katie Bouman',
      'I’m reconstructing black hole images from interferometric closure phases. I change the image prior to see whether the ring diameter holds up.',
      'https://www.pma.caltech.edu/people/katie-bouman',
    ],
    [
      'Anima Anandkumar',
      'I’m testing a Fourier neural operator on weather forecasts. I’m tracking how fast small errors in the initial wind field shift a storm’s path.',
      'https://neuroscience.caltech.edu/people/anima-anandkumar',
    ],
    [
      'Pietro Perona',
      'I’m measuring recall on camera-trap images as animals get more occluded. A few branches can really throw off the classifier.',
      'https://www.eas.caltech.edu/people/perona',
    ],
    [
      'Urmila Mahadev',
      'I’m studying interactive proofs for quantum computations. How can a classical verifier check that a device measured in the requested basis?',
      'https://www.cms.caltech.edu/people/umahadev',
    ],
    [
      'Adam Wierman',
      'I’m scheduling flexible computing jobs against hourly grid carbon intensity. I’m measuring how much we can cut emissions with a fixed deadline.',
      'https://ist.caltech.edu/people/adam-wierman',
    ],
    [
      'Yisong Yue',
      'I’m fitting a trajectory model to basketball tracking data. When someone cuts to the basket, how uncertain is the defender’s next move?',
      'https://www.cms.caltech.edu/people/yyue',
    ],
    [
      'Georgia Gkioxari',
      'I’m reconstructing a 3D mesh from one image. I render the chair from a new angle to see where the model guessed the hidden geometry wrong.',
      'https://www.cms.caltech.edu/people/georgia-gkioxari',
    ],
    [
      'Chris Umans',
      'I’m studying randomness extractors. I’m trying to bound how many nearly uniform bits we can get from a source with limited min-entropy.',
      'https://www.cms.caltech.edu/people/umans',
    ],
    [
      'Steven Low',
      'I’m optimizing EV charging schedules under transformer capacity limits. My objective is to flatten the evening peak while meeting departure times.',
      'https://www.eas.caltech.edu/people/slow',
    ],
    [
      'Lior Pachter',
      'I’m comparing single-cell RNA expression maps. I want to see which cell clusters stay together when I change the normalization.',
      'https://www.bbe.caltech.edu/people/lior-s-pachter',
    ],
  ],
  Chemistry: [
    [
      'Frances Arnold',
      'I’m reading a directed evolution paper and plotting enzyme turnover against thermal stability. I want to see where the two traits diverge.',
      'https://cce.caltech.edu/faculty/frances-h-arnold',
    ],
    [
      'Harry Gray',
      'I’m plotting electron transfer rates against donor–acceptor distance in proteins. The outliers might tell me where electrons hop through intermediate sites.',
      'https://cce.caltech.edu/faculty/harry-b-gray',
    ],
    [
      'Brian Stoltz',
      'I’m comparing transition states for asymmetric allylic alkylation. A tiny energy difference decides which quaternary stereocenter we get.',
      'https://cce.caltech.edu/faculty/brian-m-stoltz',
    ],
    [
      'Sarah Reisman',
      'I’m working through a natural product retrosynthesis. I’m trying to find a ring closure that sets two adjacent stereocenters in one step.',
      'https://cce.caltech.edu/faculty/sarah-e-reisman',
    ],
    [
      'Gregory Fu',
      'I’m comparing enantiomeric excess across nickel-catalyzed cross-couplings. Why does a small change in the ligand flip the preferred product?',
      'https://cce.caltech.edu/faculty/gregory-c-fu',
    ],
    [
      'Jonas Peters',
      'I’m reading vibrational spectra of iron–dinitrogen complexes. A lower nitrogen stretching frequency can tell us the triple bond has weakened.',
      'https://cce.caltech.edu/faculty/jonas-c-peters',
    ],
    [
      'Theodor Agapie',
      'I’m comparing redox potentials of manganese clusters modeled on photosystem II. I’m curious how much the neighboring calcium ion matters.',
      'https://cce.caltech.edu/faculty/theodor-agapie',
    ],
    [
      'Karthish Manthiram',
      'I’m tallying the Faradaic efficiency of CO₂ electrolysis. How much of the current actually goes into the carbon products we want?',
      'https://cce.caltech.edu/faculty/karthish-manthiram',
    ],
    [
      'Mikhail Shapiro',
      'I’m modeling how gas vesicles scatter ultrasound. I want to see when their acoustic response starts to deviate from a straight line.',
      'https://cce.caltech.edu/faculty/mikhail-g-shapiro',
    ],
    [
      'Julia Kornfield',
      'I’m comparing polymer relaxation times with the time it takes a liquid jet to break up. Some threads hang on longer than you’d think.',
      'https://cce.caltech.edu/faculty/julia-a-kornfield',
    ],
  ],
  Astronomy: [
    [
      'Dimitri Mawet',
      'I’m simulating a vortex coronagraph. Even a tiny pointing error lets starlight leak through and drown out the planet.',
      'https://www.pma.caltech.edu/people/dimitri-mawet',
    ],
    [
      'Mansi Kasliwal',
      'I’m fitting multiband light curves of possible kilonovae. I’m looking for a fast fade in blue light while the red emission lingers.',
      'https://www.pma.caltech.edu/people/mansi-m-kasliwal',
    ],
    [
      'Andrew Howard',
      'I’m comparing stellar radial velocities with magnetic activity indicators. If both peak at the rotation period, my planet might be a starspot.',
      'https://www.pma.caltech.edu/people/andrew-w-howard',
    ],
    [
      'Lynne Hillenbrand',
      'I’m fitting the spectra of young stars and measuring excess infrared emission. That extra glow can give away a dusty disk.',
      'https://www.pma.caltech.edu/people/lynne-hillenbrand',
    ],
    [
      'Philip Hopkins',
      'I’m tracking gas in a galaxy simulation after supernova explosions. I want to know how much escapes the halo and how much falls back.',
      'https://www.pma.caltech.edu/people/philip-f-hopkins',
    ],
    [
      'Jim Fuller',
      'I’m measuring rotational splitting in red giant oscillation modes. Some modes sample the core and others mostly probe the envelope.',
      'https://www.pma.caltech.edu/people/james-fuller',
    ],
    [
      'Gregg Hallinan',
      'I’m looking for periodic bursts of circularly polarized radio emission from brown dwarfs. The frequency gives me a handle on magnetic field strength.',
      'https://www.pma.caltech.edu/people/gregg-w-hallinan',
    ],
    [
      'Shri Kulkarni',
      'I’m testing image subtraction on Zwicky Transient Facility data. A mismatched point spread function can turn a steady star into a fake transient.',
      'https://www.pma.caltech.edu/people/shrinivas-r-shri-kulkarni',
    ],
    [
      'Katherine de Kleer',
      'I’m fitting infrared spectra of volcanic hot spots on Io. A tiny patch of fresh lava can mimic a much larger, cooler flow.',
      'https://www.pma.caltech.edu/people/katherine-r-de-kleer',
    ],
    [
      'Chris Martin',
      'I’m stacking Lyman-alpha emission maps around galaxy pairs. I’m looking for a faint filament of hydrogen connecting them.',
      'https://www.pma.caltech.edu/people/christopher-martin',
    ],
  ],
  'Mechanical engineering': [
    [
      'Julia Greer',
      'I’m comparing stress–strain curves for hollow nanolattices. I want to see which struts buckle reversibly and which ones fracture.',
      'https://www.eas.caltech.edu/people/jrgreer',
    ],
    [
      'Morteza Gharib',
      'I’m plotting vortex ring circulation against piston stroke length. There’s a point where the ring pinches off and the extra fluid trails behind.',
      'https://www.eas.caltech.edu/people/mgharib',
    ],
    [
      'John Dabiri',
      'I’m estimating pressure fields from the flow around a swimming jellyfish. I’m looking for a second burst of thrust as the bell relaxes.',
      'https://www.eas.caltech.edu/people/jodabiri',
    ],
    [
      'Chiara Daraio',
      'I’m simulating a solitary wave in a granular chain with Hertzian contacts. How much energy reflects off a single heavier bead?',
      'https://www.eas.caltech.edu/people/daraio',
    ],
    [
      'Kaushik Bhattacharya',
      'I’m modeling martensite variants in a shape-memory alloy. I want to see which deformation disappears when the crystal changes phase.',
      'https://provost.caltech.edu/vp_bhattacharya',
    ],
    [
      'Aaron Ames',
      'I’m plotting a walking robot’s return map after a shove. If the next few footfalls converge, the gait is stable.',
      'https://www.eas.caltech.edu/people/adames',
    ],
    [
      'Soon-Jo Chung',
      'I’m modeling aerodynamic interactions between quadrotors. I want to predict the altitude error when one crosses another’s downwash.',
      'https://cast.caltech.edu/people/soon-jo-chung',
    ],
    [
      'Sergio Pellegrino',
      'I’m calculating strain in a folded tape-spring hinge. It needs to fit inside the launch fairing and still deploy without a permanent crease.',
      'https://www.pellegrino.caltech.edu/pellegrino-bio',
    ],
    [
      'José Andrade',
      'I’m mapping contact forces in a granular simulation. When the sand starts to shear, the strongest force chains rotate.',
      'https://www.eas.caltech.edu/people/jandrade',
    ],
    [
      'Michael Ortiz',
      'I’m comparing crack-tip velocity with energy release rate in a fracture simulation. I want to catch the instant a single crack branches.',
      'https://www.eas.caltech.edu/people/ortiz',
    ],
  ],
  Geology: [
    [
      'Paul Asimow',
      'I’m tracking a parcel of mantle along an adiabat beneath a ridge. Where it crosses the solidus tells me when decompression melting starts.',
      'https://www.gps.caltech.edu/people/paul-d-asimow',
    ],
    [
      'Victoria Orphan',
      'I’m comparing isotope maps of methane-consuming microbial communities at cold seeps. The carbon signal changes over just a few microns.',
      'https://www.gps.caltech.edu/people/victoria-j-orphan',
    ],
    [
      'John Eiler',
      'I’m estimating ancient ocean temperatures from clumped isotopes in carbonates. I count how often carbon-13 and oxygen-18 occur together.',
      'https://www.gps.caltech.edu/people/john-m-eiler',
    ],
    [
      'Michael Lamb',
      'I’m estimating the critical Shields stress for boulder motion. How far a rock sticks out of the riverbed changes the answer.',
      'https://lamb.caltech.edu/people/michael-lamb',
    ],
    [
      'Zachary Ross',
      'I’m cross-correlating earthquake waveforms and using tiny arrival-time differences to relocate aftershocks. A fuzzy cloud starts to resolve into a fault.',
      'https://www.gps.caltech.edu/people/zachary-e-ross',
    ],
    [
      'Jennifer Jackson',
      'I’m comparing seismic wave speeds with mineral elasticity data at mantle pressures. I want to separate temperature effects from composition.',
      'https://www.gps.caltech.edu/people/jennifer-m-jackson',
    ],
    [
      'Mark Simons',
      'I’m unwrapping the phase in radar interferograms. Each fringe tells me how much the ground moved along the satellite’s line of sight.',
      'https://www.gps.caltech.edu/people/mark-simons',
    ],
    [
      'Joann Stock',
      'I’m reconstructing Baja California’s motion using Euler rotations. I’m checking whether magnetic anomalies line up across the gulf.',
      'https://www.gps.caltech.edu/people/joann-m-stock',
    ],
    [
      'Woody Fischer',
      'I’m comparing sulfur isotope signatures in ancient sediments. I’m looking for the point where mass-independent fractionation disappears from the record.',
      'https://www.gps.caltech.edu/people/woodward-fischer',
    ],
    [
      'Michael Gurnis',
      'I’m varying mantle viscosity in a subduction model. I want to know how far inland a sinking slab can pull the surface down.',
      'https://www.gps.caltech.edu/people/michael-c-gurnis',
    ],
  ],
}
