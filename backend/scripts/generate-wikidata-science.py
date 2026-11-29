import json
import random
import re
from pathlib import Path
from datetime import datetime, timezone
from urllib.request import Request, urlopen
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parent.parent
LANGUAGES = ["fr", "en", "de"]

QUERY = """
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

SELECT DISTINCT ?element ?symbol ?number ?fr ?en ?de
WHERE {
  ?element wdt:P31 wd:Q11344;
           wdt:P246 ?symbol;
           wdt:P1086 ?number;
           rdfs:label ?fr, ?en, ?de.

  FILTER(LANG(?fr) = "fr")
  FILTER(LANG(?en) = "en")
  FILTER(LANG(?de) = "de")
  FILTER(?number >= 1 && ?number <= 118)
}
ORDER BY ?number
"""

cache = ROOT / "data/wikidata/elements.json"

if cache.exists():
    data = json.loads(cache.read_text())
    print("Using cached scientific data.")
else:
    request = Request(
        "https://query.wikidata.org/sparql?"
        + urlencode({
            "query": QUERY,
            "format": "json"
        }),
        headers={
            "Accept": "application/sparql-results+json",
            "User-Agent": "QuizArena/1.0 (educational quiz generator)"
        }
    )

    print("Downloading chemical elements...")

    with urlopen(request, timeout=90) as response:
        payload = json.load(response)

    data = {
        "retrievedAt": datetime.now(timezone.utc).isoformat(),
        "rows": payload["results"]["bindings"]
    }

    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_text(
        json.dumps(data, ensure_ascii=False, indent=2)
    )

records = {}

for row in data["rows"]:
    number = int(row["number"]["value"])
    symbol = row["symbol"]["value"]

    if not re.fullmatch(r"[A-Z][a-z]?", symbol):
        continue

    record = {
        "id": row["element"]["value"],
        "symbol": symbol,
        "number": number,
        "names": {
            lang: row[lang]["value"]
            for lang in LANGUAGES
        }
    }

    if number in records and records[number] != record:
        raise SystemExit(
            f"Conflicting element data: {number}"
        )

    records[number] = record

elements = list(records.values())

if len(elements) != 118:
    raise SystemExit(
        f"Expected 118 elements, received {len(elements)}."
    )

if len({e["symbol"] for e in elements}) != 118:
    raise SystemExit("Duplicate chemical symbols.")

print("Validated element records:", len(elements))

templates = {
    "fr": {
        "symbol": "Quel est le symbole chimique de cet élément : {name} ?",
        "number": "Quel est le numéro atomique de cet élément : {name} ?",
        "explanation": "L'élément {name} possède le symbole {symbol} et le numéro atomique {number}."
    },
    "en": {
        "symbol": "What is the chemical symbol of this element: {name}?",
        "number": "What is the atomic number of this element: {name}?",
        "explanation": "The element {name} has the symbol {symbol} and atomic number {number}."
    },
    "de": {
        "symbol": "Welches chemische Symbol hat dieses Element: {name}?",
        "number": "Welche Ordnungszahl hat dieses Element: {name}?",
        "explanation": "Das Element {name} hat das Symbol {symbol} und die Ordnungszahl {number}."
    }
}

rng = random.Random(20261129)

common_elements = {
    "H", "C", "N", "O", "Na", "Mg",
    "Al", "Si", "P", "S", "Cl",
    "K", "Ca", "Fe", "Cu", "Zn",
    "Ag", "Sn", "Au", "Hg", "Pb"
}

packs = {lang: [] for lang in LANGUAGES}

for element in elements:
    for kind in ["symbol", "number"]:

        # Avoid two concepts already in the manual packs.
        if kind == "symbol" and element["symbol"] == "K":
            continue

        if kind == "number" and element["number"] == 6:
            continue

        alternatives = [
            other for other in elements
            if other["number"] != element["number"]
        ]

        if kind == "number":
            alternatives.sort(
                key=lambda other: abs(
                    other["number"] - element["number"]
                )
            )
            alternatives = alternatives[:10]

        chosen = [
            element,
            *rng.sample(alternatives, 3)
        ]

        rng.shuffle(chosen)

        if kind == "symbol":
            if element["symbol"] in common_elements:
                difficulty = "EASY"
            elif element["number"] <= 54:
                difficulty = "MEDIUM"
            else:
                difficulty = "HARD"
        else:
            difficulty = (
                "MEDIUM"
                if element["number"] <= 20
                else "HARD"
            )

        for lang in LANGUAGES:
            values = {
                "name": element["names"][lang],
                "symbol": element["symbol"],
                "number": element["number"]
            }

            packs[lang].append({
                "text": templates[lang][kind].format(**values),
                "difficulty": difficulty,
                "explanation": templates[lang]["explanation"].format(**values),
                "options": [
                    {
                        "text": str(item[kind]),
                        "isCorrect": item["id"] == element["id"]
                    }
                    for item in chosen
                ],
                "metadata": {
                    "provider": "Wikidata",
                    "license": "CC0-1.0",
                    "entity": element["id"],
                    "property": (
                        "P246" if kind == "symbol"
                        else "P1086"
                    ),
                    "retrievedAt": data["retrievedAt"]
                }
            })

total = 0

for lang in LANGUAGES:
    path = (
        ROOT / "question-packs" / lang /
        "science-wikidata-elements.json"
    )

    if path.exists():
        print("SKIPPED:", path)
        continue

    pack = {
        "version": 1,
        "language": lang,
        "category": "science",
        "questions": packs[lang]
    }

    path.write_text(
        json.dumps(
            pack,
            ensure_ascii=False,
            indent=2
        ) + "\n",
        encoding="utf-8"
    )

    total += len(packs[lang])
    print("CREATED:", lang, len(packs[lang]), "questions")

print("\n=== SCIENCE GENERATION COMPLETED ===")
print("New questions:", total)
print("OpenAI API calls: 0")
print("Database unchanged.")
