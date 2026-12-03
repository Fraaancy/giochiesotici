
(function(){
"use strict";

if(!window.THREE){
  document.getElementById("intro").innerHTML =
    '<div class="panel"><div class="logo" style="font-size:3rem">ERRORE 3D</div><p class="subtitle">Il file assets/three.min.js non è stato trovato.</p></div>';
  return;
}

var $ = function(id){ return document.getElementById(id); };
var clamp = function(v,a,b){ return Math.max(a,Math.min(b,v)); };
var lerp = function(a,b,t){ return a+(b-a)*t; };
var damp = function(a,b,s,dt){ return lerp(a,b,1-Math.exp(-s*dt)); };
var rand = function(a,b){ return a+Math.random()*(b-a); };
var pick = function(a){ return a[Math.floor(Math.random()*a.length)]; };
var TAU = Math.PI*2;
var MOBILE = matchMedia("(pointer:coarse)").matches || innerWidth < 760;

var stage = $("stage");
var renderer = new THREE.WebGLRenderer({
  antialias:!MOBILE,
  powerPreference:"high-performance"
});

renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio || 1,MOBILE ? 1.35 : 1.8));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = MOBILE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

if(THREE.sRGBEncoding){
  renderer.outputEncoding = THREE.sRGBEncoding;
}

stage.appendChild(renderer.domElement);

var scene = new THREE.Scene();
scene.background = new THREE.Color(0x111b2b);
scene.fog = new THREE.FogExp2(0x142033,0.014);

var camera = new THREE.PerspectiveCamera(
  innerWidth < innerHeight ? 68 : 55,
  innerWidth/innerHeight,
  .1,
  100
);

camera.position.set(0,7.2,-10.5);

var clock = new THREE.Clock();
var world = new THREE.Group();
scene.add(world);

var state = {
  running:false,
  paused:false,
  ended:false,
  level:1,
  score:0,
  best:Number(localStorage.getItem("doppia-v-v2-best") || 0),
  noise:16,
  breath:100,
  time:0,
  shushing:false,
  muted:false,
  comboTimer:0
};

var input = {
  up:false,
  down:false,
  left:false,
  right:false,
  shh:false,
  joyX:0,
  joyY:0
};

var MAT = {
  floor:new THREE.MeshStandardMaterial({color:0xb9b5a7,roughness:.5,metalness:.04}),
  wall:new THREE.MeshStandardMaterial({color:0xc9cfcc,roughness:.92}),
  wallLower:new THREE.MeshStandardMaterial({color:0x718c82,roughness:.85}),
  wood:new THREE.MeshStandardMaterial({color:0x8b542f,roughness:.55}),
  woodLight:new THREE.MeshStandardMaterial({color:0xc58a53,roughness:.55}),
  metal:new THREE.MeshStandardMaterial({color:0x414b58,roughness:.38,metalness:.7}),
  dark:new THREE.MeshStandardMaterial({color:0x17202d,roughness:.62}),
  board:new THREE.MeshStandardMaterial({color:0x173f35,roughness:.82}),
  paper:new THREE.MeshStandardMaterial({color:0xf1eadb,roughness:.95}),
  glass:new THREE.MeshStandardMaterial({
    color:0x9bdcff,
    roughness:.18,
    metalness:.05,
    transparent:true,
    opacity:.45
  })
};

