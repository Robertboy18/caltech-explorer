from common import save

tour = "https://www.caltech.edu/documents/153/Walking_Tour_2024.pdf"
houses = "https://en.wikipedia.org/wiki/House_system_at_the_California_Institute_of_Technology"
points = []


def add(name, x, z, height, walk, source, text):
    if type(source) == int:
        source = f"https://www.caltech.edu/map/landmark_ajax/{source}/campus/details"
    points.append(dict(name=name, x=x, z=z, h=height, walk=walk, url=source, text=text))


add(
    "Caltech Hall",
    -77,
    92,
    39,
    [-11, 102],
    288,
    "The former Robert A. Millikan Memorial Library took the name Caltech Hall in 2021. It is the tallest building on campus.",
)
add(
    "Beckman Auditorium",
    -22,
    -165,
    17,
    [-22, -110],
    301,
    "Edward Durell Stone designed this circular auditorium as a northern anchor for campus. It opened in 1964 and seats 1,136 people.",
)
add(
    "Turtle Pond",
    10,
    98,
    1,
    [5, 107],
    tour,
    "The boulders around the pools in Throop Memorial Garden span two billion years of California geology. Caltech geologists chose the rocks, and a plaque on the east side identifies them by age and type.",
)
add(
    "Ginsburg Center",
    10,
    172,
    19,
    [19, 212],
    "https://fpdc.caltech.edu/capital-projects/current-projects/ginsburg-cqpm",
    "Caltech lists September 2026 for occupancy of the Ginsburg Center for Quantum Precision Measurement. The project combines aboveground offices with underground laboratories shielded from vibration.",
)
add(
    "Olive Walk",
    142,
    93,
    4,
    [116, 93],
    tour,
    "Landscape architect Florence Yoch designed Olive Walk. Her work also included Hollywood movie sets.",
)
add(
    "AWS Center for Quantum Computing",
    262,
    -344,
    14,
    [258, -311],
    575,
    "Caltech and Amazon Web Services partnered to establish this research center. Its researchers work on quantum computers and related technologies.",
)
add(
    "Resnick Sustainability Center",
    -187,
    -92,
    17,
    [-170, -53],
    613,
    "Caltech brought teaching labs and interdisciplinary sustainability research together here. Among its facilities are centers for remote sensing and solar science.",
)
add(
    "Chen Neuroscience",
    -178,
    -293,
    17,
    [-153, -258],
    576,
    "The Chen Institute moved here on November 2, 2020. The building combines research labs with a teaching lab and a 150-seat lecture hall.",
)
add(
    "Gates–Thomas Lab",
    70,
    69,
    12,
    [67, 92],
    293,
    "The original engineering building dates to 1945 and 1950. Renovated in 2015, it houses mechanical and civil engineering laboratories and offices.",
)
add(
    "Baxter Hall",
    12,
    -81,
    12,
    [-13, -78],
    299,
    "Robert Alexander designed Baxter Hall, occupied in 1971. Delia Baxter helped fund it in memory of her husband, Donald. It houses both Baxter Lecture Hall and Ramo Auditorium.",
)
add(
    "Braun Gym",
    -185,
    407,
    14,
    [-172, 398.5],
    "https://gocaltech.com/facilities/braun-gymnasium/1",
    "Braun Gymnasium is the home court for Caltech basketball. The women’s volleyball team also competes here.",
)
add(
    "Fleming House",
    181,
    122,
    9,
    [177, 94],
    houses,
    "Fleming was one of the four original houses in 1931. Its residents call themselves Flems and wear red as their house color.",
)
add(
    "Dabney House",
    188,
    161,
    9,
    [188, 181],
    houses,
    "Dabney was built in 1930 and 1931. Its residents host the annual pumpkin drop, a play on Millikan’s oil-drop experiment.",
)
add(
    "Blacker House",
    240,
    163,
    9,
    [245, 183],
    houses,
    "Blacker was among the original houses created in 1931. The group of four later became known as the South Houses.",
)
add(
    "Ricketts House",
    247,
    124,
    9,
    [246, 94],
    houses,
    "Mining engineer L. D. Ricketts funded the house that bears his name. Some residents left to help establish Page when the North Houses opened.",
)
add(
    "Page House",
    178,
    50,
    9,
    [179, 93],
    houses,
    "Page opened with the North Houses in 1960. Its first residents included students from Ricketts House.",
)
add(
    "Lloyd House",
    231,
    58,
    9,
    [226, 93],
    houses,
    "Lloyd joined the house system in 1960. Its L-shaped building faces Olive Walk.",
)
add(
    "Venerable House",
    255,
    34,
    9,
    [285, 42],
    houses,
    "This North House opened in 1960 as Ruddock House. It later took the name Venerable House.",
)
add(
    "Avery House",
    175,
    -306,
    10,
    [174, -262],
    houses,
    "Avery opened in 1996 as a home for students and faculty. It joined the first-year Rotation process in the 2005–06 school year.",
)
add(
    "Guggenheim Lab",
    73,
    124,
    13,
    [70, 97],
    337,
    "This laboratory is home to GALCIT. Its wind tunnels helped Southern California’s aircraft industry develop, and its research gave rise to JPL.",
)
add(
    "The Athenaeum",
    328,
    85,
    13,
    [301, 139],
    297,
    "The Athenaeum opened in 1930 as a club for intellectual and social exchange. Albert Einstein was among its guests.",
)
add(
    "Linde Hall",
    -8,
    145,
    13,
    [-7, 121],
    572,
    "This building began as a joint project with Southern California Edison in 1923. Its original purpose was to study the challenges of electrical power transmission.",
)
import json
from pathlib import Path

