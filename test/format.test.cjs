// Run with node --test. Fixtures are built independently of the save writer.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const scripts = Array.from(html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g), match => match[1]);
const context = vm.createContext({TextEncoder, TextDecoder, Uint8Array, DataView});
for (const script of scripts) {
  if (script.includes("const $ = id =>")) break;
  vm.runInContext(script, context);
}
const {parseSave,runCodec,layout} = vm.runInContext("({parseSave,runCodec,layout:LAYOUTS.PLAYER_SHIP_HARD})",context);

function fixture(version) {
  const ae = version > 2, parts = [];
  function ints(...values) {
    const data = Buffer.alloc(values.length * 4);
    values.forEach((v,i) => data.writeInt32LE(v,i*4));
    parts.push(data);
  }
  function str(text) { const b=Buffer.from(text); ints(b.length); parts.push(b); }
  const zero = count => parts.push(Buffer.alloc(count*4));
  ints(version);
  if (version===11) ints(1);
  if (ae) ints(1);
  ints(0,7,10,60,4);
  str("Kestrel"); str("PLAYER_SHIP_HARD"); ints(1,0,1); str("eventFlag"); ints(12);
  str("PLAYER_SHIP_HARD"); str("Kestrel"); str("kestral"); ints(0);
  if (ae) zero(4);
  ints(30,19,2,6,80,0,9); // Resources, empty crew, reactor.
  zero(ae?16:12); // All systems absent, including weapons.
  if (ae) zero(12); // The shield animation exists even without a shield system.
  for (const [, ,w,h] of layout.rooms) {
    ints(98); zero(3*w*h); if (ae) ints(-1,4);
  }
  ints(0); zero(layout.doors*(ae?7:2));
  if (ae) ints(0); if (version>=8) ints(0);
  ints(0,0,0,1); str("ION_1"); // Weapons, drones, augments, cargo.
  ints(11,12,-3,0,1);
  if (ae) {ints(0,0,33);str("");ints(0,0,0,0,0,0);}
  else zero(4);
  ints(2,1,0,0,0); // Route, sector index and hidden sector flag.
  ints(1,0,1,0,0,0,1); // One unvisited beacon with a store.
  if (ae) ints(2);
  for (let shelf=0;shelf<2;shelf++) {
    ints(0,1);str("ION_1");if(version>=8)ints(-1);ints(-1,-1);
  }
  ints(8,3,1,1);str("QUEST");ints(0,0);
  if (ae) {
    ints(0,555);for(let i=0;i<6;i++)str("");
    if(version===11)ints(4);
    str("Beacon reached.");ints(123,1,0);
    ints(0); // No nearby ship.
    ints(0,1,0,2,1,7,8,9,10,11,12,13,14); // Pulsar and asteroid field.
    ints(1,0,0,0,1); // One invalid projectile, no standalone drones, unknownNu, autofire.
    ints(1,2,3,4);
  } else {ints(0,0,2);} // Current beacon, no enemy, flagship stage.
  ints(2,0,1);
  parts.push(Buffer.from([0xde,0xad,0x02]));
  return Buffer.concat(parts);
}

for (const version of [2,7,8,9,11]) {
  test("format "+version+" preserves bytes and supports variable-length edits",()=>{
    const bytes=fixture(version),save=parseSave(bytes);
    const {model,originalStrings}=runCodec(save);
    assert.equal(model.beacons[0].shelves[1].offers[0].blueprint,"ION_1");
    assert.equal(model.flagship.pendingStage,2);
    assert.equal(model.trailingBytes,"de ad 02");
    assert.deepEqual(Buffer.from(runCodec(save,model,originalStrings)),bytes);
    model.stateVariables.push({id:"addedFlag",value:18});
    model.playerShip.augments.push({blueprint:"ADV_SCANNERS"});
    model.playerShip.rooms[0].tiles[0].fireHealth=37;
    model.beacons[0].storeFuel=15;
    if (version>2) { model.environment.strayRockTicks=900; model.encounter.text=version===11?"Звёзды":"Stars"; }
    const changed=runCodec(save,model,originalStrings);
    const next=runCodec(parseSave(changed));
    assert.deepEqual(structuredClone(next.model),structuredClone(model));
    model.playerShip.doors.pop();
    assert.throws(()=>runCodec(save,model,originalStrings),/doors has the wrong number/);
  });
}

