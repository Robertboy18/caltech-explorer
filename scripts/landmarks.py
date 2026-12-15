from common import save

tour = "https://www.caltech.edu/documents/153/Walking_Tour_2024.pdf"
traditions = (
    "https://www.admissions.caltech.edu/why-caltech/student-life/traditions-pranks"
)
residences = "https://housing.caltech.edu/undergrads/undergrad-houses-and-residences"
cats = "https://ore.caltech.edu/residential-experience/grad"
news = "https://tech.caltech.edu/"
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
    "Landscape architect Florence Yoch designed Olive Walk. The path runs between the North and South Houses, where incoming students get to know House members over dinner during Rotation.",
)
points[-1]["story"] = news + "rotation-is-weird-on-purpose"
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
    [-173, -137],
    613,
    "Caltech brought teaching labs and interdisciplinary sustainability research together here. Among its facilities are centers for remote sensing and solar science.",
)
add(
    "Chen Neuroscience",
    -178,
    -293,
    17,
    [-147, -251],
    576,
    "The Chen Institute moved here in November 2020. Three stories of labs and offices share the building with a teaching lab and a 150-seat lecture hall.",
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
    -187,
    410,
    14,
    [-172, 404.5],
    "https://gocaltech.com/facilities/braun-gymnasium/1",
    "Braun Gymnasium is the home court for Caltech basketball. The women’s volleyball team also competes here.",
)
# Locators are on the buildings themselves, outside the open courtyards.
add(
    "Fleming House",
    178,
    111,
    9,
    [177, 94],
    335,
    "Fleming turned its courtyard into a festival stage for Flemchella in May 2026. Students chose a 2016 theme, complete with flower crowns and throwback music.",
)
points[-1]["story"] = news + "fleming-celebrates-2016-nostalgia-at-flemchella"
add(
    "Dabney House",
    188,
    167,
    9,
    [190, 187],
    327,
    "A glowing red dome crowned in gold filled the courtyard for Dabney’s 2026 Lunar New Year Interhovse. On Halloween, Dabney takes its pumpkin drop to Caltech Hall.",
)
points[-1]["story"] = news + "dabney-hosts-lunar-new-year-themed-interhovse"
points[-1]["custom"] = traditions
add(
    "Blacker House",
    240,
    164,
    9,
    [242, 187],
    302,
    "Blacker Olympics turned Rotation into a team tournament. The 2023 games included tug-of-war and ended with a water fight.",
)
points[-1]["story"] = news + "the-frosh-perspective-blacker-olympics"
add(
    "Ricketts House",
    249,
    111,
    9,
    [246, 94],
    357,
    "Students decorated columns and painted runes for a Norse-themed Interhovse in January 2026. The western hallway also has permanent carvings about work and play.",
)
points[-1]["story"] = news + "ricketts-hosts-norse-themed-interhovse-party"
add(
    "Page House",
    186,
    50,
    9,
    [185, 94],
    354,
    "Page took its 2025 Interhouse back to the turn of the millennium. The party played on the Y2K scare and the days of dial-up internet.",
)
points[-1]["story"] = news + "a-pinterhouse-fit-for-the-end-of-the-world"
add(
    "Lloyd House",
    223,
    58,
    9,
    [226, 94],
    347,
    "Lloyd built a Wonderland-themed Lloyderhouse in 2026. Before winter break, students also hang a tree of lights down Caltech Hall.",
)
points[-1]["story"] = (
    news + "lloyd-sends-guests-down-the-rabbit-hole-at-alice-themed-interhouse"
)
points[-1]["custom"] = traditions
add(
    "Venerable House",
    255,
    35,
    9,
    [286, 42],
    358,
    "The House honors Grant D. Venerable, the first Black graduate of Caltech. In February 2026, students turned its courtyard into a comic-book city for Interhouse.",
)
points[-1]["story"] = news + "venerable-hosts-spider-verse-themed-interhouse"
add(
    "Avery House",
    175,
    -279,
    9,
    [179, -253],
    298,
    "Students call Avery’s Interhouse Ravery. One past edition filled the courtyard and dining hall with games and dishes inspired by the four elements.",
)
points[-1]["story"] = news + "winter-term-interhouse-spotlight"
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
    [-14, 112],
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
    "Braun & Alumni Pools",
    -144,
    429,
    2,
    [-160, 409.2],
    "https://gocaltech.com/facilities/pools-braun-and-alumni/5",
    "The fenced deck between Braun Athletic Center and Scott Brown Gym holds two 25-yard pools. Braun hosts water polo and has a 3-meter board. Alumni has eight lanes and a 1-meter board.",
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
    [-133, 392],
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
    [120, -10],
    340,
    "The 2012 renovation replaced a bridge with a glass pavilion. Jorgensen was home to the Resnick Sustainability Institute. The newer Resnick Sustainability Center is building 19, west of here.",
)
add(
    "Beckman Institute",
    -111,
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
add(
    "Bechtel Residence",
    74,
    -289,
    12,
    [69, -261],
    "https://fpdc.caltech.edu/capital-projects/recent-past-projects/bechtel-residence",
    "The glass dining pavilion opens onto a central lawn. The residence wraps around the courtyard, with a shaded entrance facing south.",
)
add(
    "Braun House",
    268,
    -39,
    8,
    [267, -16],
    residences,
    "Braun is an unaffiliated undergraduate residence next to Marks. Braun Gym is across California Boulevard in the athletics district.",
)
add(
    "Marks House",
    311,
    -40,
    8,
    [313, -12],
    residences,
    "Marks and neighboring Braun provide housing outside the eight-House system. Bechtel is the third unaffiliated residence.",
)
add(
    "Catalina North · Graduate Housing",
    -341,
    -283,
    5,
    [-347, -271],
    311,
    "Graduate students call this neighborhood the Cats. The apartments and common buildings between Wilson and Catalina opened in stages in 1984, 1986 and 1988.",
)
add(
    "Catalina Central · Graduate Housing",
    -337,
    -223,
    5,
    [-327, -225],
    cats,
    "Each part of the Cats has its own recreation center. The common spaces include kitchenettes, pool tables and places to meet neighbors.",
)
add(
    "Catalina South · Graduate Housing",
    -338,
    -98,
    5,
    [-343, -87],
    "https://housing.caltech.edu/grads/lottery-properties",
    "The southern group has one- and two-bedroom apartments. The Cats bring graduate students from different academic fields together on the west side of campus.",
)
for point in points[-3:]:
    point["story"] = (
        "https://housing.caltech.edu/documents/21153/Catalina_Property_Map.pdf"
    )
add(
    "North Avery Garden",
    187,
    -376,
    2,
    [179, -364],
    567,
    "The Caltech Community Garden Project runs this garden for the wider campus community. Gardeners grow vegetables, fruit and flowers.",
)
add(
    "Music House",
    331,
    -318,
    7,
    [355, -318],
    351,
    "Student musicians rehearse here on South Hill Avenue. Chamber Music is one of the programs that uses these rooms.",
)
add(
    "TACIT House",
    331,
    -392,
    7,
    [355, -392],
    367,
    "Theater Arts at Caltech rehearses here. The former garage holds studios and production space, and another building houses the scene shop.",
)
add(
    "Catalina Community Garden",
    -275,
    -150,
    2,
    [-259, -150],
    cats,
    "When Avery gardeners needed more space, the Sustainability Office opened a plot between the two parking structures on Wilson. The garden includes citrus and avocado trees, grapevines and a gazebo.",
)
add(
    "Lloyd Light Tree · Caltech Hall",
    -66,
    92,
    37,
    [-13, 106],
    traditions,
    "Before winter break, Lloyd students string a tree of lights across nine stories of Caltech Hall. This visit turns on an illustrated version of the display.",
)
add(
    "Dabney Pumpkin Drop · Caltech Hall",
    -75,
    93,
    38,
    [-13, 105.7],
    traditions,
    "Every Halloween, Dabney students drop pumpkins chilled with liquid nitrogen from Caltech Hall. Spectators watch for a flash of light as each pumpkin breaks.",
)
add(
    "Bechtel study terrace",
    59,
    -305,
    1,
    [48, -308],
    "https://www.zgf.com/work/191-california-institute-of-technology-the-bechtel-residence",
    "ZGF designed the courtyard as an outdoor living room. The dining pavilion’s glass wall looks out across the tables and the lawn.",
)
add(
    "Ramo Auditorium",
    12,
    -42,
    7,
    [12, -16.6],
    571,
    "Ramo Auditorium occupies the south end of Baxter Hall. Its 371 seats host audiences for lectures, films and live performances.",
)
add(
    "California Parking Structure · underground",
    -67,
    403,
    1,
    [-46, 401],
    374,
    "Parking Structure 3 is underground at North Field. Caltech lists more than 50 electric vehicle charging stations here.",
)
save("landmarks", points)
