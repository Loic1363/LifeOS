# Dictionary and translation services

Reference for the vocabulary module (ADR-0022). It records what the services document and what 135 read-only requests returned on 2026-11-14, sent with a generic User-Agent and no personal data. Only the API calls these services; the browser never does.

Each finding is marked:

- **confirmed by probe**: seen in a real response.
- **documented only**: stated by the service, not seen in a response.

## Sources

| Service | Address | Content |
| --- | --- | --- |
| Free Dictionary API | https://freedictionaryapi.com/ | Wiktionary entries as JSON, with translations; limits and attribution |
| Free Dictionary API (dictionaryapi.dev) | https://dictionaryapi.dev/ | Definitions and phonetics; no stated limits |
| Wiktionary APIs | https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits | Rate limits of the REST and Action APIs, User-Agent rule |
| kaikki.org | https://kaikki.org/dictionary/rawdata.html | Machine-readable extracts of the English and French Wiktionaries |
| MyMemory | https://mymemory.translated.net/doc/spec.php, https://mymemory.translated.net/doc/usagelimits.php | Translation request, daily allowance |
| DeepL API | https://developers.deepl.com/api-reference/translate | Translation request, context, authentication |

## Words tested

"work out", "workout", "awkward", "that's what she said", "to pull a prank" (also "pull a prank"), "nevertheless", "bummer", "get along", "assistant to the regional manager".

## Summary

| | Free Dictionary API (freedictionaryapi.com) | dictionaryapi.dev | Wiktionary, direct | kaikki.org | MyMemory | DeepL API Free |
| --- | --- | --- | --- | --- | --- | --- |
| Senses with part of speech | yes, "work out" has 14 | yes, fewer: "work out" has 8 | yes | yes | no | no |
| Examples | yes, with quotations apart | yes | yes | yes | no | no |
| Phonetics | IPA, UK and US | one phonetic text | IPA | IPA | no | no |
| Pronunciation audio | no | listed; the address tested answered 404 | file names on Wikimedia Commons | ready MP3 addresses on Wikimedia Commons | no | no |
| French | per sense, only where Wiktionary has one | none | per sense, in wikitext | English extract: per sense gloss; French extract: French meanings of English words | per text sent | per text sent |
| Words found, of 9 | 7 | 6 | not completed (rate limited) | 7 English, 6 French | 9 | not tested |
| Response time | 0.2 to 0.6 s | 0.3 to 0.9 s | 0.1 to 2.9 s | 0.05 to 0.6 s | 0.4 to 1.4 s | not tested |
| Key | none | none | none | none | none | required |
| Stated limit | 1000 requests per hour per IP | none stated | 10 requests per minute without a contact, 200 with one | none stated | 5000 characters per day, 50,000 with an email | monthly allowance, not confirmed |
| Terms | CC BY-SA 4.0, link to Wiktionary, visible mention | none stated; answers carry CC BY-SA 3.0 | CC BY-SA | Wiktionary data; a link is appreciated | no crawling, one paragraph at most, no circumvention of limits | per contract |

## Free Dictionary API, freedictionaryapi.com

### Entry (confirmed by probe)

`GET https://freedictionaryapi.com/api/v1/entries/en/<term>?translations=true` returns `{ word, entries, source }`. A term without an entry answers HTTP 200 with `entries: []`.

| Field | Type | Use |
| --- | --- | --- |
| `entries[].partOfSpeech` | string | Part of speech: `verb`, `noun`, `adjective`, `adverb`, `interjection`, `phrase`, … |
| `entries[].pronunciations[]` | `{ type, text, tags }` | IPA with `UK`, `US` or other tags; `type` is `ipa` or `enpr` |
| `entries[].senses[].definition` | string | English definition, with its labels in front: "(intransitive) To exercise, especially by lifting weights." |
| `entries[].senses[].tags` | string[] | Labels; `form of` marks an inflected form |
| `entries[].senses[].examples` | string[] | Usage examples; some are lists of related words ("Near-synonyms: hash out, hammer out") |
| `entries[].senses[].quotes` | `{ text, reference }[]` | Quotations, not used |
| `entries[].senses[].translations[]` | `{ language: { code, name }, word }` | Translations of that sense in every language; French is `fr` |
| `entries[].senses[].subsenses[]` | sense[] | Finer senses, same shape |
| `source.url` | address | Page of the word on Wiktionary, used for the credit link |
| `entries[].forms`, `synonyms`, `antonyms` | — | Present, not used |