function box(w,h,d,material,x,y,z){
  var mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x||0,y||0,z||0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function canvasTexture(width,height,draw){
  var canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  var ctx = canvas.getContext("2d");
  draw(ctx,width,height);
  var texture = new THREE.CanvasTexture(canvas);

  if(THREE.sRGBEncoding){
    texture.encoding = THREE.sRGBEncoding;
  }

  texture.anisotropy = 4;
  return texture;
}

function makeFloorTexture(){
  return canvasTexture(512,512,function(ctx,w,h){
    ctx.fillStyle="#bdb9ac";
    ctx.fillRect(0,0,w,h);

    var size=128;

    for(var y=0;y<h;y+=size){
      for(var x=0;x<w;x+=size){
        ctx.fillStyle=((x/size+y/size)%2===0) ? "#c8c4b7" : "#aaa99f";
        ctx.fillRect(x,y,size,size);
        ctx.strokeStyle="rgba(60,65,68,.18)";
        ctx.lineWidth=3;
        ctx.strokeRect(x,y,size,size);
      }
    }

    for(var i=0;i<5200;i++){
      var colors=["rgba(44,48,52,.14)","rgba(255,255,255,.2)","rgba(111,83,61,.12)"];
      ctx.fillStyle=colors[i%colors.length];
      var s=Math.random()*2.4+.5;
      ctx.fillRect(Math.random()*w,Math.random()*h,s,s);
    }
  });
}

function makeWallTexture(){
  return canvasTexture(512,512,function(ctx,w,h){
    ctx.fillStyle="#d8d7cf";
    ctx.fillRect(0,0,w,h);

    for(var i=0;i<6000;i++){
      var a=Math.random()*.035;
      ctx.fillStyle="rgba(30,42,48,"+a+")";
      ctx.fillRect(Math.random()*w,Math.random()*h,1.5,1.5);
    }

    ctx.fillStyle="rgba(255,255,255,.08)";
    ctx.fillRect(0,0,w,40);
  });
}

function makeBoardTexture(){
  return canvasTexture(1024,420,function(ctx,w,h){
    ctx.fillStyle="#173f35";
    ctx.fillRect(0,0,w,h);

    for(var i=0;i<2800;i++){
      ctx.fillStyle="rgba(255,255,255,"+(Math.random()*.035)+")";
      ctx.fillRect(Math.random()*w,Math.random()*h,3,2);
    }

    ctx.font='700 66px "Space Grotesk",sans-serif';
    ctx.textAlign="center";
    ctx.fillStyle="rgba(255,255,255,.91)";
    ctx.fillText("IL SILENZIO È D'ORO",w/2,100);

    ctx.font='600 36px "Space Grotesk",sans-serif';
    ctx.fillStyle="rgba(255,238,190,.8)";
    ctx.fillText("Compito per casa: pagina 27",w/2,180);

    ctx.strokeStyle="rgba(155,210,255,.66)";
    ctx.lineWidth=5;
    ctx.beginPath();
    ctx.moveTo(170,280);
    ctx.quadraticCurveTo(330,220,470,292);
    ctx.quadraticCurveTo(630,360,850,255);
    ctx.stroke();

    ctx.font='700 40px "Space Grotesk",sans-serif';
    ctx.fillStyle="rgba(255,255,255,.68)";
    ctx.fillText("DOPPIA V",w/2,360);
  });
}

MAT.floor.map = makeFloorTexture();
MAT.floor.map.wrapS = MAT.floor.map.wrapT = THREE.RepeatWrapping;
MAT.floor.map.repeat.set(10,12);

MAT.wall.map = makeWallTexture();
MAT.wall.map.wrapS = MAT.wall.map.wrapT = THREE.RepeatWrapping;
MAT.wall.map.repeat.set(5,3);

function createRoom(){
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(25,27),MAT.floor);
  floor.rotation.x=-Math.PI/2;
  floor.position.z=2.5;
  floor.receiveShadow=true;
  world.add(floor);

  var ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(25,27),
    new THREE.MeshStandardMaterial({color:0xd8dce1,roughness:.92,side:THREE.DoubleSide})
  );

  ceiling.rotation.x=Math.PI/2;
  ceiling.position.set(0,7.6,2.5);
  world.add(ceiling);

  var back=box(25,7.6,.25,MAT.wall,0,3.8,16);
  var front=box(25,7.6,.25,MAT.wall,0,3.8,-11);
  var left=box(.25,7.6,27,MAT.wall,-12.5,3.8,2.5);
  var right=box(.25,7.6,27,MAT.wall,12.5,3.8,2.5);
  world.add(back,front,left,right);

  world.add(
    box(24.7,2.25,.12,MAT.wallLower,0,1.12,15.82),
    box(.12,2.25,26.5,MAT.wallLower,-12.32,1.12,2.5),
    box(.12,2.25,26.5,MAT.wallLower,12.32,1.12,2.5)
  );

  var trimMat=new THREE.MeshStandardMaterial({color:0xa8614f,roughness:.7});
  world.add(
    box(24.8,.16,.18,trimMat,0,2.28,15.7),
    box(.18,.16,26.6,trimMat,-12.2,2.28,2.5),
    box(.18,.16,26.6,trimMat,12.2,2.28,2.5)
  );

  var boardFrame=box(11.2,3.7,.22,MAT.wood,0,3,-10.72);
  var boardMaterial=new THREE.MeshStandardMaterial({
    map:makeBoardTexture(),
    roughness:.82
  });
  var board=box(10.7,3.28,.12,boardMaterial,0,3,-10.55);
  world.add(boardFrame,board);
  world.add(box(11.2,.12,.55,MAT.wood,0,1.15,-10.35));

  var chalkColors=[0xffffff,0xffd672,0x8ae4ff,0xff9ebd];

  for(var c=0;c<5;c++){
    var chalk=new THREE.Mesh(
      new THREE.CylinderGeometry(.035,.035,.35,8),
      new THREE.MeshStandardMaterial({color:chalkColors[c%chalkColors.length],roughness:.8})
    );
    chalk.rotation.z=Math.PI/2;
    chalk.position.set(-2+c*.45,1.28,-10.2);
    world.add(chalk);
  }

  createDoor();
  createWindows();
  createLights();
  createTeacherDesk();
  createDecorations();
}

function createDoor(){
  var group=new THREE.Group();
  var frame=box(2.8,5.4,.24,MAT.wood,0,0,0);
  var door=box(2.35,4.9,.18,new THREE.MeshStandardMaterial({
    color:0x805337,
    roughness:.58
  }),0,-.1,.08);

  var glass=box(1.45,1.3,.1,MAT.glass,0,1.2,.2);
  var handle=new THREE.Mesh(
    new THREE.SphereGeometry(.09,12,8),
    new THREE.MeshStandardMaterial({color:0xd7b35c,metalness:.75,roughness:.25})
  );

  handle.position.set(.83,-.35,.22);
  group.add(frame,door,glass,handle);
  group.position.set(9.35,2.7,-10.55);
  world.add(group);
}

function createWindows(){
  for(var i=0;i<3;i++){
    var z=-5+i*6.1;
    var frame=box(.28,3.7,4.2,MAT.wood,12.05,4.4,z);
    var pane=box(.11,3.25,3.72,MAT.glass,11.88,4.4,z);
    world.add(frame,pane);

    var vertical=box(.15,3.25,.1,MAT.wood,11.72,4.4,z);
    var horizontal=box(.15,.12,3.72,MAT.wood,11.72,4.4,z);
    world.add(vertical,horizontal);
  }
}

function createLights(){
  scene.add(new THREE.HemisphereLight(0x9ecfff,0x28321f,1.35));

  var sun=new THREE.DirectionalLight(0xffe4c1,2.25);
  sun.position.set(9,13,-5);
  sun.castShadow=true;
  sun.shadow.mapSize.set(MOBILE?1024:2048,MOBILE?1024:2048);
  sun.shadow.camera.left=-15;
  sun.shadow.camera.right=15;
  sun.shadow.camera.top=18;
  sun.shadow.camera.bottom=-10;
  sun.shadow.camera.near=.5;
  sun.shadow.camera.far=45;
  sun.shadow.bias=-.0006;
  scene.add(sun);

  var cool=new THREE.DirectionalLight(0x86baff,.65);
  cool.position.set(-10,7,8);
  scene.add(cool);

  var panelMaterial=new THREE.MeshBasicMaterial({color:0xfff4dc});

  var positions=[
    [-5.2,7.43,-4],
    [4.5,7.43,-4],
    [-5.2,7.43,4],
    [4.5,7.43,4],
    [-5.2,7.43,12],
    [4.5,7.43,12]
  ];

  positions.forEach(function(p,index){
    var casing=box(3.3,.16,1.05,MAT.metal,p[0],p[1],p[2]);
    var glow=box(3.05,.05,.82,panelMaterial,p[0],p[1]-.11,p[2]);
    casing.castShadow=false;
    glow.castShadow=false;
    world.add(casing,glow);

    if(!MOBILE && index<4){
      var light=new THREE.PointLight(0xfff0d1,.3,10);
      light.position.set(p[0],6.8,p[2]);
      world.add(light);
    }
  });
}

