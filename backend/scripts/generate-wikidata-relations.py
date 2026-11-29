import argparse
import json
import random
import unicodedata
import time
from pathlib import Path
from collections import Counter
from datetime import datetime, timezone
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parent.parent
LANGUAGES = ["fr", "en", "de"]

CONFIG = {
    "films": {
        "category": "movies-tv",
        "class": "Q11424",
        "property": "P57",
        "templates": {
            "fr": "Qui a réalisé le film « {title} » ?",
            "en": "Who directed the film '{title}'?",
            "de": "Wer führte bei dem Film „{title}“ Regie?"
        },
        "explanations": {
            "fr": "Le film « {title} » a été réalisé par {answer}.",
            "en": "The film '{title}' was directed by {answer}.",
            "de": "Bei dem Film „{title}“ führte {answer} Regie."
        }
    },

    "novels": {
        "category": "arts-literature",
        "class": "Q8261",
        "property": "P50",
        "templates": {
            "fr": "Qui a écrit le roman « {title} » ?",
            "en": "Who wrote the novel '{title}'?",
            "de": "Wer schrieb den Roman „{title}“?"
        },
        "explanations": {
            "fr": "Le roman « {title} » a été écrit par {answer}.",
            "en": "The novel '{title}' was written by {answer}.",
            "de": "Der Roman „{title}“ wurde von {answer} geschrieben."
        }
    },

    "paintings": {
        "category": "arts-literature",
        "class": "Q3305213",
        "property": "P170",
        "templates": {
            "fr": "Qui a peint le tableau « {title} » ?",
            "en": "Who painted '{title}'?",
            "de": "Wer malte das Gemälde „{title}“?"
        },
        "explanations": {
            "fr": "Le tableau « {title} » est une œuvre de {answer}.",
            "en": "The painting '{title}' is a work by {answer}.",
            "de": "Das Gemälde „{title}“ ist ein Werk von {answer}."
        }
    },

    "compositions": {
        "category": "music",
        "class": "Q207628",
        "property": "P86",
        "templates": {
            "fr": "Qui a composé l'œuvre musicale « {title} » ?",
            "en": "Who composed the musical work '{title}'?",
            "de": "Wer komponierte das Musikwerk „{title}“?"
        },
        "explanations": {
            "fr": "L'œuvre musicale « {title} » a été composée par {answer}.",
            "en": "The musical work '{title}' was composed by {answer}.",
            "de": "Das Musikwerk „{title}“ wurde von {answer} komponiert."
        }
    }
}

parser = argparse.ArgumentParser()

parser.add_argument(
    "--topic",
    choices=["all", *CONFIG.keys()],
    default="all"
)

parser.add_argument(
    "--limit",
    type=int,
    default=100
)

parser.add_argument(
    "--refresh",
    action="store_true"
)

args = parser.parse_args()

if not 1 <= args.limit <= 500:
    raise SystemExit("Limit must be between 1 and 500.")


def normalize(text):
    return unicodedata.normalize(
        "NFKC", text
    ).casefold().strip()


def build_query(config):
    return """
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>

SELECT DISTINCT ?work
WHERE {
  {
    ?work wdt:P31 wd:CLASS_ID.
  }
  UNION
  {
    ?work wdt:P7937 wd:CLASS_ID.
  }
}
LIMIT ROW_LIMIT
""".replace(
        "CLASS_ID", config["class"]
    ).replace(
        "ROW_LIMIT", str(args.limit * 2)
    )


def request_query(query):
    url = (
        "https://query.wikidata.org/sparql?"
        + urlencode({
            "query": query,
            "format": "json"
        })
    )

    request = Request(
        url,
        headers={
            "Accept": "application/sparql-results+json",
            "User-Agent": (
                "QuizArena/1.0 "
                "(multilingual educational quiz project)"
            )
        }
    )

    with urlopen(request, timeout=75) as response:
        payload = json.load(response)

    return payload["results"]["bindings"]