test("enemy ship, combat data, and active projectiles survive edits",()=>{
  const save=parseSave(fixture(11)),{model,originalStrings}=runCodec(save);
  const enemy=structuredClone(model.playerShip);
  enemy.blueprint="AUTO_BASIC"; enemy.name="Auto-Scout"; enemy.graphics="auto_basic";
  enemy.rooms=Array.from({length:5},()=>({
    oxygen:0,tiles:Array.from({length:2},()=>({fireHealth:0,ignitionProgress:0,extinguishmentProgress:0})),
    stationSquare:-1,stationDirection:4
  }));
  enemy.doors=enemy.doors.slice(0,4);
  model.shipNearby=true; model.flagshipNearby=false; model.nearbyShip=enemy;
  model.nearbyShipAI={surrendered:false,escaping:true,destroyed:false,surrenderThreshold:1,escapeThreshold:2,
    escapeTicks:1234,stalemateTriggered:false,stalemateTicks:0,boardingAttempts:0,boardersNeeded:0};
  model.nearbyCombat={drones:[],standaloneDrones:[]}; model.unknownXi=0;
  const anim={playing:false,looping:false,frame:0,progressTicks:0,scale:1000,x:0,y:0};
  model.projectiles.push({projectileType:4,x:1,y:2,previousX:0,previousY:0,speed:7,goalX:4,goalY:5,heading:0,ownerId:0,selfId:1,
    damage:{hull:1,shieldPiercing:0,fireChance:0,breachChance:3,ion:0,system:2,personnel:0,hullBuster:false,
      ownerId:0,selfId:1,lockdown:false,crystalShard:false,stunChance:0,stunAmount:0},
    lifespan:1,destinationSpace:1,currentSpace:1,targetId:3,dead:false,deathAnimationId:"",flightAnimationId:"",
    deathAnimation:anim,flightAnimation:anim,velocityX:0,velocityY:0,missed:false,hitTarget:false,hitSolidSound:"",
    hitShieldSound:"",missSound:"",entryAngle:0,startedDying:false,passedTarget:false,type:5,broadcastTarget:false,
    unknownAlpha:0,fuseTicks:123,unknownGamma:0,unknownDelta:0,arrived:false});
  const next=parseSave(runCodec(save,model,originalStrings));
  assert.deepEqual(structuredClone(runCodec(next).model),structuredClone(model));
  assert.deepEqual(Buffer.from(runCodec(next,runCodec(next).model)),Buffer.from(next.bytes));
});

test("all selectable hulls and their starting equipment round-trip in compatible formats",()=>{
  const {SHIPS,LAYOUTS,refit,hireCrew,setSpecies,equip}=vm.runInContext("({SHIPS,LAYOUTS,refit,hireCrew,setSpecies,equip})",context);
  for(const version of [2,7,8,9,11]) {
    const save=parseSave(fixture(version));
    for(const [id,ship] of Object.entries(SHIPS)) {
      if(version===2 && ship.ae) continue;
      const {model,originalStrings}=runCodec(save);
      if(model.projectiles) model.projectiles=[];
      hireCrew(model,"human");const member=model.playerShip.crew[0];
      member.skills.engines=12;member.name="Alex";
      refit(model,id);
      setSpecies(member,"crystal",version);
      if(model.playerShip.systems.weapons.capacity) equip(model,"weapons",0,"ION_1");
      if(model.playerShip.systems.droneControl.capacity) equip(model,"drones",0,"DEFENSE_1");
      const bytes=runCodec(save,model,originalStrings), next=runCodec(parseSave(bytes));
      const actual=next.model.playerShip;
      assert.equal(actual.blueprint,id);
      assert.equal(actual.graphics,ship.gfx);
      assert.equal(actual.rooms.length,LAYOUTS[id].rooms.length);
      assert.equal(actual.doors.length,LAYOUTS[id].doors);
      assert.equal(actual.crew[0].skills.engines,12);
      assert.equal(actual.crew[0].roomId>=0,true);
      assert.deepEqual(structuredClone(next.model),structuredClone(model));
    }
  }
});