function createTeacherDesk(){
  var group=new THREE.Group();
  var top=box(6,.25,2.1,MAT.woodLight,0,2.05,0);
  var front=box(5.6,1.55,.18,MAT.wood,0,1.2,.72);
  var leg1=box(.2,1.9,.2,MAT.metal,-2.65,1,0);
  var leg2=leg1.clone();
  var leg3=leg1.clone();
  var leg4=leg1.clone();

  leg2.position.x=2.65;
  leg3.position.set(-2.65,1,-.72);
  leg4.position.set(2.65,1,-.72);

  var book1=box(1.4,.12,.95,new THREE.MeshStandardMaterial({color:0x496db1,roughness:.75}),-1.5,2.25,0);
  book1.rotation.y=-.12;

  var book2=box(1.25,.1,.85,new THREE.MeshStandardMaterial({color:0xa85055,roughness:.75}),-1.45,2.36,0);
  book2.rotation.y=.08;

  var mug=new THREE.Mesh(
    new THREE.CylinderGeometry(.18,.15,.42,16),
    new THREE.MeshStandardMaterial({color:0xf3e5cf,roughness:.48})
  );
  mug.position.set(1.5,2.38,.1);
  mug.castShadow=true;

  group.add(top,front,leg1,leg2,leg3,leg4,book1,book2,mug);
  group.position.set(-4.8,0,-7.1);
  world.add(group);
}

function posterTexture(title,color,subtitle){
  return canvasTexture(480,640,function(ctx,w,h){
    ctx.fillStyle="#f1eadc";
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle=color;
    ctx.fillRect(0,0,w,105);
    ctx.fillStyle="#fff";
    ctx.font='800 50px "Space Grotesk",sans-serif';
    ctx.textAlign="center";
    ctx.fillText(title,w/2,69);

    ctx.fillStyle="#293548";
    ctx.font='700 27px "Manrope",sans-serif';
    ctx.fillText(subtitle,w/2,155);

    ctx.strokeStyle=color;
    ctx.lineWidth=10;
    ctx.beginPath();
    ctx.arc(w/2,340,115,0,TAU);
    ctx.stroke();

    ctx.fillStyle=color;
    ctx.font='800 105px "Space Grotesk",sans-serif';
    ctx.fillText(title.charAt(0),w/2,378);

    ctx.fillStyle="#5b6471";
    ctx.font='600 22px "Manrope",sans-serif';
    ctx.fillText("AULA 3B",w/2,560);
  });
}

function createDecorations(){
  var data=[
    ["LEGGI","#4978ba","OGNI GIORNO"],
    ["PENSA","#b25b67","PRIMA DI PARLARE"],
    ["ASCOLTA","#4e9177","GLI ALTRI"]
  ];

  data.forEach(function(p,i){
    var mat=new THREE.MeshStandardMaterial({
      map:posterTexture(p[0],p[1],p[2]),
      roughness:.9
    });

    var poster=box(2.25,3,.06,mat,-8.8+i*3.25,4.4,15.72);
    world.add(poster);
  });

  var clockFace=canvasTexture(256,256,function(ctx,w,h){
    ctx.fillStyle="#f8f5eb";
    ctx.beginPath();
    ctx.arc(w/2,h/2,116,0,TAU);
    ctx.fill();

    ctx.strokeStyle="#2b3440";
    ctx.lineWidth=12;
    ctx.stroke();

    ctx.fillStyle="#28313c";
    ctx.font='700 22px "Manrope",sans-serif';
    ctx.textAlign="center";
    ctx.textBaseline="middle";

    for(var i=1;i<=12;i++){
      var a=i/12*TAU-Math.PI/2;
      ctx.fillText(i,w/2+Math.cos(a)*86,h/2+Math.sin(a)*86);
    }

    ctx.strokeStyle="#28313c";
    ctx.lineCap="round";
    ctx.lineWidth=8;
    ctx.beginPath();
    ctx.moveTo(w/2,h/2);
    ctx.lineTo(w/2+42,h/2-22);
    ctx.stroke();

    ctx.lineWidth=6;
    ctx.beginPath();
    ctx.moveTo(w/2,h/2);
    ctx.lineTo(w/2-8,h/2-58);
    ctx.stroke();
  });

  var clockMesh=new THREE.Mesh(
    new THREE.CircleGeometry(1.05,32),
    new THREE.MeshBasicMaterial({map:clockFace})
  );
  clockMesh.position.set(-8.2,5.6,-10.39);
  world.add(clockMesh);
}

function createDesk(x,z,index){
  var group=new THREE.Group();
  var top=box(2.2,.18,1.35,MAT.woodLight,0,1.35,0);
  var shelf=box(1.9,.08,1.05,MAT.wood,0,.78,.08);

  var legPositions=[
    [-.92,.67,-.5],
    [.92,.67,-.5],
    [-.92,.67,.5],
    [.92,.67,.5]
  ];

  group.add(top,shelf);

  legPositions.forEach(function(p){
    group.add(box(.1,1.3,.1,MAT.metal,p[0],p[1],p[2]));
  });

  var paper=box(.75,.025,.55,MAT.paper,-.25,1.47,.02);
  paper.rotation.y=rand(-.14,.14);
  group.add(paper);

  var pen=new THREE.Mesh(
    new THREE.CylinderGeometry(.025,.025,.5,7),
    new THREE.MeshStandardMaterial({color:pick([0x355cc9,0xc94c67,0x319573]),roughness:.55})
  );

  pen.rotation.z=Math.PI/2;
  pen.position.set(.5,1.5,.05);
  group.add(pen);

  var chairSeat=box(1.25,.16,1.05,MAT.dark,0,.75,.95);
  var chairBack=box(1.25,1.05,.14,MAT.dark,0,1.26,1.4);
  group.add(chairSeat,chairBack);

  group.position.set(x,0,z);
  group.userData.radius=1.08;
  group.userData.index=index;
  world.add(group);

  return group;
}

