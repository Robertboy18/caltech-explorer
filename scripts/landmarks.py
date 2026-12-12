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
    [-40, 102],
    288,
    "The former Robert A. Millikan Memorial Library took the name Caltech Hall in 2021. It is the tallest building on campus.",
)
add(
    "Beckman Auditorium",
    -22,
    -165,
    17,
    [-22, -128],
    301,
    "Edward Durell Stone designed this circular auditorium as a northern anchor for campus. It opened in 1964 and seats 1,136 people.",
)
add(
    "Turtle Pond",
    10,
    98,
    1,
    [-1, 101],
    tour,
    "The boulders around the pools in Throop Memorial Garden span two billion years of California geology. Caltech geologists chose the rocks, and a plaque on the east side identifies them by age and type.",
)
add(
    "Ginsburg Center",
    4,
    169,
    19,
    [19, 212],
    666,
    "Caltech lists 2026 as the first year of occupancy for the Ginsburg Center for Quantum Precision Measurement. The five-story building has offices and meeting spaces above underground labs, including the Kip Thorne Laboratories.",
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
    -331,
    14,
    [239, -276],
    575,
    "Caltech and Amazon Web Services partnered to establish this research center. Its researchers work on quantum computers and related technologies.",
)
add(
    "Resnick Sustainability Center",
    -187,
    -92,
    17,
    [-166, -48],
    613,
    "Caltech brought teaching labs and interdisciplinary sustainability research together here. Among its facilities are centers for remote sensing and solar science.",
)
add(
    "Chen Neuroscience",
    -178,
    -311,
    17,
    [-162, -268],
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
    -201,
    421,
    14,
    [-203, 380],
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
    [296, 94],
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
save("landmarks", points)
