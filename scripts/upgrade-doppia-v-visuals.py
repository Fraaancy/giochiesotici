from pathlib import Path

p=Path('giochi/doppia-v.html')
s=p.read_text(encoding='utf-8')
if 'doppia-v-premium-visuals' in s:
    print('Restyling gia applicato')
else:
    css=r'''
/* doppia-v-premium-visuals */
#stage::after{content:"";position:fixed;inset:0;pointer-events:none;background:linear-gradient(115deg,rgba(255,224,170,.055),transparent 28%,transparent 72%,rgba(88,160,255,.05));mix-blend-mode:screen}
#grade{background:radial-gradient(ellipse at 50% 46%,transparent 28%,rgba(1,4,10,.2) 68%,rgba(1,3,9,.68) 100%),linear-gradient(180deg,rgba(10,24,42,.02),rgba(3,7,14,.24));mix-blend-mode:normal}
#grade::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(90,178,255,.045),transparent 24%,transparent 76%,rgba(255,199,119,.035));mix-blend-mode:screen}
.glass{background:linear-gradient(145deg,rgba(25,39,65,.72),rgba(5,12,25,.58));border-color:rgba(197,224,255,.2);box-shadow:inset 0 1px 0 rgba(255,255,255,.2),inset 0 -1px 0 rgba(74,130,190,.12),0 18px 50px rgba(0,0,0,.32);backdrop-filter:blur(22px) saturate(165%);-webkit-backdrop-filter:blur(22px) saturate(165%)}
.panel{border-color:rgba(193,220,255,.22);background:radial-gradient(circle at 50% 0,rgba(96,119,255,.16),transparent 38%),linear-gradient(145deg,rgba(22,37,63,.94),rgba(4,10,23,.97));box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 45px 140px rgba(0,0,0,.72),0 0 80px rgba(91,103,255,.1)}
.logo{filter:drop-shadow(0 8px 28px rgba(86,103,255,.24))}.primary{position:relative;overflow:hidden}.primary::after{content:"";position:absolute;inset:-80% -30%;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.38) 50%,transparent 60%);transform:translateX(-70%) rotate(8deg);transition:transform .7s ease}.primary:hover::after{transform:translateX(70%) rotate(8deg)}
.track{border:1px solid rgba(255,255,255,.08)}.fill{filter:saturate(1.12)}
.objective{box-shadow:inset 0 1px rgba(255,255,255,.18),0 10px 35px rgba(0,0,0,.3)}
@media (min-width:900px){.topbar{padding-top:18px}.stat{min-width:76px}.objective{top:98px}}
'''
    s=s.replace('</style>',css+'\n</style>',1)

    js=r'''
/* Enhanced classroom art pass: richer architecture, props, atmosphere and depth. */
function createPremiumAtmosphere(){
  var root=new THREE.Group();
  root.name="premium-classroom-detail";
  world.add(root);

  var white=new THREE.MeshStandardMaterial({color:0xe9edf2,roughness:.58,metalness:.04});
  var navy=new THREE.MeshStandardMaterial({color:0x25384b,roughness:.48,metalness:.18});
  var brass=new THREE.MeshStandardMaterial({color:0xc99b4d,roughness:.3,metalness:.72});
  var green=new THREE.MeshStandardMaterial({color:0x315f49,roughness:.8});
  var soil=new THREE.MeshStandardMaterial({color:0x3c281e,roughness:1});

  /* Architectural depth: skirting, ceiling beams and window ledges. */
  root.add(box(24.5,.22,.18,navy,0,.12,15.68),box(24.5,.22,.18,navy,0,.12,-10.68));
  root.add(box(.18,.22,26.2,navy,-12.18,.12,2.5),box(.18,.22,26.2,navy,12.18,.12,2.5));
  [-8,-2,4,10].forEach(function(z){
    var beam=box(24.3,.15,.18,white,0,7.42,z);beam.castShadow=false;root.add(beam);
  });
  [-5,1.1,7.2].forEach(function(z){root.add(box(.38,.18,4.35,MAT.wood,11.72,2.62,z));});

  /* Wall clock with real hands. */
  var clockGroup=new THREE.Group();
  var face=new THREE.Mesh(new THREE.CylinderGeometry(.58,.58,.12,32),white);face.rotation.x=Math.PI/2;
  var rim=new THREE.Mesh(new THREE.TorusGeometry(.59,.055,10,32),brass);rim.rotation.x=Math.PI/2;
  var hand1=box(.045,.48,.035,navy,0,.18,-.09);hand1.rotation.z=-.55;
  var hand2=box(.035,.36,.04,navy,.12,.1,-.1);hand2.rotation.z=.9;
  clockGroup.add(face,rim,hand1,hand2);clockGroup.position.set(-8.8,5.65,-10.42);root.add(clockGroup);

  /* Two plants break up the hard classroom geometry. */
  [[-10.7,-8.9],[10.6,14.2]].forEach(function(pos){
    var plant=new THREE.Group();
    var pot=new THREE.Mesh(new THREE.CylinderGeometry(.42,.31,.72,16),new THREE.MeshStandardMaterial({color:0xa96545,roughness:.72}));pot.position.y=.36;pot.castShadow=true;
    var dirt=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.04,16),soil);dirt.position.y=.73;
    plant.add(pot,dirt);
    for(var i=0;i<9;i++){
      var leaf=new THREE.Mesh(new THREE.SphereGeometry(.16,10,7),green);
      var a=i/9*TAU;leaf.scale.set(.6,2.2,.45);leaf.rotation.z=Math.sin(a)*.65;leaf.position.set(Math.cos(a)*.24,.92+(i%3)*.18,Math.sin(a)*.24);leaf.castShadow=true;plant.add(leaf);
    }
    plant.position.set(pos[0],0,pos[1]);root.add(plant);
  });

  /* Soft sunlight patches and shafts near the windows. */
  var rayMat=new THREE.MeshBasicMaterial({color:0xffe5b2,transparent:true,opacity:MOBILE?.035:.065,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  [-5,1.1,7.2].forEach(function(z){
    var ray=new THREE.Mesh(new THREE.PlaneGeometry(4.5,6.5),rayMat);ray.rotation.y=-Math.PI/2;ray.rotation.z=-.16;ray.position.set(10.9,3.6,z);root.add(ray);
    var pool=new THREE.Mesh(new THREE.PlaneGeometry(5.4,2.8),rayMat);pool.rotation.x=-Math.PI/2;pool.rotation.z=.13;pool.position.set(8.6,.018,z+1);root.add(pool);
  });

  /* Floating dust catches the light without expensive post-processing. */
  if(!MOBILE){
    var count=220, geo=new THREE.BufferGeometry(), data=new Float32Array(count*3);
    for(var d=0;d<count;d++){data[d*3]=rand(-11.5,11.5);data[d*3+1]=rand(.4,7.1);data[d*3+2]=rand(-10,15.2);}
    geo.setAttribute('position',new THREE.BufferAttribute(data,3));
    var dust=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffefcf,size:.025,transparent:true,opacity:.34,depthWrite:false,blending:THREE.AdditiveBlending}));
    dust.userData.premiumDust=true;root.add(dust);
  }

  /* Accent lights improve silhouettes while keeping mobile cost low. */
  var frontFill=new THREE.PointLight(0x7fb8ff,MOBILE?.18:.38,13);frontFill.position.set(-7,4,-5);root.add(frontFill);
  var warmFill=new THREE.PointLight(0xffb36c,MOBILE?.12:.28,12);warmFill.position.set(8,3.5,8);root.add(warmFill);
}
'''
    anchor='function createRoom(){'
    if anchor not in s: raise SystemExit('createRoom anchor missing')
    s=s.replace(anchor,js+'\n'+anchor,1)
    call='  createDecorations();\n}'
    if call not in s: raise SystemExit('createRoom end anchor missing')
    s=s.replace(call,'  createDecorations();\n  createPremiumAtmosphere();\n}',1)

    # Better colour rendition and stable high-quality settings.
    old='renderer.toneMappingExposure = 1.08;'
    new='renderer.toneMappingExposure = MOBILE ? 1.08 : 1.16;\nrenderer.domElement.style.filter = "saturate(1.06) contrast(1.025)";'
    if old not in s: raise SystemExit('renderer anchor missing')
    s=s.replace(old,new,1)
    p.write_text(s,encoding='utf-8')
    print('Restyling grafico applicato')

# Remove temporary automation after applying the patch.
Path('scripts/upgrade-doppia-v-visuals.py').unlink(missing_ok=True)
Path('.github/workflows/upgrade-doppia-v-visuals.yml').unlink(missing_ok=True)