var desks=[];
var students=[];

function sphere(radius,material){
  var mesh=new THREE.Mesh(new THREE.SphereGeometry(radius,16,12),material);
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  return mesh;
}

function createStudent(x,z,index){
  var group=new THREE.Group();
  var skinColors=[0xf0bd91,0xd9996f,0x9b6045,0xf1c9a7,0xb87956];
  var shirtColors=[0x486fc2,0xa94c64,0x4d987c,0xe08a43,0x6656a8,0x407b91];
  var hairColors=[0x251b18,0x5a3624,0xc39562,0x17191f,0x773e2e];

  var skin=new THREE.MeshStandardMaterial({
    color:pick(skinColors),
    roughness:.72
  });

  var shirt=new THREE.MeshStandardMaterial({
    color:pick(shirtColors),
    roughness:.75
  });

  var hair=new THREE.MeshStandardMaterial({
    color:pick(hairColors),
    roughness:.82
  });

  var torso=new THREE.Mesh(
    new THREE.CapsuleGeometry(.35,.65,5,10),
    shirt
  );
  torso.position.y=1.62;
  torso.castShadow=true;

  var head=sphere(.34,skin);
  head.position.y=2.47;

  var hairCap=new THREE.Mesh(
    new THREE.SphereGeometry(.355,16,10,0,TAU,0,Math.PI*.54),
    hair
  );
  hairCap.position.set(0,2.56,0);
  hairCap.castShadow=true;

  var nose=new THREE.Mesh(new THREE.ConeGeometry(.055,.16,7),skin);
  nose.rotation.x=Math.PI/2;
  nose.position.set(0,2.46,-.33);

  var eyeMat=new THREE.MeshBasicMaterial({color:0x18202a});
  var eye1=sphere(.025,eyeMat);
  var eye2=sphere(.025,eyeMat);
  eye1.position.set(-.105,2.52,-.315);
  eye2.position.set(.105,2.52,-.315);

  var mouth=new THREE.Mesh(
    new THREE.TorusGeometry(.08,.018,6,16,Math.PI),
    new THREE.MeshBasicMaterial({color:0x7c3041})
  );
  mouth.rotation.z=Math.PI;
  mouth.position.set(0,2.34,-.326);

  var arm1=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.48,4,8),skin);
  var arm2=arm1.clone();
  arm1.position.set(-.43,1.68,-.04);
  arm2.position.set(.43,1.68,-.04);
  arm1.rotation.z=-.22;
  arm2.rotation.z=.22;

  var legMat=new THREE.MeshStandardMaterial({color:0x26364c,roughness:.8});
  var leg1=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.5,4,8),legMat);
  var leg2=leg1.clone();
  leg1.position.set(-.16,.84,.04);
  leg2.position.set(.16,.84,.04);

  group.add(torso,head,hairCap,nose,eye1,eye2,mouth,arm1,arm2,leg1,leg2);
  group.position.set(x,0,z+.9);
  group.rotation.y=Math.PI;
  group.scale.setScalar(.91+Math.random()*.14);

  group.userData={
    quiet:false,
    quietTime:0,
    chatter:rand(0,TAU),
    speed:rand(2.1,4.1),
    baseY:0,
    head:head,
    mouth:mouth,
    arm1:arm1,
    arm2:arm2,
    index:index
  };

  world.add(group);
  students.push(group);
  return group;
}

function createClass(){
  var xs=[-7.3,-3.65,0,3.65,7.3];
  var zs=[-3.6,.2,4,7.8,11.6];
  var layout=[];

  for(var r=0;r<5;r++){
    for(var c=0;c<5;c++){
      layout.push([xs[c],zs[r]]);
    }
  }

  layout.push([-5.5,13.5]);
  layout.push([5.5,13.5]);

  layout.forEach(function(pos,index){
    desks.push(createDesk(pos[0],pos[1],index));
    createStudent(pos[0],pos[1],index);
  });
}

