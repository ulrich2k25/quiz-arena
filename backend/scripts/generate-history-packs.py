import json
import random
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parent.parent
LANGUAGES = ["fr", "en", "de"]
rng = random.Random(20261129)

packs = {lang: [] for lang in LANGUAGES}

DATA = """
EASY|En quelle année le mur de Berlin est-il tombé ?|In which year did the Berlin Wall fall?|In welchem Jahr fiel die Berliner Mauer?|1989|1985|1991|1995
EASY|En quelle année a commencé la Première Guerre mondiale ?|In which year did World War I begin?|In welchem Jahr begann der Erste Weltkrieg?|1914|1905|1918|1939
EASY|En quelle année a commencé la Seconde Guerre mondiale en Europe ?|In which year did World War II begin in Europe?|In welchem Jahr begann der Zweite Weltkrieg in Europa?|1939|1918|1933|1945
EASY|En quelle année Apollo 11 a-t-elle aluni ?|In which year did Apollo 11 land on the Moon?|In welchem Jahr landete Apollo 11 auf dem Mond?|1969|1961|1972|1981
EASY|En quelle année la Révolution française a-t-elle commencé ?|In which year did the French Revolution begin?|In welchem Jahr begann die Französische Revolution?|1789|1776|1815|1848
EASY|Qui est devenu président de l'Afrique du Sud en 1994 ?|Who became president of South Africa in 1994?|Wer wurde 1994 Präsident von Südafrika?|Nelson Mandela|Desmond Tutu|Thabo Mbeki|Kofi Annan
EASY|Quel navigateur a dirigé l'expédition espagnole arrivée aux Caraïbes en 1492 ?|Who led the Spanish expedition that reached the Caribbean in 1492?|Wer leitete 1492 die spanische Expedition in die Karibik?|Christophe Colomb / Christopher Columbus|Marco Polo|Vasco da Gama|James Cook
EASY|Qui était le premier président des États-Unis ?|Who was the first president of the United States?|Wer war der erste Präsident der Vereinigten Staaten?|George Washington|Abraham Lincoln|Thomas Jefferson|John Adams
EASY|Qui a découvert la pénicilline en 1928 ?|Who discovered penicillin in 1928?|Wer entdeckte 1928 das Penicillin?|Alexander Fleming|Louis Pasteur|Robert Koch|Edward Jenner
EASY|En quelle année l'Allemagne a-t-elle été réunifiée ?|In which year was Germany reunified?|In welchem Jahr wurde Deutschland wiedervereinigt?|1990|1989|1991|1993
MEDIUM|En quelle année Constantinople a-t-elle été conquise par les Ottomans ?|In which year did the Ottomans conquer Constantinople?|In welchem Jahr eroberten die Osmanen Konstantinopel?|1453|1492|1204|1517
MEDIUM|En quelle année la Magna Carta a-t-elle été scellée ?|In which year was Magna Carta sealed?|In welchem Jahr wurde die Magna Carta besiegelt?|1215|1066|1314|1415
MEDIUM|En quelle année Haïti a-t-elle proclamé son indépendance ?|In which year did Haiti declare independence?|In welchem Jahr erklärte Haiti seine Unabhängigkeit?|1804|1776|1821|1848
MEDIUM|En quelle année le Ghana est-il devenu indépendant ?|In which year did Ghana become independent?|In welchem Jahr wurde Ghana unabhängig?|1957|1945|1963|1970
MEDIUM|Qui était le premier chancelier de la République fédérale d'Allemagne ?|Who was the first chancellor of the Federal Republic of Germany?|Wer war der erste Bundeskanzler der Bundesrepublik Deutschland?|Konrad Adenauer|Willy Brandt|Ludwig Erhard|Helmut Schmidt
MEDIUM|Quel souverain de l'Empire du Mali a effectué un célèbre pèlerinage à La Mecque en 1324 ?|Which ruler of the Mali Empire made a famous pilgrimage to Mecca in 1324?|Welcher Herrscher des Malireiches unternahm 1324 eine berühmte Pilgerreise nach Mekka?|Mansa Musa|Askia Muhammad|Sonni Ali|Sundiata Keita
MEDIUM|En quelle année l'Organisation des Nations unies a-t-elle été fondée ?|In which year was the United Nations founded?|In welchem Jahr wurden die Vereinten Nationen gegründet?|1945|1919|1950|1960
MEDIUM|En quelle année la restauration de Meiji a-t-elle commencé au Japon ?|In which year did the Meiji Restoration begin in Japan?|In welchem Jahr begann die Meiji-Restauration in Japan?|1868|1848|1890|1905
MEDIUM|En quelle année le Cameroun sous administration française est-il devenu indépendant ?|In which year did French-administered Cameroon become independent?|In welchem Jahr wurde das französisch verwaltete Kamerun unabhängig?|1960|1957|1961|1965
MEDIUM|Quel navigateur portugais est arrivé à Calicut en 1498 ?|Which Portuguese navigator reached Calicut in 1498?|Welcher portugiesische Seefahrer erreichte 1498 Calicut?|Vasco da Gama|Pedro Álvares Cabral|Bartolomeu Dias|Fernão de Magalhães
HARD|En quelle année la bataille de Hastings a-t-elle eu lieu ?|In which year did the Battle of Hastings take place?|In welchem Jahr fand die Schlacht bei Hastings statt?|1066|1016|1086|1215
HARD|En quelle année la paix de Westphalie a-t-elle été conclue ?|In which year was the Peace of Westphalia concluded?|In welchem Jahr wurde der Westfälische Frieden geschlossen?|1648|1618|1688|1713
HARD|En quelle année la bataille d'Adoua a-t-elle eu lieu en Éthiopie ?|In which year did the Battle of Adwa take place in Ethiopia?|In welchem Jahr fand die Schlacht von Adwa in Äthiopien statt?|1896|1885|1901|1911
HARD|En quelle année s'est tenue la conférence de Bandung ?|In which year was the Bandung Conference held?|In welchem Jahr fand die Bandung-Konferenz statt?|1955|1949|1961|1973
HARD|En quelle année a été signé le traité de Tordesillas ?|In which year was the Treaty of Tordesillas signed?|In welchem Jahr wurde der Vertrag von Tordesillas unterzeichnet?|1494|1488|1500|1519
HARD|En quelle année la dynastie Ming a-t-elle été fondée en Chine ?|In which year was the Ming dynasty founded in China?|In welchem Jahr wurde die Ming-Dynastie in China gegründet?|1368|1271|1405|1644
HARD|Quel souverain a fondé l'Empire moghol en 1526 ?|Which ruler founded the Mughal Empire in 1526?|Welcher Herrscher gründete 1526 das Mogulreich?|Babur|Akbar|Humayun|Aurangzeb
HARD|En quelle année le Brésil a-t-il proclamé son indépendance ?|In which year did Brazil declare independence?|In welchem Jahr erklärte Brasilien seine Unabhängigkeit?|1822|1808|1831|1889
HARD|En quelle année la conférence de Bretton Woods a-t-elle eu lieu ?|In which year did the Bretton Woods Conference take place?|In welchem Jahr fand die Konferenz von Bretton Woods statt?|1944|1939|1947|1951
HARD|En quelle année l'empereur Auguste est-il mort ?|In which year did Emperor Augustus die?|In welchem Jahr starb Kaiser Augustus?|14|27|37|54
"""