def fetch_details(ids, config):
    values = " ".join(
        "<" + entity + ">"
        for entity in ids
    )

    query = """
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX wikibase: <http://wikiba.se/ontology#>

SELECT DISTINCT
  ?work ?person ?links
  ?workFr ?workEn ?workDe
  ?personFr ?personEn ?personDe
WHERE {
  VALUES ?work { ENTITY_VALUES }

  ?work wdt:PROPERTY_ID ?person;
        wikibase:sitelinks ?links.

  ?person wdt:P31 wd:Q5.

  FILTER NOT EXISTS {
    ?work wdt:PROPERTY_ID ?other.
    FILTER(?other != ?person)
  }

  ?work rdfs:label ?workFr, ?workEn, ?workDe.
  ?person rdfs:label ?personFr, ?personEn, ?personDe.

  FILTER(LANG(?workFr) = "fr")
  FILTER(LANG(?workEn) = "en")
  FILTER(LANG(?workDe) = "de")

  FILTER(LANG(?personFr) = "fr")
  FILTER(LANG(?personEn) = "en")
  FILTER(LANG(?personDe) = "de")
}
""".replace(
        "ENTITY_VALUES", values
    ).replace(
        "PROPERTY_ID", config["property"]
    )

    return request_query(query)


def save_cache(path, data):
    path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    temporary = path.with_suffix(".tmp")

    temporary.write_text(
        json.dumps(data, ensure_ascii=False, indent=2),
        encoding="utf-8"
    )

    temporary.replace(path)


def fetch(topic, config):
    cache = (
        ROOT / "data/wikidata" /
        f"{topic}-v3-{args.limit}.json"
    )

    data = None

    if cache.exists() and not args.refresh:
        data = json.loads(cache.read_text())

        if data.get("complete"):
            if data.get("rows"):
                print("CACHE:", topic)
                return data

            data = None

    if data is None:
        print("FETCHING IDENTIFIERS:", topic)

        identifiers = request_query(
            build_query(config)
        )

        ids = list(dict.fromkeys(
            row["work"]["value"]
            for row in identifiers
        ))

        data = {
            "retrievedAt": datetime.now(
                timezone.utc
            ).isoformat(),
            "ids": ids,
            "rows": [],
            "nextIndex": 0,
            "complete": False
        }

        save_cache(cache, data)

    ids = data["ids"]
    batch_size = 10

    print("IDENTIFIERS:", len(ids))
    print("RESUMING AT:", data["nextIndex"])

    for start in range(
        data["nextIndex"],
        len(ids),
        batch_size
    ):
        time.sleep(10)

        batch = ids[start:start + batch_size]

        print(
            "FETCHING DETAILS:",
            start + 1,
            "-",
            min(start + batch_size, len(ids)),
            "/",
            len(ids),
            flush=True
        )

        rows = fetch_details(batch, config)

        data["rows"].extend(rows)

        data["nextIndex"] = min(
            start + batch_size,
            len(ids)
        )

        save_cache(cache, data)

        print(
            "CHECKPOINT SAVED:",
            data["nextIndex"],
            "/",
            len(ids),
            flush=True
        )

    data["complete"] = True

    save_cache(cache, data)

    print("COMPLETE RECORDS:", len(data["rows"]))

    return data