function createTeacher(){
  var group=new THREE.Group();

  var skin=new THREE.MeshStandardMaterial({color:0xedbd9b,roughness:.66});
  var blazer=new THREE.MeshStandardMaterial({color:0x3b3a74,roughness:.52});
  var shirt=new THREE.MeshStandardMaterial({color:0xf0e9df,roughness:.82});
  var skirt=new THREE.MeshStandardMaterial({color:0x242942,roughness:.58});
  var hair=new THREE.MeshStandardMaterial({color:0x2c211e,roughness:.78});
  var shoe=new THREE.MeshStandardMaterial({color:0x161923,roughness:.43});

  var torso=new THREE.Mesh(new THREE.CapsuleGeometry(.43,.98,6,12),blazer);
  torso.position.y=1.55;
  torso.castShadow=true;

  var shirtFront=box(.34,.85,.05,shirt,0,1.62,-.39);
  shirtFront.rotation.x=.03;

  var lower=new THREE.Mesh(new THREE.CylinderGeometry(.44,.58,.85,16),skirt);
  lower.position.y=.84;
  lower.castShadow=true;

  var neck=new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,.25,12),skin);
  neck.position.y=2.24;

  var head=sphere(.42,skin);
  head.position.y=2.64;

  var hairBack=sphere(.44,hair);
  hairBack.scale.set(1.03,1.18,.78);
  hairBack.position.set(0,2.73,.13);

  var facePatch=sphere(.36,skin);
  facePatch.scale.set(1,.95,.44);
  facePatch.position.set(0,2.62,-.31);

  var bun=sphere(.24,hair);
  bun.position.set(0,2.97,.27);

  var glassesMaterial=new THREE.MeshStandardMaterial({
    color:0x202638,
    metalness:.5,
    roughness:.32
  });

  function glassesRing(x){
    var ring=new THREE.Mesh(new THREE.TorusGeometry(.145,.018,8,20),glassesMaterial);
    ring.position.set(x,2.68,-.405);
    return ring;
  }

  var glass1=glassesRing(-.16);
  var glass2=glassesRing(.16);
  var bridge=box(.13,.025,.025,glassesMaterial,0,2.68,-.405);

  var eyeMaterial=new THREE.MeshBasicMaterial({color:0x17212c});
  var eye1=sphere(.029,eyeMaterial);
  var eye2=sphere(.029,eyeMaterial);
  eye1.position.set(-.16,2.69,-.413);
  eye2.position.set(.16,2.69,-.413);

  var nose=new THREE.Mesh(new THREE.ConeGeometry(.065,.2,8),skin);
  nose.rotation.x=Math.PI/2;
  nose.position.set(0,2.58,-.43);

  var mouth=new THREE.Mesh(
    new THREE.TorusGeometry(.09,.021,7,20,Math.PI),
    new THREE.MeshBasicMaterial({color:0x9c4058})
  );
  mouth.rotation.z=Math.PI;
  mouth.position.set(0,2.46,-.424);

  var armMaterial=blazer;
  var armL=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.76,6,10),armMaterial);
  var armR=armL.clone();
  armL.position.set(-.53,1.6,-.02);
  armR.position.set(.53,1.6,-.02);

  var handL=sphere(.15,skin);
  var handR=sphere(.15,skin);
  handL.position.set(-.53,1.06,-.02);
  handR.position.set(.53,1.06,-.02);

  var legMaterial=new THREE.MeshStandardMaterial({color:0xd5b18f,roughness:.72});
  var legL=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.58,5,8),legMaterial);
  var legR=legL.clone();
  legL.position.set(-.2,.25,0);
  legR.position.set(.2,.25,0);

  var shoeL=box(.28,.15,.47,shoe,-.2,.05,-.08);
  var shoeR=box(.28,.15,.47,shoe,.2,.05,-.08);

  group.add(
    torso,shirtFront,lower,neck,head,hairBack,facePatch,bun,
    glass1,glass2,bridge,eye1,eye2,nose,mouth,
    armL,armR,handL,handR,legL,legR,shoeL,shoeR
  );

  group.position.set(0,0,-7.5);
  group.userData={
    armL:armL,
    armR:armR,
    handL:handL,
    handR:handR,
    body:torso,
    phase:0,
    velocity:new THREE.Vector3()
  };

  world.add(group);
  return group;
}

createRoom();
createClass();
var player=createTeacher();

var dustGeometry=new THREE.BufferGeometry();
var dustCount=MOBILE?90:180;
var dustPositions=new Float32Array(dustCount*3);

for(var i=0;i<dustCount;i++){
  dustPositions[i*3]=rand(-12,12);
  dustPositions[i*3+1]=rand(.2,7.2);
  dustPositions[i*3+2]=rand(-10,15.5);
}

dustGeometry.setAttribute("position",new THREE.BufferAttribute(dustPositions,3));

var dust=new THREE.Points(
  dustGeometry,
  new THREE.PointsMaterial({
    color:0xffe9c1,
    size:.035,
    transparent:true,
    opacity:.35,
    depthWrite:false
  })
);

scene.add(dust);

var pulseMaterial=new THREE.MeshBasicMaterial({
  color:0x76eaff,
  transparent:true,
  opacity:0,
  side:THREE.DoubleSide,
  depthWrite:false,
  blending:THREE.AdditiveBlending
});

var pulseRings=[];

for(i=0;i<4;i++){
  var ring=new THREE.Mesh(
    new THREE.RingGeometry(.92,1.04,64),
    pulseMaterial.clone()
  );
  ring.rotation.x=-Math.PI/2;
  ring.visible=false;
  scene.add(ring);
  pulseRings.push({mesh:ring,age:0,active:false});
}

var particleGeometry=new THREE.BufferGeometry();
var particleCount=MOBILE?80:150;
var particlePositions=new Float32Array(particleCount*3);
particleGeometry.setAttribute("position",new THREE.BufferAttribute(particlePositions,3));

var shhParticles=new THREE.Points(
  particleGeometry,
  new THREE.PointsMaterial({
    color:0x8eedff,
    size:.095,
    transparent:true,
    opacity:0,
    blending:THREE.AdditiveBlending,
    depthWrite:false
  })
);

scene.add(shhParticles);

function resetParticles(){
  for(var i=0;i<particleCount;i++){
    var a=Math.random()*TAU;
    var r=Math.random()*4;
    particlePositions[i*3]=Math.cos(a)*r;
    particlePositions[i*3+1]=rand(.1,2.8);
    particlePositions[i*3+2]=Math.sin(a)*r;
  }
  particleGeometry.attributes.position.needsUpdate=true;
}

resetParticles();

var audio={
  ctx:null,
  master:null,
  noiseBuffer:null,
  chatterGain:null,
  initialized:false,

  init:function(){
    if(this.initialized) return;

    var AudioContext=window.AudioContext||window.webkitAudioContext;
    if(!AudioContext) return;

    this.ctx=new AudioContext();
    this.master=this.ctx.createGain();
    this.master.gain.value=.6;
    this.master.connect(this.ctx.destination);

    var length=this.ctx.sampleRate*2;
    this.noiseBuffer=this.ctx.createBuffer(1,length,this.ctx.sampleRate);
    var data=this.noiseBuffer.getChannelData(0);

    for(var i=0;i<length;i++){
      data[i]=Math.random()*2-1;
    }

    var chatter=this.ctx.createBufferSource();
    chatter.buffer=this.noiseBuffer;
    chatter.loop=true;

    var filter=this.ctx.createBiquadFilter();
    filter.type="bandpass";
    filter.frequency.value=760;
    filter.Q.value=.55;

    this.chatterGain=this.ctx.createGain();
    this.chatterGain.gain.value=.018;

    chatter.connect(filter);
    filter.connect(this.chatterGain);
    this.chatterGain.connect(this.master);
    chatter.start();

    this.initialized=true;
  },

  resume:function(){
    if(this.ctx&&this.ctx.state==="suspended") this.ctx.resume();
  },

  setNoise:function(value){
    if(this.chatterGain&&!state.muted){
      this.chatterGain.gain.value=.005+value/100*.055;
    }
  },

  shh:function(){
    if(!this.ctx||state.muted) return;

    var now=this.ctx.currentTime;
    var src=this.ctx.createBufferSource();
    src.buffer=this.noiseBuffer;

    var high=this.ctx.createBiquadFilter();
    high.type="highpass";
    high.frequency.value=1100;

    var band=this.ctx.createBiquadFilter();
    band.type="bandpass";
    band.frequency.setValueAtTime(1800,now);
    band.frequency.exponentialRampToValueAtTime(4100,now+.5);
    band.Q.value=.7;

    var gain=this.ctx.createGain();
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(.26,now+.04);
    gain.gain.exponentialRampToValueAtTime(.0001,now+.68);

    src.connect(high);
    high.connect(band);
    band.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now+.72);
  },

  tone:function(freq,duration,delay){
    if(!this.ctx||state.muted) return;

    var now=this.ctx.currentTime+(delay||0);
    var osc=this.ctx.createOscillator();
    var gain=this.ctx.createGain();

    osc.type="triangle";
    osc.frequency.value=freq;
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(.12,now+.02);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now+duration+.05);
  },

  success:function(){
    this.tone(620,.28,0);
    this.tone(780,.3,.09);
    this.tone(980,.34,.18);
  },

  lose:function(){
    this.tone(280,.35,0);
    this.tone(210,.45,.14);
    this.tone(145,.6,.3);
  }
};

