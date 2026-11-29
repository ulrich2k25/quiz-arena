import json
import random
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parent.parent
LANGUAGES = ["fr", "en", "de"]
rng = random.Random(20261130)

DATA = {
    "general-knowledge": """
MEDIUM|Quel instrument indique la direction du nord magnétique ?|Which instrument indicates magnetic north?|Welches Instrument zeigt die Richtung des magnetischen Nordpols an?|Boussole~Compass~Kompass|Baromètre~Barometer~Barometer|Thermomètre~Thermometer~Thermometer|Chronomètre~Stopwatch~Stoppuhr
MEDIUM|Quel matériau est principalement utilisé dans la fabrication du papier traditionnel ?|Which material is mainly used to produce traditional paper?|Welcher Stoff wird hauptsächlich zur Papierherstellung verwendet?|Cellulose~Cellulose~Zellulose|Kératine~Keratin~Keratin|Silicone~Silicone~Silikon|Acier~Steel~Stahl
MEDIUM|Quel métier consiste à fabriquer et réparer des montres ?|Which profession involves making and repairing watches?|Welcher Beruf umfasst die Herstellung und Reparatur von Uhren?|Horloger~Watchmaker~Uhrmacher|Ébéniste~Cabinetmaker~Tischler|Opticien~Optician~Optiker|Architecte~Architect~Architekt
MEDIUM|Quel appareil permet d'observer des objets très petits grâce à un grossissement ?|Which device magnifies very small objects for observation?|Welches Gerät vergrößert sehr kleine Objekte zur Beobachtung?|Microscope~Microscope~Mikroskop|Télescope~Telescope~Teleskop|Périscope~Periscope~Periskop|Radar
MEDIUM|Quelle discipline étudie les phénomènes météorologiques ?|Which discipline studies weather phenomena?|Welche Wissenschaft untersucht Wettererscheinungen?|Météorologie~Meteorology~Meteorologie|Archéologie~Archaeology~Archäologie|Géométrie~Geometry~Geometrie|Anatomie~Anatomy~Anatomie
HARD|Quel terme désigne l'art de fabriquer des cartes géographiques ?|What is the art and science of making maps called?|Wie nennt man die Wissenschaft und Kunst der Kartenherstellung?|Cartographie~Cartography~Kartografie|Typographie~Typography~Typografie|Chorégraphie~Choreography~Choreografie|Photographie~Photography~Fotografie
HARD|Quel instrument permet de mesurer la vitesse du vent ?|Which instrument measures wind speed?|Welches Instrument misst die Windgeschwindigkeit?|Anémomètre~Anemometer~Anemometer|Hygromètre~Hygrometer~Hygrometer|Baromètre~Barometer~Barometer|Altimètre~Altimeter~Höhenmesser
HARD|Quel terme désigne l'étude des inscriptions anciennes ?|What is the study of ancient inscriptions called?|Wie nennt man die Erforschung antiker Inschriften?|Épigraphie~Epigraphy~Epigrafik|Botanique~Botany~Botanik|Acoustique~Acoustics~Akustik|Géodésie~Geodesy~Geodäsie
HARD|Quel instrument optique servait traditionnellement à mesurer la hauteur des astres en navigation ?|Which optical instrument was traditionally used to measure celestial altitude in navigation?|Welches optische Instrument diente traditionell zur Messung der Gestirnshöhe in der Navigation?|Sextant|Microscope~Microscope~Mikroskop|Stéthoscope~Stethoscope~Stethoskop|Spectromètre~Spectrometer~Spektrometer
HARD|Quel terme désigne la conservation des documents dans des conditions permettant leur préservation durable ?|Which term describes the long-term preservation of records in archives?|Welcher Begriff bezeichnet die langfristige Aufbewahrung von Dokumenten in Archiven?|Archivage~Archiving~Archivierung|Impression~Printing~Drucken|Traduction~Translation~Übersetzung|Publication~Publishing~Veröffentlichung
""",
    "geography": """
EASY|Dans quel pays se trouve la tour de Pise ?|In which country is the Leaning Tower of Pisa located?|In welchem Land steht der Schiefe Turm von Pisa?|Italie~Italy~Italien|France~France~Frankreich|Grèce~Greece~Griechenland|Portugal
EASY|Sur quel continent se trouve le Kenya ?|On which continent is Kenya located?|Auf welchem Kontinent liegt Kenia?|Afrique~Africa~Afrika|Asie~Asia~Asien|Europe~Europe~Europa|Amérique du Sud~South America~Südamerika
EASY|Quel océan sépare principalement l'Europe de l'Amérique du Nord ?|Which ocean mainly separates Europe from North America?|Welcher Ozean trennt hauptsächlich Europa von Nordamerika?|Atlantique~Atlantic~Atlantik|Pacifique~Pacific~Pazifik|Indien~Indian~Indischer Ozean|Arctique~Arctic~Arktischer Ozean
EASY|Dans quel pays se trouve la ville de Barcelone ?|In which country is Barcelona located?|In welchem Land liegt Barcelona?|Espagne~Spain~Spanien|Italie~Italy~Italien|Allemagne~Germany~Deutschland|Belgique~Belgium~Belgien
EASY|Sur quel continent se trouve la cordillère des Andes ?|On which continent are the Andes located?|Auf welchem Kontinent liegen die Anden?|Amérique du Sud~South America~Südamerika|Europe~Europe~Europa|Afrique~Africa~Afrika|Australie~Australia~Australien
HARD|Quel fleuve traverse la ville de Budapest ?|Which river flows through Budapest?|Welcher Fluss fließt durch Budapest?|Danube~Danube~Donau|Rhin~Rhine~Rhein|Elbe|Tamise~Thames~Themse
HARD|Quel détroit sépare l'île de Sakhaline du continent asiatique ?|Which strait separates Sakhalin Island from mainland Asia?|Welche Meerenge trennt Sachalin vom asiatischen Festland?|Détroit de Tartarie~Strait of Tartary~Tatarensund|Détroit de Béring~Bering Strait~Beringstraße|Bosporus|Détroit de Malacca~Strait of Malacca~Straße von Malakka
HARD|Dans quel pays se trouve le désert d'Atacama dans sa majeure partie ?|In which country is most of the Atacama Desert located?|In welchem Land liegt der größte Teil der Atacama-Wüste?|Chili~Chile~Chile|Brésil~Brazil~Brasilien|Mexique~Mexico~Mexiko|Colombie~Colombia~Kolumbien
HARD|Quel lac se trouve entre le Pérou et la Bolivie ?|Which lake lies between Peru and Bolivia?|Welcher See liegt zwischen Peru und Bolivien?|Titicaca~Lake Titicaca~Titicacasee|Baïkal~Lake Baikal~Baikalsee|Lac Victoria~Lake Victoria~Victoriasee|Lac Érié~Lake Erie~Eriesee
HARD|Quelle chaîne montagneuse sépare traditionnellement une partie de l'Europe et de l'Asie ?|Which mountain range traditionally forms part of the Europe-Asia boundary?|Welches Gebirge bildet traditionell einen Teil der Grenze zwischen Europa und Asien?|Oural~Ural Mountains~Ural|Alpes~Alps~Alpen|Pyrénées~Pyrenees~Pyrenäen|Atlas
""",
    "movies-tv": """
EASY|Quel personnage principal est un jeune lion dans Le Roi Lion de 1994 ?|Which main character is a young lion in The Lion King from 1994?|Welche Hauptfigur ist im König der Löwen von 1994 ein junger Löwe?|Simba|Nemo|Dumbo|Bambi
EASY|Quel animal est Nemo dans le film Le Monde de Nemo ?|What kind of animal is Nemo in Finding Nemo?|Was für ein Tier ist Nemo in Findet Nemo?|Poisson-clown~Clownfish~Clownfisch|Dauphin~Dolphin~Delfin|Tortue~Turtle~Schildkröte|Requin~Shark~Hai
EASY|Comment s'appelle le bonhomme de neige dans La Reine des neiges ?|What is the snowman's name in Frozen?|Wie heißt der Schneemann in Die Eiskönigin?|Olaf|Sven|Kristoff|Hans
EASY|Quel super-héros utilise généralement un bouclier rond orné d'une étoile ?|Which superhero usually uses a round shield decorated with a star?|Welcher Superheld benutzt gewöhnlich einen runden Schild mit einem Stern?|Captain America|Spider-Man|Batman|Superman
EASY|Comment s'appelle le cow-boy jouet dans Toy Story ?|What is the toy cowboy's name in Toy Story?|Wie heißt der Spielzeug-Cowboy in Toy Story?|Woody|Buzz|Rex|Andy
""",
    "logic": """
HARD|Trois machines produisent trois objets en trois minutes. Combien de minutes faut-il à six machines identiques pour produire six objets au même rythme ?|Three machines make three items in three minutes. How many minutes do six identical machines need to make six items at the same rate?|Drei Maschinen produzieren drei Stück in drei Minuten. Wie viele Minuten brauchen sechs identische Maschinen für sechs Stück bei gleichem Tempo?|3|6|9|12
HARD|Un livre et un stylo coûtent ensemble 11 euros. Le livre coûte 10 euros de plus que le stylo. Quel est le prix du stylo ?|A book and a pen cost 11 euros together. The book costs 10 euros more than the pen. How much does the pen cost?|Ein Buch und ein Stift kosten zusammen 11 Euro. Das Buch kostet 10 Euro mehr als der Stift. Wie viel kostet der Stift?|0,50 €~€0.50~0,50 €|1 €~€1~1 €|1,50 €~€1.50~1,50 €|5 €~€5~5 €
""",
    "mathematics": """
EASY|Quel est le périmètre d'un carré dont chaque côté mesure 9 cm ?|What is the perimeter of a square with sides of 9 cm?|Welchen Umfang hat ein Quadrat mit einer Seitenlänge von 9 cm?|36 cm|18 cm|27 cm|81 cm
""",
    "society-cultures": """
EASY|Quel objet utilise-t-on traditionnellement pour indiquer les dates et les mois de l'année ?|Which object is traditionally used to display the dates and months of the year?|Welcher Gegenstand zeigt traditionell die Tage und Monate eines Jahres an?|Calendrier~Calendar~Kalender|Boussole~Compass~Kompass|Dictionnaire~Dictionary~Wörterbuch|Balance~Scale~Waage
"""
}