dining = json.loads(Path("public/data/campus.json").read_text())["dining"]
add(
    "Red Door Café · Hameetman Center",
    *dining["Red Door Cafe"],
    9,
    [145, 13],
    568,
    "Hameetman Center replaced the former Winnett Student Center. Red Door shares the building with the Caltech Store, a lounge and a music studio.",
)
add(
    "Café at Broad",
    *dining["Broad Cafe"],
    5,
    [-129, -214],
    309,
    "The café opened in 2002 near the Broad Center. Its breakfast and deli counter also serves coffee.",
)
add(
    "Lee F. Browne Dining Hall",
    *dining["Dining Hall"],
    7,
    [174, -25],
    314,
    "In 2021 Caltech named the dining hall for Lee F. Browne. He served as director of secondary school relations for two decades.",
)
add(
    "Scott Brown Gym",
    -61,
    432,
    12,
    [-60, 391],
    310,
    "This gym stands on part of the old Tournament Park grounds. Its sports include fencing and club activities.",
)
add(
    "Braun swimming pools",
    -144,
    429,
    2,
    [-145, 412],
    305,
    "Two pools lie between Braun Athletic Center and Scott Brown Gym. They host swimming and water polo.",
)
add(
    "Beckman Mall",
    -22,
    -82,
    2,
    [-22, -32],
    399,
    "The mall runs north to Beckman Auditorium. Each June it hosts Caltech’s commencement.",
)
add(
    "North Athletic Field",
    -128,
    323,
    1,
    [-133, 396],
    334,
    "North Field serves two intercollegiate sports. Soccer and baseball share this part of campus.",
)
add(
    "South Field · Fox Stanton Track",
    -117,
    508,
    1,
    [-119, 462],
    381,
    "This field occupies part of historic Tournament Park. The first Rose Bowl game took place here in 1902.",
)
add(
    "Broad Center for Biology",
    -185,
    -228,
    14,
    [-172, -195],
    291,
    "The Broad Center houses biological research laboratories. Its neighbor to the east is the Café at Broad.",
)
add(
    "Avery Dining",
    *dining["Avery Dining"],
    8,
    [138, -261],
    "https://dining.caltech.edu/where-to-eat-",
    "Avery Dining is in Avery House. Caltech Dining lists it as a campus lunch stop.",
)
add(
    "Innovation Center · planned",
    31,
    -423,
    10,
    [32, -459],
    "https://fpdc.caltech.edu/capital-projects/current-projects/caltech-innovation-center",
    "Caltech lists a project at 1364 East Green Street. The planning page describes a design phase, so the model shows the existing footprint.",
)
add(
    "Annenberg Center · CMS",
    133,
    -230,
    13,
    [113, -201],
    292,
    "Annenberg Center for Information Science and Technology opened in 2009. Its 78-seat auditorium is on the first floor.",
)
add(
    "Reflecting Pool Bridge",
    -32.5,
    92,
    1,
    [-26, 103],
    "https://www.usgs.gov/3d-elevation-program",
    "A curved footbridge divides the reflecting pool beside Caltech Hall. The USGS elevation profile rises about half a meter from the ends to the center.",
)
add(
    "Cahill Center",
    -87,
    237,
    13,
    [-120, 202],
    290,
    "The Cahill Center brings astronomy and astrophysics researchers together. It includes 100,000 square feet of offices, labs and shared spaces.",
)
add(
    "Schlinger Laboratory",
    -101,
    -48,
    16,
    [-108, -13],
    289,
    "Schlinger houses labs and offices for chemistry and chemical engineering. Its design earned LEED Gold certification.",
)
add(
    "Jorgensen Laboratory",
    132,
    -52,
    12,
    [126, -17],
    340,
    "Jorgensen underwent a major renovation in 2012. The project earned LEED Platinum certification.",
)
add(
    "Beckman Institute",
    -130,
    -165,
    16,
    [-87, -151],
    300,
    "The institute was designed for research across chemistry and biology. It also houses the Caltech Science Museum.",
)
add(
    "Athenaeum Tennis Courts",
    329,
    18,
    3,
    [312, 29],
    389,
    "The three courts just north of the Athenaeum are for club members. The eight courts managed by Athletics are south of California Boulevard.",
)
add(
    "Center for Student Services",
    259,
    -93,
    13,
    [230, -101],
    320,
    "The two wings were built as Keck and Mosher-Jorgensen graduate houses in 1961. A new entrance joined them in 2000. The Dean of Students and Registrar have offices here.",
)
add(
    "Athletics Tennis Courts",
    -15,
    291,
    3,
    [-23, 283],
    317,
    "Caltech Athletics manages eight courts here, six with lights. They run in pairs along the east side of North Field.",
)
add(
    "Student Activities Center",
    216,
    143,
    4,
    [217, 94],
    359,
    "The SAC is downstairs beneath the four South Houses. It includes a bike shop, music rooms and student government offices. This stop shows the houses from Olive Walk.",
)
save("landmarks", points)