function spawnPulse(){
  var slot=null;

  for(var i=0;i<pulseRings.length;i++){
    if(!pulseRings[i].active){
      slot=pulseRings[i];
      break;
    }
  }

  if(!slot) slot=pulseRings[0];

  slot.active=true;
  slot.age=0;
  slot.mesh.visible=true;
  slot.mesh.position.set(player.position.x,.08,player.position.z);
  slot.mesh.scale.setScalar(.5);
  slot.mesh.material.opacity=.82;
}

function updatePulses(dt){
  pulseRings.forEach(function(pulse){
    if(!pulse.active) return;

    pulse.age+=dt;
    var t=pulse.age/.7;

    pulse.mesh.scale.setScalar(.5+t*4.6);
    pulse.mesh.material.opacity=(1-t)*.72;

    if(t>=1){
      pulse.active=false;
      pulse.mesh.visible=false;
    }
  });
}

function setStudentQuiet(student,duration){
  var d=student.userData;

  if(!d.quiet){
    d.quiet=true;
    state.score+=100*state.level;
  }

  d.quietTime=Math.max(d.quietTime,duration);
}

function performShh(dt){
  if(state.breath<=1) return;

  state.breath=clamp(state.breath-dt*31,0,100);
  state.shushing=true;

  var hit=0;
  var radius=4.35+state.level*.08;

  students.forEach(function(student){
    var dx=student.position.x-player.position.x;
    var dz=student.position.z-player.position.z;
    var dist=Math.sqrt(dx*dx+dz*dz);

    if(dist<radius){
      var wasQuiet=student.userData.quiet;
      setStudentQuiet(student,3.7+state.level*.08);
      if(!wasQuiet) hit++;
    }
  });

  if(hit>0){
    state.noise=clamp(state.noise-hit*2.2,0,100);

    if(hit>=2){
      state.score+=hit*hit*35;
      showCombo(hit);
    }
  }

  if(!performShh.cooldown||performShh.cooldown<=0){
    spawnPulse();
    audio.shh();
    performShh.cooldown=.42;
  }
}

performShh.cooldown=0;

function showCombo(number){
  $("combo").textContent=
    number>=7 ? "SILENZIO DEVASTANTE ×"+number :
    number>=4 ? "SUPER SSSSSHHH ×"+number :
    "COMBO SILENZIO ×"+number;

  $("combo").classList.add("show");
  state.comboTimer=1.3;
}

function quietCount(){
  var count=0;

  students.forEach(function(student){
    if(student.userData.quiet) count++;
  });

  return count;
}

function resetStudents(){
  students.forEach(function(student){
    student.userData.quiet=false;
    student.userData.quietTime=0;
  });
}

function nextLevel(){
  state.level++;
  state.score+=1500*state.level;
  state.noise=clamp(20+state.level*3,20,48);
  state.breath=100;
  resetStudents();
  audio.success();

  $("combo").textContent="SILENZIO TOTALE · LIVELLO "+state.level;
  $("combo").classList.add("show");
  state.comboTimer=2.1;
  $("flash").classList.add("active");

  setTimeout(function(){
    $("flash").classList.remove("active");
  },350);
}

function updateStudents(dt){
  var time=state.time;

  students.forEach(function(student,index){
    var d=student.userData;

    if(d.quiet){
      d.quietTime-=dt;

      if(d.quietTime<=0){
        d.quiet=false;
        d.quietTime=0;
      }

      student.rotation.z=damp(student.rotation.z,0,8,dt);
      d.head.rotation.y=damp(d.head.rotation.y,0,7,dt);
      d.mouth.scale.y=damp(d.mouth.scale.y,.15,8,dt);
      d.arm1.rotation.z=damp(d.arm1.rotation.z,-.12,8,dt);
      d.arm2.rotation.z=damp(d.arm2.rotation.z,.12,8,dt);
    }else{
      var phase=time*d.speed+d.chatter;
      student.rotation.z=Math.sin(phase)*.035;
      d.head.rotation.y=Math.sin(phase*.72)*.32;
      d.mouth.scale.y=.55+Math.abs(Math.sin(phase*2.5))*.9;
      d.arm1.rotation.z=-.25+Math.sin(phase*1.4)*.22;
      d.arm2.rotation.z=.25+Math.cos(phase*1.1)*.22;
      student.position.y=Math.abs(Math.sin(phase*1.7))*.025;
    }

    if(index%7===0&&!d.quiet){
      student.rotation.y=Math.PI+Math.sin(time*.7+index)*.18;
    }else{
      student.rotation.y=damp(student.rotation.y,Math.PI,5,dt);
    }
  });
}

