# Giochini Esotici

Album di minigiochi da giocare nel browser, uno per francobollo.

## Giochi

- **Doppia V — L'Ora del Silenzio** — arcade 3D (Three.js/WebGL).
- **Scappa da Clizia** — endless runner su Canvas 2D.
- **Chi remigrare?** — satira decisionale con seccature immaginarie; nessuna scelta riguarda persone o gruppi reali.

## Tecnologia: quello che vuoi, basta che giri nel browser

Il sito è statico (GitHub Pages), quindi **l'unico requisito è che il gioco finisca in file che il browser sa caricare**. Non deve essere per forza HTML scritto a mano:

| Approccio | Come si consegna |
| :--- | :--- |
| HTML + CSS + JS vanilla | un singolo `.html` in `giochi/` |
| Canvas 2D / WebGL puro | `.html` + eventuali `.js` in `assets/` |
| Three.js, PixiJS, Phaser, Babylon | `.html` + libreria in `assets/` (già fatto per `three.min.js`) |
| TypeScript / ES modules / bundler (Vite, esbuild) | **compila** e committa solo l'output in `giochi/` |
| Rust / C / C++ → WebAssembly | `.wasm` in `assets/` + loader JS nell'`.html` |
| Unity/Godot Web export | esporta e metti la cartella in `giochi/<nome>/` |

Regole pratiche:

- **Niente server**: solo file statici (no PHP, no Node a runtime, no DB).
- **Percorsi relativi**: il gioco viene caricato dentro un `<iframe>` da `giochi/`, quindi referenzia gli asset come `../assets/...`.
- **Peso**: tieni il singolo gioco sotto ~5–8 MB, così l'iframe si apre subito.
- **Build automatica (opzionale)**: se vuoi usare un bundler, aggiungi uno step `npm ci && npm run build` in `.github/workflows/deploy.yml` prima di `upload-pages-artifact`, e committa il sorgente in una cartella a parte (es. `src/`).

## Aggiungere un gioco

1. Metti il gioco in `giochi/` (es. `giochi/dadi.html` oppure `giochi/mio-gioco/index.html`).
2. Aggiungi una voce dentro l'array `[ ... ]` in `games.json`:
```json
[
  {
    "id": "dadi",
    "titolo": "Dadi Pazzi",
    "file": "giochi/dadi.html",
    "descrizione": "Tira i dadi e non fare sette.",
    "durata": "3 min",
    "icona": "🎲",
    "categoria": "Casual",
    "tech": "Canvas 2D"
  }
]
```
`id`, `descrizione`, `durata`, `icona`, `categoria` e `tech` sono facoltativi. Altri campi supportati dalla UI: `difficolta`, `novita`, `inEvidenza`, `badge`, `colori` (`[coloreA, coloreB, glow]`).
3. `git add . && git commit -m "Nuovo gioco" && git push` e l'action pubblica da sola.

## Provarlo in locale

`python -m http.server` e apri http://localhost:8000 (con doppio clic il browser blocca `games.json`).
