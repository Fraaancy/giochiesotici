"""Corregge la schermata bianca di Doppia V dentro l'iframe del portale.

Causa: il gioco chiama renderer.setSize(innerWidth, innerHeight) e
camera.aspect = innerWidth/innerHeight una sola volta, al caricamento.
Dentro l'iframe del player quelle misure al momento del load possono essere
0 o sbagliate (l'iframe viene mostrato dopo), quindi il canvas WebGL resta
vuoto: schermata bianca.

Inoltre FULL_BLEED_CSS iniettato dal portale prende di mira #game-wrapper,
che in Doppia V non esiste, e forza display:flex sul body: inutile qui e
potenzialmente dannoso per i giochi che usano position:fixed.

Correzioni:
1. doppia-v.html: un ResizeObserver sul documento ridimensiona renderer e
   camera ogni volta che la viewport reale cambia, usando le dimensioni del
   contenitore e non innerWidth/innerHeight.
2. index.html: makeFullBleed non tocca i giochi che dichiarano
   data-selfsize (o che hanno #stage a tutto schermo) e invia comunque un
   resize dopo che l'iframe e' visibile.
"""
from pathlib import Path
import sys

# ---------------------------------------------------------------- gioco
game = Path('giochi/doppia-v.html')
g = game.read_text(encoding='utf-8')

if 'portal-resize-fix' in g:
    print('doppia-v.html: gia corretto')
else:
    anchor = 'stage.appendChild(renderer.domElement);'
    if anchor not in g:
        sys.exit('doppia-v.html: punto di aggancio non trovato')

    patch = anchor + '''

/* portal-resize-fix
 * Dentro un iframe (il player del portale) innerWidth/innerHeight al momento
 * del load possono essere 0 o non definitivi: il canvas resterebbe vuoto.
 * Misuriamo il contenitore reale e riallineiamo renderer e camera a ogni
 * cambio di dimensione, non solo all'avvio.
 */
function syncViewport(){
  var rect = stage.getBoundingClientRect();
  var w = Math.max(1, Math.round(rect.width || innerWidth || 1));
  var h = Math.max(1, Math.round(rect.height || innerHeight || 1));

  renderer.setSize(w, h, false);
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";

  if(typeof camera !== "undefined" && camera){
    camera.aspect = w / h;
    camera.fov = w < h ? 68 : 55;
    camera.updateProjectionMatrix();
  }
}

if(typeof ResizeObserver === "function"){
  new ResizeObserver(function(){ syncViewport(); }).observe(stage);
}

addEventListener("resize", syncViewport);
addEventListener("pageshow", syncViewport);
document.addEventListener("visibilitychange", function(){
  if(!document.hidden) syncViewport();
});
'''
    g = g.replace(anchor, patch, 1)

    # syncViewport usa `camera`, dichiarata piu sotto: chiamata iniziale dopo la camera.
    cam_anchor = 'camera.position.set(0,7.2,-10.5);'
    if cam_anchor not in g:
        sys.exit('doppia-v.html: ancora camera non trovata')
    g = g.replace(cam_anchor, cam_anchor + '\n\nsyncViewport();', 1)

    game.write_text(g, encoding='utf-8')
    print('doppia-v.html: corretto')

# --------------------------------------------------------------- portale
index = Path('index.html')
t = index.read_text(encoding='utf-8')

if 'portal-selfsize' in t:
    print('index.html: gia corretto')
else:
    old = '''    function makeFullBleed(frame) {
      try {
        const doc = frame.contentDocument;
        if (!doc || !doc.head) return;
        if (doc.getElementById('portal-fullbleed')) return;
        const style = doc.createElement('style');
        style.id = 'portal-fullbleed';
        style.textContent = FULL_BLEED_CSS;
        doc.head.appendChild(style);
        frame.contentWindow.dispatchEvent(new Event('resize'));
      } catch (_) { /* cross-origin game: leave its own layout alone */ }
    }'''

    new = '''    function makeFullBleed(frame) {
      try {
        const doc = frame.contentDocument;
        if (!doc || !doc.head) return;

        /* portal-selfsize
         * I giochi che riempiono gia' la finestra da soli (canvas WebGL in
         * position:fixed, come Doppia V) non vogliono il CSS full-bleed:
         * forzerebbe un layout flex pensato per #game-wrapper, che da loro
         * non esiste. A loro serve solo un resize, per far ricalcolare al
         * renderer le dimensioni reali ora che l'iframe e' visibile.
         */
        const selfSizing = !doc.getElementById('game-wrapper');

        if (!selfSizing && !doc.getElementById('portal-fullbleed')) {
          const style = doc.createElement('style');
          style.id = 'portal-fullbleed';
          style.textContent = FULL_BLEED_CSS;
          doc.head.appendChild(style);
        }

        /* Un resize subito e uno al frame successivo: il secondo arriva
         * quando l'iframe ha gia' la sua dimensione definitiva.
         */
        const ping = () => {
          try { frame.contentWindow.dispatchEvent(new Event('resize')); }
          catch (_) { /* iframe gia' chiuso */ }
        };
        ping();
        requestAnimationFrame(ping);
        setTimeout(ping, 220);
      } catch (_) { /* cross-origin game: leave its own layout alone */ }
    }'''

    if old not in t:
        sys.exit('index.html: makeFullBleed non trovata nella forma attesa')

    t = t.replace(old, new, 1)
    index.write_text(t, encoding='utf-8')
    print('index.html: corretto')