var obstacles=desks.map(function(desk){
  return {
    x:desk.position.x,
    z:desk.position.z,
    halfX:1.34,
    halfZ:.98
  };
});

function canMoveTo(x,z){
  if(x<-11.5||x>11.5||z<-9.2||z>14.8) return false;

  for(var i=0;i<obstacles.length;i++){
    var o=obstacles[i];

    if(
      x>o.x-o.halfX &&
      x<o.x+o.halfX &&
      z>o.z-o.halfZ &&
      z<o.z+o.halfZ
    ){
      return false;
    }
  }

  if(x>-7.9&&x<-1.7&&z>-8.45&&z<-6.15) return false;
  return true;
}

function updatePlayer(dt){
  var moveX=(input.right?1:0)-(input.left?1:0)+input.joyX;
  var moveZ=(input.down?1:0)-(input.up?1:0)+input.joyY;
  var length=Math.sqrt(moveX*moveX+moveZ*moveZ);

  if(length>1){
    moveX/=length;
    moveZ/=length;
  }

  var speed=5.2;
  var vx=moveX*speed;
  var vz=moveZ*speed;

  player.userData.velocity.x=damp(player.userData.velocity.x,vx,12,dt);
  player.userData.velocity.z=damp(player.userData.velocity.z,vz,12,dt);

  var nextX=player.position.x+player.userData.velocity.x*dt;
  var nextZ=player.position.z+player.userData.velocity.z*dt;

  if(canMoveTo(nextX,player.position.z)){
    player.position.x=nextX;
  }else{
    player.userData.velocity.x=0;
  }

  if(canMoveTo(player.position.x,nextZ)){
    player.position.z=nextZ;
  }else{
    player.userData.velocity.z=0;
  }

  var moving=Math.abs(player.userData.velocity.x)+Math.abs(player.userData.velocity.z)>.25;

  if(moving){
    var targetRotation=Math.atan2(player.userData.velocity.x,player.userData.velocity.z);
    var delta=targetRotation-player.rotation.y;
    delta=Math.atan2(Math.sin(delta),Math.cos(delta));
    player.rotation.y+=delta*(1-Math.exp(-10*dt));
    player.userData.phase+=dt*9;

    player.position.y=Math.abs(Math.sin(player.userData.phase))*.045;
    player.userData.body.rotation.z=Math.sin(player.userData.phase)*.028;
  }else{
    player.position.y=damp(player.position.y,0,8,dt);
    player.userData.body.rotation.z=damp(player.userData.body.rotation.z,0,8,dt);
  }

  var d=player.userData;

  if(state.shushing){
    var wave=Math.sin(state.time*18);
    d.armL.rotation.z=damp(d.armL.rotation.z,-1.18+wave*.16,15,dt);
    d.armR.rotation.z=damp(d.armR.rotation.z,1.18-wave*.16,15,dt);
    d.armL.rotation.x=damp(d.armL.rotation.x,-.45,12,dt);
    d.armR.rotation.x=damp(d.armR.rotation.x,-.45,12,dt);

    d.handL.position.set(-.92+wave*.08,1.55,-.22);
    d.handR.position.set(.92-wave*.08,1.55,-.22);
  }else{
    var walk=moving?Math.sin(d.phase)*.23:0;
    d.armL.rotation.z=damp(d.armL.rotation.z,-.13+walk,8,dt);
    d.armR.rotation.z=damp(d.armR.rotation.z,.13-walk,8,dt);
    d.armL.rotation.x=damp(d.armL.rotation.x,0,8,dt);
    d.armR.rotation.x=damp(d.armR.rotation.x,0,8,dt);
    d.handL.position.x=damp(d.handL.position.x,-.53,9,dt);
    d.handL.position.y=damp(d.handL.position.y,1.06,9,dt);
    d.handL.position.z=damp(d.handL.position.z,-.02,9,dt);
    d.handR.position.x=damp(d.handR.position.x,.53,9,dt);
    d.handR.position.y=damp(d.handR.position.y,1.06,9,dt);
    d.handR.position.z=damp(d.handR.position.z,-.02,9,dt);
  }
}

function updateCamera(dt){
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
}

function updateParticles(dt){
  dust.rotation.y+=dt*.006;
  dust.position.y=Math.sin(state.time*.12)*.05;

  shhParticles.position.set(player.position.x,.12,player.position.z);
  shhParticles.material.opacity=state.shushing?.48:0;

  if(state.shushing){
    var arr=particleGeometry.attributes.position.array;

    for(var i=0;i<particleCount;i++){
      var x=arr[i*3];
      var z=arr[i*3+2];
      var length=Math.sqrt(x*x+z*z)||1;

      arr[i*3]+=x/length*dt*1.9;
      arr[i*3+2]+=z/length*dt*1.9;
      arr[i*3+1]+=dt*.22;

      if(length>4.6){
        var a=Math.random()*TAU;
        var r=rand(.2,1);
        arr[i*3]=Math.cos(a)*r;
        arr[i*3+1]=rand(.1,2.6);
        arr[i*3+2]=Math.sin(a)*r;
      }
    }

    particleGeometry.attributes.position.needsUpdate=true;
  }
}

function updateGame(dt){
  state.time+=dt;
  state.shushing=false;

  if(performShh.cooldown>0){
    performShh.cooldown-=dt;
  }

  if(input.shh&&state.breath>0){
    performShh(dt);
  }else{
    state.breath=clamp(state.breath+dt*17,0,100);
  }

  updatePlayer(dt);
  updateStudents(dt);
  updatePulses(dt);
  updateParticles(dt);
  updateCamera(dt);

  var talking=27-quietCount();
  var difficulty=1+state.level*.1;
  state.noise+=dt*(1.1+talking*.075)*difficulty;

  if(state.shushing){
    state.noise-=dt*1.6;
  }

  state.noise=clamp(state.noise,0,100);
  audio.setNoise(state.noise);

  if(quietCount()===27){
    nextLevel();
  }

  if(state.noise>=100){
    endGame();
  }

  if(state.comboTimer>0){
    state.comboTimer-=dt;

    if(state.comboTimer<=0){
      $("combo").classList.remove("show");
    }
  }

  updateHUD();
}