LOGIC_EXPLANATIONS = [
    [
        "Chaque machine produit un objet en trois minutes. Six machines produisent donc six objets en trois minutes.",
        "Each machine makes one item in three minutes, so six machines make six items in three minutes.",
        "Jede Maschine produziert ein Stück in drei Minuten. Sechs Maschinen produzieren somit sechs Stück in drei Minuten."
    ],
    [
        "Si le stylo coûte x, le livre coûte x + 10. Ainsi 2x + 10 = 11, donc x = 0,50 euro.",
        "If the pen costs x, the book costs x + 10. Therefore 2x + 10 = 11, so x = 0.50 euros.",
        "Kostet der Stift x, kostet das Buch x + 10. Somit gilt 2x + 10 = 11 und x = 0,50 Euro."
    ]
]

def localize(value, index):
    parts = value.split("~")
    if len(parts) not in (1, 3):
        raise ValueError("Invalid translation")
    return parts[0] if len(parts) == 1 else parts[index]

total = 0

for category, data in DATA.items():
    packs = {lang: [] for lang in LANGUAGES}

    for row_index, line in enumerate(data.strip().splitlines()):
        difficulty, fr, en, de, answer, *wrong = line.split("|")

        if len(wrong) != 3:
            raise ValueError("Expected three distractors")

        values = [answer, *wrong]
        rng.shuffle(values)

        for i, lang in enumerate(LANGUAGES):
            correct = localize(answer, i)

            explanation = {
                "fr": f"La réponse correcte est : {correct}.",
                "en": f"The correct answer is {correct}.",
                "de": f"Die richtige Antwort lautet: {correct}."
            }[lang]

            if category == "logic":
                explanation = LOGIC_EXPLANATIONS[row_index][i]

            if category == "mathematics":
                explanation = [
                    "Le périmètre du carré est égal à 4 × 9 = 36 cm.",
                    "The square's perimeter is 4 × 9 = 36 cm.",
                    "Der Umfang des Quadrats beträgt 4 × 9 = 36 cm."
                ][i]

            options = [
                {
                    "text": localize(value, i),
                    "isCorrect": value == answer
                }
                for value in values
            ]

            if len({o["text"] for o in options}) != 4:
                raise ValueError("Duplicate options")

            packs[lang].append({
                "text": [fr, en, de][i],
                "difficulty": difficulty,
                "explanation": explanation,
                "options": options
            })

    for lang in LANGUAGES:
        path = (
            ROOT / "question-packs" / lang /
            f"{category}-completion-v1.json"
        )

        if path.exists():
            print("SKIPPED:", path)
            continue

        pack = {
            "version": 1,
            "language": lang,
            "category": category,
            "questions": packs[lang]
        }

        path.parent.mkdir(parents=True, exist_ok=True)

        path.write_text(
            json.dumps(pack, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8"
        )

        total += len(packs[lang])

        print(
            "CREATED:", category, lang,
            len(packs[lang]),
            dict(Counter(q["difficulty"] for q in packs[lang]))
        )

print("\n=== COMPLETION GENERATION FINISHED ===")
print("New questions:", total)
print("OpenAI API calls: 0")
print("Database unchanged.")