- There is no parameter to ask for one language only: the translations of every language come, and French is picked from them. "nevertheless" weighs 21 kB.
- No pronunciation audio.
- The term is matched exactly: "Awkward" and "that’s what she said" with a typographic apostrophe return no entry, "awkward" and the straight apostrophe do.
- An inflected form answers with a single sense "present participle and gerund of work out", tagged `form of`.

### Limits and terms (documented only)

- 1000 requests per hour per IP address, reset at the start of each hour (UTC); beyond it HTTP 429. No key.
- Data from Wiktionary under CC BY-SA 4.0, refreshed about once a month.
- Asked in return: a link to the Wiktionary page given in the answer, and a visible mention of FreeDictionaryAPI.com.

No rate-limit header was returned and no 429 was received during the probe.

### Words tested (confirmed by probe)

| Typed | Senses | French per sense |
| --- | --- | --- |
| `work out` | 14, verb | "To calculate": calculer. "To exercise, especially by lifting weights": s'entraîner. The 12 others have none, among them "To succeed; to result in a satisfactory situation" |
| `workout` | 3, noun | "An exercise session": entraînement. 2 without |
| `awkward` | 4 adjective, 1 noun | "Lacking dexterity": maladroit, gauche. "Not easily managed; embarrassing": embarrassant. "Lacking social skills" has none |
| `that's what she said` | 1, phrase | none |
| `to pull a prank`, `pull a prank` | no entry | — |
| `nevertheless` | 1, adverb | cependant, pourtant, néanmoins, toutefois, nonobstant, malgré tout, cela étant, tout de même |
| `bummer` | 8 in 5 entries | "A disappointment, a pity, a shame": déception, flop. 7 without |
| `get along` | 3, verb | "To interact or coexist well": s'entendre. "To survive; to do well enough": se débrouiller. 1 without |
| `assistant to the regional manager` | no entry | — |

A French translation exists for the most common sense of most words and is missing for the others, which is why a second source of French is needed.

## dictionaryapi.dev

`GET https://api.dictionaryapi.dev/api/v2/entries/en/<term>` returns an array of entries with `phonetic`, `phonetics[].audio`, and `meanings[].definitions[]` holding `definition` and `example`. An unknown term answers HTTP 404. (confirmed by probe)

- Fewer senses than Wiktionary has: 8 for "work out", 3 for "get along". No French.
- Pronunciation audio is listed for "awkward", "nevertheless", "bummer" and "get along", not for "work out" or "workout"; the address tested (`…/pronunciations/en/awkward-us.mp3`) answered HTTP 404.
- 6 of the 9 words found: neither "that's what she said" nor the two expressions.
- Each answer carried `x-ratelimit-limit: 450`; the period is not stated. The site states no limit and no licence; answers carry "CC BY-SA 3.0". (confirmed by probe)

Not used: it gives less than freedictionaryapi.com from the same source, and its audio could not be fetched.

## Wiktionary, direct

- `GET https://en.wiktionary.org/api/rest_v1/page/definition/<term>` returns definitions and examples as HTML fragments per part of speech, without translations. (confirmed by probe)
- `GET https://en.wiktionary.org/w/api.php?action=parse&page=<term>&prop=wikitext` returns the wikitext, where translations sit in tables per sense (`{{trans-top|to exercise}}` … `{{t+|fr|s'entraîner}}`) and audio as Commons file names. (confirmed by probe)
- Requests without a contact in the User-Agent are limited to 10 per minute; the probe received HTTP 429 with `retry-after` between 1 and 35 seconds after about ten requests in a minute. A User-Agent with a contact address or URL is allowed 200 per minute. (confirmed by probe for the 429, documented only for the figures)

Not used: freedictionaryapi.com gives the same senses and translations already parsed, and a direct client would have to read wikitext.

## kaikki.org

Extracts of Wiktionary, one file per word, as JSON lines. (confirmed by probe)

