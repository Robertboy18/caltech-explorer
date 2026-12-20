import { $, modal, dialog } from './ui'

const admissions = 'https://www.admissions.caltech.edu/why-caltech/student-life/traditions-pranks'
const campus = 'https://www.caltech.edu/map/landmark_ajax/'
const stories = [
  [
    'Einstein Suite',
    'inside-einstein',
    'Athenaeum · 61',
    'The restored parlor has wood paneling and a patio looking onto Olive Walk. The furniture arrangement and violin are interpretive details. The dining room is a separate stop.',
    'https://www.athenaeumcaltech.com/accommodations',
  ],
  [
    'Feynman’s office',
    'inside-feynman',
    'Downs–Lauritsen · 47',
    'Stephen Wolfram remembers visiting Richard Feynman on the fourth floor of Lauritsen in 1978. The board, shelves and desk follow an archival photograph. The equations are illustrative.',
    'https://cerncourier.com/a/memories-from-caltech/',
  ],
  [
    'Throop through time',
    'throop',
    '1910 · 1957 · 2026',
    'Turn a model of Caltech’s first building on this campus. Look through the arches, then change the year to see where the ponds are today.',
    'https://authors.library.caltech.edu/records/edd1h-nt173',
  ],
  [
    'Red-eared sliders',
    'turtles',
    'Throop Memorial Garden',
    'Look for the red marks behind the eyes of the turtles on the rocks. Follow a swimmer past the bridge, then look for another group in the upper pool.',
    'https://tech.caltech.edu/caltech-wildlife-a-welcome-guide-2026',
  ],
  [
    'Rotation',
    'olive-walk',
    'North & South Houses',
    'During Rotation, new students get to know the residential communities over dinners and activities. Olive Walk runs between the two groups of Houses.',
    'https://tech.caltech.edu/rotation-is-weird-on-purpose',
  ],
  [
    'House dinners',
    'inside-057',
    'Fleming · 57',
    'The long dining tables are part of House life. Students sit down together for family-style dinners on weeknights, with other students working as waiters.',
    admissions,
  ],
  [
    'The traveling cannon',
    'fleming-cannon',
    'Fleming · 2006',
    'MIT students moved the Fleming cannon to Cambridge in 2006. A Caltech crew went east to bring it home. Look for it outside Fleming House.',
    'https://www.caltech.edu/about/news/caltechs-cannon-headed-back-pasadena-mit-1128',
  ],
  [
    'Ditch Day',
    'blacker',
    'South Houses',
    'Seniors spend months devising “stacks” for younger students. What started as obstacles outside dorm rooms grew into elaborate puzzles and adventures across campus.',
    'https://magazine.caltech.edu/post/caltech-traditions-ditch-day',
  ],
  [
    'The Great Rose Bowl Hoax',
    'inside-054',
    'Lloyd House · 1961',
    'A group from Lloyd engineered a card stunt at the 1961 Rose Bowl. Washington fans unwittingly spelled out CALTECH. The scoreboard prank in the games menu came later, in 1984.',
    admissions + '/pranks',
  ],
  [
    'Pumpkin Drop',
    'pumpkin-drop',
    'Caltech Hall · Halloween',
    'Dabney students chill pumpkins in liquid nitrogen and drop them from the roof of Caltech Hall. Watch the base of the tower when the pumpkin hits.',
    'https://www.caltech.edu/about/news/at-caltech-every-halloween-falls-on-a-splatterday',
  ],
  [
    'Lloyd Light Tree',
    'light-tree',
    'Caltech Hall · Winter',
    'Before winter break, strings of lights arranged by Lloyd House turn the nine-story face of Caltech Hall into a tree.',
    admissions,
  ],
  [
    'Interhovse',
    'dabney',
    'Dabney · 2026',
    'For a Lunar New Year party, Dabney students transformed the courtyard with a glowing red dome and a gold crown.',
    'https://tech.caltech.edu/dabney-hosts-lunar-new-year-themed-interhovse',
  ],
  [
    'Flemchella',
    'fleming',
    'Fleming · 2026',
    'Fleming turned its courtyard into a music festival with flower crowns and a throwback to 2016.',
    'https://tech.caltech.edu/fleming-celebrates-2016-nostalgia-at-flemchella',
  ],
  [
    'Blacker Olympics',
    'south-court',
    'South Houses · 2023',
    'Tug-of-war and a water fight figured in Blacker’s 2023 Rotation tournament. Explore the courtyard and walk back under the arcade toward Olive Walk.',
    'https://tech.caltech.edu/the-frosh-perspective-blacker-olympics',
  ],
  [
    'From GALCIT to JPL',
    'inside-045',
    'Guggenheim · 45',
    'The Guggenheim laboratory’s wind tunnels helped the aircraft industry take off in Southern California. The research program also gave rise to JPL.',
    campus + '337/campus/details',
  ],
  [
    'Wistaria and tile',
    'mudd-passage',
    'North Mudd · 23',
    'Walk east under the blue-green tiled dome. Follow the sheltered path behind the vines and look for the relief panels above the arches.',
    'https://filming.caltech.edu/photos/outdoor-spaces-at-caltech/building-exteriors',
  ],
  [
    'Theater Arts at Caltech',
    'tacit',
    'South Hill Avenue',
    'TACIT uses a former garage for rehearsal and production. The scene shop occupies a separate building.',
    campus + '367/campus/details',
  ],
  [
    'Chamber music',
    'music-house',
    'Music House',
    'Student musicians rehearse in this house on South Hill Avenue, including players in the Chamber Music program.',
    campus + '351/campus/details',
  ],
  [
    'Community plots',
    'avery-garden',
    'Avery Garden',
    'Students and other members of the campus community grow flowers, vegetables and fruit in the garden near Avery.',
    campus + '567/campus/details',
  ],
]

export function openStories() {
  modal('Caltech stories', '<div id="campusStories"></div>')
  const list = $('#campusStories')
  for (const [name, slug, place, story, url] of stories) {
    const card = document.createElement('article')
    card.innerHTML =
      '<small>' +
      place +
      '</small><h3>' +
      name +
      '</h3><p>' +
      story +
      '</p><button>Visit →</button> <a target="_blank" rel="noopener" href="' +
      url +
      '">Source ↗</a>'
    if (slug === 'throop') card.querySelector('button').textContent = 'Compare years →'
    card.querySelector('button').onclick = () => {
      dialog.close()
      if (location.hash === '#' + slug) window.dispatchEvent(new HashChangeEvent('hashchange'))
      else location.hash = slug
    }
    list.append(card)
  }
}
