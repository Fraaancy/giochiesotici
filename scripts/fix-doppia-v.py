"""Correzioni per Doppia V nel player del portale."""
from pathlib import Path
import sys

# ---------------------------------------------------------------- gioco
game = Path('giochi/doppia-v.html')
g = game.read_text(encoding='utf-8')
changed_game = False

# Mantiene la correzione viewport per gli iframe.
if 'portal-resize-fix' not in g:
    anchor = 'stage.appendChild(renderer.domElement);'
    if anchor not in g:
        sys.exit('doppia-v.html: punto di aggancio viewport non trovato')

    patch = anchor + '''

/* portal-resize-fix: riallinea canvas e camera alla dimensione reale dell'iframe. */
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
    cam_anchor = 'camera.position.set(0,7.2,-10.5);'
    if cam_anchor not in g:
        sys.exit('doppia-v.html: ancora camera non trovata')
    g = g.replace(cam_anchor, cam_anchor + '\n\nsyncViewport();', 1)
    changed_game = True

# Correzione principale: prima targetZ era player.z - 10.8. Alla partenza,
# con player.z=-7.5, portava la camera a z=-18.3, oltre il muro frontale
# collocato a z=-11. La parete quindi copriva tutta la scena.
if 'camera-wall-collision-fix' not in g:
    old = '''function updateCamera(dt){
  var portrait=innerWidth<innerHeight;
  var offsetZ=portrait?-8.9:-10.8;
  var height=portrait?8.5:7.1;

  var targetX=player.position.x*.54;
  var targetZ=player.position.z+offsetZ;

  camera.position.x=damp(camera.position.x,targetX,3.8,dt);
  camera.position.y=damp(camera.position.y,height,3.8,dt);
  camera.position.z=damp(camera.position.z,targetZ,3.8,dt);

  var look=new THREE.Vector3(
    player.position.x*.66,
    1.05,
    player.position.z+2.4
  );

  camera.lookAt(look);
}'''

    new = '''function updateCamera(dt){
  /* camera-wall-collision-fix
   * La camera deve restare dentro l'aula: i muri sono a z=-11 e z=16.
   * Il vecchio offset (-10.8) la spostava dietro il muro frontale appena
   * iniziava la partita. Un offset piu' corto e il clamp impediscono che
   * attraversi entrambe le pareti mentre segue Vera.
   */
  var portrait=innerWidth<innerHeight;
  var followDistance=portrait?4.2:5.2;
  var height=portrait?8.5:7.1;

  var targetX=clamp(player.position.x*.54,-11.1,11.1);
  var targetZ=clamp(player.position.z-followDistance,-9.7,14.4);

  camera.position.x=damp(camera.position.x,targetX,3.8,dt);
  camera.position.y=damp(camera.position.y,height,3.8,dt);
  camera.position.z=damp(camera.position.z,targetZ,3.8,dt);

  var look=new THREE.Vector3(
    player.position.x*.66,
    1.05,
    clamp(player.position.z+2.4,-8.8,15.0)
  );

  camera.lookAt(look);
}'''

    if old not in g:
        sys.exit('doppia-v.html: updateCamera non trovata nella forma attesa')
    g = g.replace(old, new, 1)
    changed_game = True

if changed_game:
    game.write_text(g, encoding='utf-8')
    print('doppia-v.html: correzioni applicate')
else:
    print('doppia-v.html: gia corretto')

# --------------------------------------------------------------- portale
index = Path('index.html')
t = index.read_text(encoding='utf-8')

if 'portal-selfsize' not in t:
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
        /* portal-selfsize: non alterare i giochi WebGL gia' fullscreen. */
        const selfSizing = !doc.getElementById('game-wrapper');
        if (!selfSizing && !doc.getElementById('portal-fullbleed')) {
          const style = doc.createElement('style');
          style.id = 'portal-fullbleed';
          style.textContent = FULL_BLEED_CSS;
          doc.head.appendChild(style);
        }
        const ping = () => {
          try { frame.contentWindow.dispatchEvent(new Event('resize')); }
          catch (_) {}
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
else:
    print('index.html: gia corretto')