- English Wiktionary: `GET https://kaikki.org/dictionary/English/meaning/<first letter>/<first two letters>/<term>.jsonl`. One line per entry with `pos`, `senses[]` (`glosses`, `examples`, `tags`, `form_of`), `translations[]` and `sounds[]`.
- `sounds[]` holds `{ ipa, tags }` items and `{ audio, mp3_url, ogg_url, tags }` items. `mp3_url` points to `https://upload.wikimedia.org/wikipedia/commons/…`.
- French Wiktionary: `GET https://kaikki.org/frwiktionary/Anglais/meaning/<first letter>/<first two letters>/<term>.jsonl`, with French glosses of the English word.
- An unknown term answers HTTP 404. Answers carried `cache-control: max-age=600`.
- The site states no rate limit and no terms for these files; it says the data is refreshed about once a week and that a link is appreciated. The layout of the addresses is not documented.

| Typed | Audio (English extract) | French meanings (French extract) |
| --- | --- | --- |
| `work out` | 1 MP3, US | Supputer, calculer, estimer. Résoudre. Prendre de l’exercice. |
| `workout` | 1 MP3 | Séance, une période d’exercices physiques. Two more |
| `awkward` | 3 MP3, US and Australia | Maladroit ou inélégant. Embarrassant, malcommode. Gênant, inconfortable, malaisant. |
| `that's what she said` | 2 MP3, US | not found |
| `nevertheless` | 2 MP3, UK and US | Néanmoins, cependant. |
| `bummer` | 1 MP3, US | Déception, désappointement. |
| `get along` | 1 MP3, Australia | Se débrouiller. S’entendre. |
| the two expressions | not found | not found |

Pronunciation files fetched from Wikimedia Commons: MP3 of 19 to 31 kB, `audio/mpeg`, 0.16 to 0.24 s each. (confirmed by probe)

## MyMemory

### Translation (confirmed by probe)

`GET https://api.mymemory.translated.net/get?q=<text>&langpair=en|fr` returns `{ responseData: { translatedText, match }, quotaFinished, responseStatus, matches[] }`. `matches` lists human segments from its memory and a machine translation (`created-by: "MT!"`).

| Sent | Answer |
| --- | --- |
| `work out` | faire de l'exercice physique; other matches: travailler, Chômage |
| `awkward` | maladroit; other match: délicat |
| `bummer` | Dommage |
| `get along` | bien s'entendre; other match: Se débrouiller |
| `to pull a prank` | faire une farce |
| `assistant to the regional manager` | adjoint au directeur; the machine translation among the matches reads "Assistant(e) du directeur régional" |
| `To succeed; to result in a satisfactory situation.` | Réussir ; aboutir à une situation satisfaisante. |
| `To exercise, especially by lifting weights.` | Faire de l'exercice, en particulier en soulevant des poids. |
| `Lacking social skills, or uncomfortable with social interaction.` | Manque de compétences sociales ou inconfort dans les interactions sociales. |
| `A disappointment, a pity, a shame.` | Une déception, un regret, une honte. |
| `I'm working out today` | Je fais de l'exercice aujourd'hui |
| `It didn't work out between us` | Ça n'a pas marché entre nous |

- A word alone gets one meaning, often not the one of the scene: this is the failure the vocabulary module exists for.
- A definition is translated faithfully, so the French of a sense can be the translation of its definition. It reads as an explanation, not as an equivalent word, and can miss the part of speech (the "awkward" line above is a noun phrase for an adjective).
- It is the only tested service that answers for the expressions no dictionary knows.

### Limits and terms (documented only)

- 5000 characters per day without identification; 50,000 with a valid email in the `de` parameter. `q` holds at most 500 bytes.
- When the allowance is used up the answer says so (`quotaFinished`, status 429). Not seen during the probe, which sent about 600 characters.
- Automated access is permitted; crawling the memory, translating more than one paragraph at once and circumventing the limits are not.

## DeepL API Free

Not tested: it needs a key. (documented only)

- `POST https://api-free.deepl.com/v2/translate` with the header `Authorization: DeepL-Auth-Key <key>`; paid keys use `https://api.deepl.com`.
- Several `text` values in one request, up to 128 KiB, each translated independently.
- `context` influences the translation without being translated and is not billed.
- HTTP 456 means the allowance is used up; 429 asks to slow down.
- The monthly allowance of the free plan could not be read on 2026-11-14: the page describing the plans refused the request.

## Combination chosen

Chosen by the project lead on 2026-11-14.