test("system installation and removal rebuild the version-specific records",()=>{
  const {SHIPS,refit,changeSystem,systemLoadout}=vm.runInContext("({SHIPS,refit,changeSystem,systemLoadout})",context);
  for(const version of [2,7,8,9,11]) {
    const save=parseSave(fixture(version)),{model}=runCodec(save);
    const spec=SHIPS.PLAYER_SHIP_HARD;
    if(model.projectiles) model.projectiles=[];
    refit(model,"PLAYER_SHIP_HARD");
    const {add,installed}=systemLoadout(model,spec);
    assert(add.includes("droneControl"));assert(!installed.includes("droneControl"));
    assert.equal(add.includes("hacking"),version>2 && model.run.advancedEdition===true);
    for(const key of add) {
      const copy=structuredClone(model);changeSystem(copy,spec,key,true);
      const reload=runCodec(parseSave(runCodec(save,copy))).model;
      assert(reload.playerShip.systems[key].capacity>0);
      if(key==="clonebay") assert.equal(reload.playerShip.systems.medbay.capacity,0);
      changeSystem(reload,spec,key,false);
      assert.equal(runCodec(parseSave(runCodec(save,reload))).model.playerShip.systems[key].capacity,0);
    }
    const items=model.playerShip.weapons.map(w=>w.blueprint);
    const full=structuredClone(model);full.cargo=Array(4).fill({blueprint:"ION_1"});
    assert.throws(()=>changeSystem(full,spec,"weapons",false),/cargo/);
    assert.equal(full.playerShip.weapons.length,items.length);
    changeSystem(model,spec,"weapons",false);
    assert.deepEqual(Array.from(model.cargo.slice(-items.length),i=>i.blueprint),Array.from(items));
    changeSystem(model,spec,"weapons",true);
    assert.equal(runCodec(parseSave(runCodec(save,model))).model.playerShip.weapons.length,0);
    if(version>2) {
      model.run.advancedEdition=false;
      assert(!systemLoadout(model,spec).add.includes("clonebay"));
    }
  }
});

test("room repairs and equipment transfers survive export without affecting unrelated state",()=>{
  const {SHIPS,refit,roomBreaches,extinguish,repairSystem,moveToCargo}=
    vm.runInContext("({SHIPS,refit,roomBreaches,extinguish,repairSystem,moveToCargo})",context);
  for(const version of [2,11]) {
    const save=parseSave(fixture(version)),{model,originalStrings}=runCodec(save);
    if(model.projectiles) model.projectiles=[];
    refit(model,"PLAYER_SHIP_HARD");
    const ship=model.playerShip, spec=SHIPS[ship.blueprint], roomId=spec.systems.shields[0];
    const [x,y]=layout.rooms[roomId], [dx,dy]=spec.offset;
    const room=ship.rooms[roomId], tile=room.tiles[0];
    const breach={x:x+dx,y:y+dy,health:50}, otherBreach={x:dx,y:2+dy,health:25};
    ship.breaches=[breach,otherBreach];
    assert.deepEqual(Array.from(roomBreaches(ship,roomId,spec)),[breach]);
    ship.breaches=ship.breaches.filter(b=>b!==breach);
    Object.assign(tile,{fireHealth:25,ignitionProgress:8,extinguishmentProgress:2});
    extinguish(tile);
    room.oxygen=65;
    const shields=ship.systems.shields;
    Object.assign(shields,{power:1,damagedBars:1,repairProgress:15,damageProgress:10,ionizedBars:1});
    repairSystem("shields",shields);

    const full=structuredClone(model);
    while(full.cargo.length<4) full.cargo.push({blueprint:"ION_1"});
    const first=ship.weapons[0].blueprint, second=ship.weapons[1].blueprint;
    assert.throws(()=>moveToCargo(full,"weapons",0),/Make room in cargo/);
    assert.equal(full.playerShip.weapons[0].blueprint,first);
    moveToCargo(model,"weapons",0);
    const reloaded=runCodec(parseSave(runCodec(save,model,originalStrings))).model;
    const edited=reloaded.playerShip;
    assert.equal(edited.rooms[roomId].oxygen,65);
    assert.deepEqual(structuredClone(edited.rooms[roomId].tiles[0]),{fireHealth:0,ignitionProgress:0,extinguishmentProgress:-1});
    assert.deepEqual(structuredClone(edited.breaches),[otherBreach]);
    assert.equal(edited.systems.shields.damagedBars,0);
    assert.equal(edited.systems.shields.ionizedBars,1);
    assert.equal(edited.systems.shields.power,1);
    assert.equal(edited.weapons[0].blueprint,second);
    assert.equal(reloaded.cargo.at(-1).blueprint,first);
    if(version>2) assert.equal(reloaded.playerCombat.weaponModules.length,edited.weapons.length);
  }
});