for line in DATA.strip().splitlines():
    difficulty, fr, en, de, answer, *wrong = line.split("|")

    if len(wrong) != 3:
        raise ValueError("Expected three distractors")

    values = [answer, *wrong]

    if len(set(values)) != 4:
        raise ValueError("Duplicate answers")

    rng.shuffle(values)

    for lang, text in zip(LANGUAGES, [fr, en, de]):

        def localize(value):
            if value == "Christophe Colomb / Christopher Columbus":
                return {
                    "fr": "Christophe Colomb",
                    "en": "Christopher Columbus",
                    "de": "Christoph Kolumbus"
                }[lang]

            return value

        correct = localize(answer)

        explanations = {
            "fr": f"Le fait historique recherché correspond à : {correct}.",
            "en": f"The correct historical answer is {correct}.",
            "de": f"Die historisch richtige Antwort lautet: {correct}."
        }

        packs[lang].append({
            "text": text,
            "difficulty": difficulty,
            "explanation": explanations[lang],
            "options": [
                {
                    "text": localize(value),
                    "isCorrect": value == answer
                }
                for value in values
            ]
        })

total = 0

for lang in LANGUAGES:
    path = (
        ROOT / "question-packs" / lang /
        "history-curated-v1.json"
    )

    if path.exists():
        print("SKIPPED:", path)
        continue

    path.parent.mkdir(parents=True, exist_ok=True)

    pack = {
        "version": 1,
        "language": lang,
        "category": "history",
        "questions": packs[lang]
    }

    path.write_text(
        json.dumps(pack, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8"
    )

    total += len(packs[lang])

    print(
        "CREATED:", lang,
        len(packs[lang]),
        dict(Counter(q["difficulty"] for q in packs[lang]))
    )

print("\n=== HISTORY GENERATION COMPLETED ===")
print("New questions:", total)
print("OpenAI API calls: 0")
print("Database unchanged.")