| Need | Source | Without a key |
| --- | --- | --- |
| Senses, part of speech, examples, phonetics | freedictionaryapi.com, one request | yes |
| French of a sense | the Wiktionary translation of that sense when it has one | yes |
| French of a sense without one | machine translation of its definition: MyMemory, or DeepL when a key is set | yes, within 5000 characters a day |
| French of a term no dictionary knows | machine translation of the term, as a suggestion | yes |
| Pronunciation | MP3 address from the English extract of kaikki.org, file from Wikimedia Commons | yes |

What a key or a contact adds:

- `DEEPL_API_KEY`: DeepL replaces MyMemory. All the definitions of a lookup go in one request, with the term as context.
- `MYMEMORY_CONTACT`: an email address sent to MyMemory in the `de` parameter, which raises the allowance to 50,000 characters a day.

Both live only in the root `.env`, are empty in `.env.example`, and are optional.

### Option not retained

The French extract of kaikki.org gives meanings written for French readers ("Gênant, inconfortable, malaisant" for "awkward"), often better than a machine translation. They form a second list that does not line up with the English senses of Wiktionary, so they are not offered as choices. They could become a second group of choices in the add panel, or a reference line under the term.

## How LifeOS uses the services

| Rule | freedictionaryapi.com | kaikki.org | MyMemory | DeepL |
| --- | --- | --- | --- | --- |
| Pause between two requests | 0.25 s | 0.25 s | none; 4 at a time at most | none |
| Timeout | 6 s | 4 s; 10 s for the audio file | 6 s | 8 s |
| Cache, in memory | lookups, 10 minutes | with the lookup | translations, 10 minutes | translations, 10 minutes |
| Requests for one lookup | 1 to 4 | 1 | 1 per sense without French, 12 at most; 1 for a term without entry | 1 |
| User-Agent | `LifeOS` | `LifeOS` | `LifeOS` | `LifeOS` |

- **Normalisation.** A term is trimmed, its inner spaces are collapsed and typographic apostrophes become straight ones. Two terms are the same word when they are equal after that and after lower-casing.
- **Lookup.** The term is asked as typed, then in lower case, then without a leading "to". When the answer only holds an inflected form ("working out"), its base form ("work out") is asked and offered in its place; the panel says so.
- **Senses.** Every sense and finer sense is offered, 30 at most. The example is the first usage example that is not a list of related words. French words of a sense are joined by commas and marked as coming from the dictionary. The senses that Wiktionary gives in French are listed first, then the others, each group in the order of the dictionary: for "work out", "calculer" and "s'entraîner" come before the twelve other senses. The add panel shows six senses and the rest on demand.
- **Machine translation.** The first 12 senses without French have their definition translated and are marked "machine translation". The usage labels in front of a definition ("(intransitive)") are not sent, so they are not translated. When the allowance is used up, or the translator cannot be reached, the senses come without French and the panel says which of the two happened.
- **Measured through LifeOS** on 2026-11-14, without a key: "work out" (14 senses, 12 machine translations in four lanes) in 3.9 s, then 0.5 s from the cache; "awkward", "workout", "get along" and "that's what she said" in 1.2 to 1.3 s; "nevertheless", which needs no machine translation, in 0.25 s; "bummer" (6 machine translations) in 2.0 s. The pronunciation of "work out" was stored as a 19,032-byte MP3.
- **Pronunciation.** The first MP3 tagged US is kept, otherwise the first one. Its address must start with `https://upload.wikimedia.org/`. The file, 500 kB at most, is fetched when the word is saved and stored in the database; a word is saved without it when it cannot be fetched.
- **Failures.** A timeout, an unreachable service, HTTP 429, a server error or an unreadable body from freedictionaryapi.com make the lookup route answer HTTP 503 with the code `dictionary_unavailable`. The panel says so, offers "Try again" and the fields to write the meaning by hand. A failure of kaikki.org only means no pronunciation.
- **Offline.** A word is stored with its chosen senses, its phonetics and its pronunciation file. The Vocabulary view, the word panel and the audio are answered from the database alone.
- **Credit.** The word panel links to the page of the word on Wiktionary and names FreeDictionaryAPI.com.
- **Not verified live.** DeepL (no key), a used-up MyMemory allowance, and an HTTP 429 from freedictionaryapi.com: handled and tested on written responses of the documented shape.