def generate(topic, config):
    data = fetch(topic, config)

    records = {}

    for row in data["rows"]:
        work_id = row["work"]["value"]

        record = {
            "id": work_id,
            "personId": row["person"]["value"],
            "links": int(row["links"]["value"]),
            "titles": {
                lang: row[
                    "work" + lang.capitalize()
                ]["value"]
                for lang in LANGUAGES
            },
            "names": {
                lang: row[
                    "person" + lang.capitalize()
                ]["value"]
                for lang in LANGUAGES
            }
        }

        labels = [
            *record["titles"].values(),
            *record["names"].values()
        ]

        if any(
            not label.strip() or len(label) > 120
            for label in labels
        ):
            continue

        records[work_id] = record

    records = sorted(
        records.values(),
        key=lambda r: (-r["links"], r["id"])
    )

    title_counts = {
        lang: Counter(
            normalize(r["titles"][lang])
            for r in records
        )
        for lang in LANGUAGES
    }

    records = [
        r for r in records
        if all(
            title_counts[lang][
                normalize(r["titles"][lang])
            ] == 1
            for lang in LANGUAGES
        )
    ]

    print("ELIGIBLE WORKS:", topic, len(records))

    rng = random.Random(20261129)

    packs = {
        lang: []
        for lang in LANGUAGES
    }

    for record in records:
        if len(packs["fr"]) >= args.limit:
            break

        pool = records.copy()
        rng.shuffle(pool)

        chosen = [record]

        for alternative in pool:
            if any(
                alternative["personId"] == x["personId"]
                or any(
                    normalize(alternative["names"][lang])
                    == normalize(x["names"][lang])
                    for lang in LANGUAGES
                )
                for x in chosen
            ):
                continue

            chosen.append(alternative)

            if len(chosen) == 4:
                break

        if len(chosen) != 4:
            continue

        rng.shuffle(chosen)

        # Provisional difficulty based on notoriety.
        links = record["links"]

        difficulty = (
            "EASY" if links >= 70
            else "MEDIUM" if links >= 35
            else "HARD"
        )

        for lang in LANGUAGES:
            title = record["titles"][lang]
            answer = record["names"][lang]

            packs[lang].append({
                "text": config["templates"][lang].format(
                    title=title
                ),
                "difficulty": difficulty,
                "explanation": config["explanations"][lang].format(
                    title=title,
                    answer=answer
                ),
                "options": [
                    {
                        "text": x["names"][lang],
                        "isCorrect": (
                            x["personId"]
                            == record["personId"]
                        )
                    }
                    for x in chosen
                ],
                "metadata": {
                    "provider": "Wikidata",
                    "license": "CC0-1.0",
                    "entity": record["id"],
                    "answerEntity": record["personId"],
                    "property": config["property"],
                    "retrievedAt": data["retrievedAt"]
                }
            })

    total = 0

    for lang in LANGUAGES:
        if not packs[lang]:
            continue

        path = (
            ROOT / "question-packs" / lang /
            f'{config["category"]}-wikidata-{topic}.json'
        )

        if path.exists():
            print("SKIPPED EXISTING:", path)
            continue

        pack = {
            "version": 1,
            "language": lang,
            "category": config["category"],
            "questions": packs[lang]
        }

        path.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        path.write_text(
            json.dumps(
                pack,
                ensure_ascii=False,
                indent=2
            ) + "\n",
            encoding="utf-8"
        )

        print(
            "CREATED:",
            lang,
            topic,
            len(packs[lang]),
            dict(Counter(
                q["difficulty"]
                for q in packs[lang]
            ))
        )

        total += len(packs[lang])

    return total


topics = (
    list(CONFIG)
    if args.topic == "all"
    else [args.topic]
)

total = 0
failed = []

for topic in topics:
    try:
        total += generate(
            topic,
            CONFIG[topic]
        )

    except Exception as error:
        print("FAILED:", topic, str(error))
        failed.append(topic)

        if isinstance(error, HTTPError):
            if error.code in (429, 502, 503, 504):
                print(
                    "Wikidata temporarily unavailable."
                )
                print(
                    "Retry-After:",
                    error.headers.get("Retry-After")
                    or "Not specified"
                )
                print(
                    "Stopping remaining requests."
                )
                break

print("\n=== GENERATION SUMMARY ===")
print("New questions:", total)
print("Failed topics:", failed)
print("OpenAI API calls: 0")
print("Database unchanged.")

if failed:
    raise SystemExit(1)
