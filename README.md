# Giochini Esotici

Album di minigiochi HTML, uno per francobollo.

## Giochi

- **Chi remigrare?** — satira decisionale con seccature immaginarie; nessuna scelta riguarda persone o gruppi reali.

## Aggiungere un gioco
1. Metti il file HTML in `giochi/` (es. `giochi/dadi.html`).
2. Aggiungi una voce dentro l'array `[ ... ]` in `games.json`:
```json
[
  {
    "id": "dadi",
    "titolo": "Dadi Pazzi",
    "file": "giochi/dadi.html",
    "descrizione": "Tira i dadi e non fare sette.",
    "durata": "3 min",
    "icona": "🎲"
  }
]
```
`id`, `descrizione`, `durata` e `icona` sono facoltativi.
3. `git add . && git commit -m "Nuovo gioco" && git push` e l'action pubblica da sola.

## Provarlo in locale
`python -m http.server` e apri http://localhost:8000 (con doppio clic il browser blocca games.json).
