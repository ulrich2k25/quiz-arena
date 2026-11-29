import json
import random
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parent.parent
LANGUAGES = ["fr", "en", "de"]
rng = random.Random(20261129)

packs = {lang: [] for lang in LANGUAGES}


def add(difficulty, texts, explanations, answer, wrong):
    values = [answer, *wrong]

    if len(values) != 4 or len(set(values)) != 4:
        raise ValueError("Invalid answer options")

    rng.shuffle(values)

    for i, lang in enumerate(LANGUAGES):
        packs[lang].append({
            "text": texts[i],
            "difficulty": difficulty,
            "explanation": explanations[i],
            "options": [
                {
                    "text": str(value),
                    "isCorrect": value == answer
                }
                for value in values
            ]
        })


# EASY: arithmetic sequences

for start, step in [
    (2, 3), (4, 5), (10, 4), (3, 7), (12, 6)
]:
    sequence = [start + i * step for i in range(5)]
    display = ", ".join(map(str, sequence[:4]))
    answer = sequence[4]

    add(
        "EASY",
        [
            f"Quel nombre complète la suite : {display}, ... ?",
            f"Which number completes the sequence: {display}, ...?",
            f"Welche Zahl ergänzt die Folge: {display}, ...?"
        ],
        [
            f"On ajoute {step} à chaque terme.",
            f"Each term increases by {step}.",
            f"Jedes Glied wird um {step} erhöht."
        ],
        answer,
        [answer - 1, answer + 2, answer + step]
    )


# EASY: counting pairs

for pairs in [3, 6, 8, 11, 15]:
    answer = pairs * 2

    add(
        "EASY",
        [
            f"Combien de chaussures contient un ensemble de {pairs} paires ?",
            f"How many shoes are in a set of {pairs} pairs?",
            f"Wie viele Schuhe enthalten {pairs} Schuhpaare?"
        ],
        [
            f"Chaque paire contient deux chaussures : {pairs} × 2 = {answer}.",
            f"Each pair contains two shoes: {pairs} × 2 = {answer}.",
            f"Jedes Paar enthält zwei Schuhe: {pairs} × 2 = {answer}."
        ],
        answer,
        [answer - 2, answer + 1, answer + 4]
    )


# MEDIUM: geometric sequences

for start, ratio in [
    (2, 3), (3, 2), (5, 2), (1, 4), (4, 3)
]:
    sequence = [start * ratio ** i for i in range(5)]
    display = ", ".join(map(str, sequence[:4]))
    answer = sequence[4]

    add(
        "MEDIUM",
        [
            f"Quel est le prochain terme de cette suite : {display}, ... ?",
            f"What is the next term of this sequence: {display}, ...?",
            f"Was ist das nächste Glied dieser Folge: {display}, ...?"
        ],
        [
            f"Chaque terme est multiplié par {ratio}.",
            f"Each term is multiplied by {ratio}.",
            f"Jedes Glied wird mit {ratio} multipliziert."
        ],
        answer,
        [answer - ratio, answer + ratio, answer * 2]
    )


# MEDIUM: increasing differences

for start in [1, 4, 8, 12, 20]:
    sequence = [start]

    for difference in [2, 4, 6, 8]:
        sequence.append(sequence[-1] + difference)

    display = ", ".join(map(str, sequence))
    answer = sequence[-1] + 10

    add(
        "MEDIUM",
        [
            f"Quelle valeur poursuit cette suite : {display}, ... ?",
            f"Which value continues this sequence: {display}, ...?",
            f"Welcher Wert setzt diese Folge fort: {display}, ...?"
        ],
        [
            "Les écarts successifs sont 2, 4, 6, 8 puis 10.",
            "The successive differences are 2, 4, 6, 8 and then 10.",
            "Die aufeinanderfolgenden Differenzen sind 2, 4, 6, 8 und dann 10."
        ],
        answer,
        [answer - 2, answer + 2, answer + 4]
    )


# HARD: handshakes

for people in [5, 6, 7, 8, 10]:
    answer = people * (people - 1) // 2

    add(
        "HARD",
        [
            f"{people} personnes se serrent chacune la main une seule fois. Combien de poignées de main au total ?",
            f"{people} people each shake hands with every other person once. How many handshakes occur?",
            f"{people} Personen geben jeder anderen Person einmal die Hand. Wie viele Handschläge gibt es?"
        ],
        [
            f"Chaque paire est comptée une fois : {people} × {people - 1} / 2 = {answer}.",
            f"Each pair is counted once: {people} × {people - 1} / 2 = {answer}.",
            f"Jedes Paar zählt einmal: {people} × {people - 1} / 2 = {answer}."
        ],
        answer,
        [answer - 1, answer + 2, answer * 2]
    )


# HARD: rectangular grids

for width, height in [
    (2, 3), (3, 4), (4, 4), (3, 5), (4, 5)
]:
    answer = (
        width * (width + 1)
        * height * (height + 1) // 4
    )

    add(
        "HARD",
        [
            f"Combien de rectangles alignés sur les lignes, carrés inclus, contient une grille de {width} × {height} cases ?",
            f"How many grid-aligned rectangles, including squares, are in a {width} × {height} grid?",
            f"Wie viele gitterparallele Rechtecke einschließlich Quadraten enthält ein Raster mit {width} × {height} Feldern?"
        ],
        [
            f"On choisit deux lignes verticales et deux horizontales : {answer} possibilités.",
            f"Choose two vertical and two horizontal grid lines: {answer} possibilities.",
            f"Man wählt zwei vertikale und zwei horizontale Gitterlinien: {answer} Möglichkeiten."
        ],
        answer,
        [answer - width, answer + height, answer * 2]
    )


total = 0

for lang in LANGUAGES:
    path = (
        ROOT / "question-packs" / lang /
        "logic-generated-v1.json"
    )

    if path.exists():
        print("SKIPPED:", path)
        continue

    path.parent.mkdir(parents=True, exist_ok=True)

    pack = {
        "version": 1,
        "language": lang,
        "category": "logic",
        "questions": packs[lang]
    }

    path.write_text(
        json.dumps(pack, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8"
    )

    total += len(packs[lang])

    print(
        "CREATED:",
        lang,
        len(packs[lang]),
        dict(Counter(q["difficulty"] for q in packs[lang]))
    )

print("\n=== LOGIC GENERATION COMPLETED ===")
print("New questions:", total)
print("OpenAI API calls: 0")
print("Database unchanged.")
