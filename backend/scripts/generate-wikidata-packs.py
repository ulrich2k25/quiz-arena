import argparse
import json
import random
import re
import unicodedata
from pathlib import Path
from collections import defaultdict
from datetime import datetime, timezone
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parent.parent

parser = argparse.ArgumentParser()
parser.add_argument("--limit", type=int, default=50)
parser.add_argument("--refresh", action="store_true")
args = parser.parse_args()

if not 1 <= args.limit <= 200:
    raise SystemExit("Limit must be between 1 and 200.")

LANGUAGES = ["fr", "en", "de"]

ENDPOINT = "https://query.wikidata.org/sparql"

CACHE = ROOT / "data/wikidata/capitals.json"

QUERY = """
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

SELECT DISTINCT
  ?country ?capital
  ?countryFr ?countryEn ?countryDe
  ?capitalFr ?capitalEn ?capitalDe
WHERE {
  ?country wdt:P31 wd:Q3624078;
           wdt:P36 ?capital.

  ?country rdfs:label ?countryFr,
                     ?countryEn,
                     ?countryDe.

  ?capital rdfs:label ?capitalFr,
                     ?capitalEn,
                     ?capitalDe.

  FILTER(LANG(?countryFr) = "fr")
  FILTER(LANG(?countryEn) = "en")
  FILTER(LANG(?countryDe) = "de")

  FILTER(LANG(?capitalFr) = "fr")
  FILTER(LANG(?capitalEn) = "en")
  FILTER(LANG(?capitalDe) = "de")
}
"""

def fetch_data():
    if CACHE.exists() and not args.refresh:
        print("Using local Wikidata cache.")
        return json.loads(CACHE.read_text())

    print("Downloading Wikidata data...")

    url = ENDPOINT + "?" + urlencode({
        "query": QUERY,
        "format": "json",
    })

    request = Request(url, headers={
        "Accept": "application/sparql-results+json",
        "User-Agent": (
            "QuizArena/1.0 "
            "(multilingual educational quiz generator)"
        ),
    })

    try:
        with urlopen(request, timeout=90) as response:
            payload = json.load(response)

    except HTTPError as error:
        if error.code == 429:
            raise SystemExit(
                "Wikidata rate limit reached. "
                "Respect Retry-After before trying again."
            )

        raise SystemExit(
            f"Wikidata HTTP error: {error.code}"
        )

    data = {
        "retrievedAt": datetime.now(
            timezone.utc
        ).isoformat(),
        "rows": payload["results"]["bindings"],
    }

    CACHE.parent.mkdir(parents=True, exist_ok=True)

    CACHE.write_text(
        json.dumps(data, ensure_ascii=False, indent=2)
        + "\n",
        encoding="utf-8",
    )

    return data


def normalize(value):
    return unicodedata.normalize(
        "NFKC", value
    ).casefold().strip()


data = fetch_data()

grouped = defaultdict(dict)

for row in data["rows"]:
    country_id = row["country"]["value"]
    capital_id = row["capital"]["value"]

    grouped[country_id][capital_id] = {
        "countryId": country_id,
        "capitalId": capital_id,
        "country": {
            lang: row[
                "country" + lang.capitalize()
            ]["value"]
            for lang in LANGUAGES
        },
        "capital": {
            lang: row[
                "capital" + lang.capitalize()
            ]["value"]
            for lang in LANGUAGES
        },
    }

records = []

for capitals in grouped.values():

    # Avoid countries with several recorded capitals.
    if len(capitals) != 1:
        continue

    record = next(iter(capitals.values()))

    labels = [
        *record["country"].values(),
        *record["capital"].values(),
    ]

    if any(
        not label.strip()
        or len(label) > 80
        or re.fullmatch(r"Q\d+", label)
        for label in labels
    ):
        continue

    records.append(record)

records.sort(key=lambda item: item["countryId"])

print("Countries retrieved:", len(grouped))
print("Eligible countries:", len(records))

if len(records) < 4:
    raise SystemExit("Not enough eligible countries.")

rng = random.Random(20261129)

selected = rng.sample(
    records,
    min(args.limit, len(records)),
)

templates = {
    "fr": {
        "question": "Quelle est la capitale du pays suivant : {country} ?",
        "explanation": "La capitale indiquée pour {country} est {capital}.",
    },
    "en": {
        "question": "What is the capital of the following country: {country}?",
        "explanation": "The recorded capital of {country} is {capital}.",
    },
    "de": {
        "question": "Wie heißt die Hauptstadt des folgenden Landes: {country}?",
        "explanation": "Die angegebene Hauptstadt von {country} ist {capital}.",
    },
}

packs = {lang: [] for lang in LANGUAGES}

for record in selected:
    candidates = [
        item for item in records
        if item["countryId"] != record["countryId"]
        and item["capitalId"] != record["capitalId"]
    ]

    rng.shuffle(candidates)

    chosen = [record]

    for candidate in candidates:
        if any(
            candidate["capitalId"] == item["capitalId"]
            or any(
                normalize(candidate["capital"][lang])
                == normalize(item["capital"][lang])
                for lang in LANGUAGES
            )
            for item in chosen
        ):
            continue

        chosen.append(candidate)

        if len(chosen) == 4:
            break

    if len(chosen) != 4:
        continue

    rng.shuffle(chosen)

    for lang in LANGUAGES:
        country = record["country"][lang]
        capital = record["capital"][lang]

        packs[lang].append({
            "text": templates[lang]["question"].format(
                country=country,
            ),
            "difficulty": "MEDIUM",
            "explanation": templates[lang]["explanation"].format(
                country=country,
                capital=capital,
            ),
            "options": [
                {
                    "text": item["capital"][lang],
                    "isCorrect": (
                        item["capitalId"] ==
                        record["capitalId"]
                    ),
                }
                for item in chosen
            ],
            "metadata": {
                "provider": "Wikidata",
                "license": "CC0-1.0",
                "country": record["countryId"],
                "capital": record["capitalId"],
                "property": "P36",
                "retrievedAt": data["retrievedAt"],
            },
        })

total = 0

for lang in LANGUAGES:
    path = (
        ROOT / "question-packs" / lang /
        "geography-wikidata-capitals.json"
    )

    path.parent.mkdir(parents=True, exist_ok=True)

    if path.exists():
        print("SKIPPED EXISTING PACK:", path)
        continue

    if not packs[lang]:
        continue

    pack = {
        "version": 1,
        "language": lang,
        "category": "geography",
        "questions": packs[lang],
    }

    path.write_text(
        json.dumps(
            pack,
            ensure_ascii=False,
            indent=2,
        ) + "\n",
        encoding="utf-8",
    )

    total += len(packs[lang])

    print(
        "CREATED:", path.name,
        lang, len(packs[lang]),
        "questions",
    )

print("\n=== GENERATION COMPLETED ===")
print("New questions:", total)
print("OpenAI API calls: 0")
print("Database unchanged.")