function updateHUD(){
  var quiet=quietCount();

  $("levelText").textContent=state.level;
  $("scoreText").textContent=Math.floor(state.score);
  $("quietText").textContent=quiet;
  $("noiseText").textContent=Math.round(state.noise)+"%";
  $("breathText").textContent=Math.round(state.breath)+"%";
  $("noiseFill").style.width=state.noise+"%";
  $("breathFill").style.width=state.breath+"%";
  $("noiseBox").classList.toggle("danger",state.noise>=78);

  if(state.time>8){
    $("objective").style.opacity="0";
  }
}

function startGame(){
  audio.init();
  audio.resume();

  state.running=true;
  state.paused=false;
  state.ended=false;
  state.level=1;
  state.score=0;
  state.noise=16;
  state.breath=100;
  state.time=0;
  state.comboTimer=0;

  player.position.set(0,0,-7.5);
  player.rotation.set(0,0,0);
  resetStudents();

  $("intro").hidden=true;
  $("endOverlay").hidden=true;
  $("pauseOverlay").hidden=true;
  $("hud").hidden=false;
  $("touchUI").hidden=!MOBILE;
  $("objective").style.opacity=".88";

  clock.getDelta();
}

function togglePause(force){
  if(!state.running||state.ended) return;

  state.paused=typeof force==="boolean"?force:!state.paused;
  $("pauseOverlay").hidden=!state.paused;

  if(!state.paused){
    audio.resume();
    clock.getDelta();
  }
}

function endGame(){
  if(state.ended) return;

  state.ended=true;
  state.running=false;
  state.shushing=false;
  input.shh=false;

  state.best=Math.max(state.best,Math.floor(state.score));
  localStorage.setItem("doppia-v-v2-best",state.best);

  audio.lose();

  $("endScore").textContent=Math.floor(state.score);
  $("endLevel").textContent=state.level;
  $("endBest").textContent=state.best;
  $("endOverlay").hidden=false;
  $("hud").hidden=true;
  $("touchUI").hidden=true;
}

function animate(){
  requestAnimationFrame(animate);

  var dt=Math.min(clock.getDelta(),.04);

  if(state.running&&!state.paused&&!state.ended){
    updateGame(dt);
  }else{
    var idle=performance.now()*.001;
    dust.rotation.y+=dt*.004;

    students.forEach(function(student,index){
      if(!state.running){
        student.rotation.z=Math.sin(idle*1.2+index)*.015;
      }
    });

    if(!state.running){
      camera.position.x=Math.sin(idle*.12)*1.2;
      camera.lookAt(0,1.2,3.5);
    }
  }

  renderer.render(scene,camera);
}

function setKey(code,value){
  if(code==="KeyW"||code==="ArrowUp") input.up=value;
  if(code==="KeyS"||code==="ArrowDown") input.down=value;
  if(code==="KeyA"||code==="ArrowLeft") input.left=value;
  if(code==="KeyD"||code==="ArrowRight") input.right=value;
  if(code==="Space") input.shh=value;
}

addEventListener("keydown",function(event){
  if([
    "KeyW","KeyA","KeyS","KeyD",
    "ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"
  ].indexOf(event.code)>=0){
    event.preventDefault();
  }

  setKey(event.code,true);

  if((event.code==="Escape"||event.code==="KeyP")&&!event.repeat){
    togglePause();
  }

  if(event.code==="KeyM"&&!event.repeat){
    toggleSound();
  }
});

addEventListener("keyup",function(event){
  setKey(event.code,false);
});

addEventListener("blur",function(){
  if(state.running&&!state.ended){
    togglePause(true);
  }
});

function toggleSound(){
  state.muted=!state.muted;

  if(audio.master){
    audio.master.gain.value=state.muted?0:.6;
  }

  $("soundButton").style.opacity=state.muted?".45":"1";
}

$("playButton").addEventListener("click",startGame);
$("restartButton").addEventListener("click",startGame);
$("restartPauseButton").addEventListener("click",startGame);
$("resumeButton").addEventListener("click",function(){ togglePause(false); });
$("pauseButton").addEventListener("click",function(){ togglePause(); });
$("soundButton").addEventListener("click",toggleSound);

var touchShh=$("touchShh");

function pressShh(event){
  event.preventDefault();
  input.shh=true;
  audio.resume();
}

function releaseShh(event){
  if(event) event.preventDefault();
  input.shh=false;
}

touchShh.addEventListener("pointerdown",pressShh);
touchShh.addEventListener("pointerup",releaseShh);
touchShh.addEventListener("pointercancel",releaseShh);
touchShh.addEventListener("pointerleave",releaseShh);

var joystick=$("joystick");
var knob=$("knob");
var activePointer=null;

function updateJoystick(event){
  var rect=joystick.getBoundingClientRect();
  var cx=rect.left+rect.width/2;
  var cy=rect.top+rect.height/2;
  var dx=event.clientX-cx;
  var dy=event.clientY-cy;
  var max=rect.width*.31;
  var length=Math.sqrt(dx*dx+dy*dy);

  if(length>max){
    dx=dx/length*max;
    dy=dy/length*max;
  }

  knob.style.transform="translate("+dx+"px,"+dy+"px)";
  input.joyX=dx/max;
  input.joyY=dy/max;
}

joystick.addEventListener("pointerdown",function(event){
  event.preventDefault();
  activePointer=event.pointerId;
  joystick.setPointerCapture(event.pointerId);
  updateJoystick(event);
});

joystick.addEventListener("pointermove",function(event){
  if(event.pointerId===activePointer){
    updateJoystick(event);
  }
});

function resetJoystick(event){
  if(activePointer===null) return;
  if(event&&event.pointerId!==activePointer) return;

  activePointer=null;
  input.joyX=0;
  input.joyY=0;
  knob.style.transform="translate(0,0)";
}

joystick.addEventListener("pointerup",resetJoystick);
joystick.addEventListener("pointercancel",resetJoystick);

addEventListener("resize",function(){
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<innerHeight?68:55;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,MOBILE?1.35:1.8));
});

animate();
})();
