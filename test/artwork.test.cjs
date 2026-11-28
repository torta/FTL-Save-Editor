const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { deflateSync } = require("node:zlib");

const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const [, script] = html.match(/<script id="game-art-format">([\s\S]*?)<\/script>/);
const context = vm.createContext({ TextDecoder, DataView, Uint8Array, Blob, Response, DecompressionStream });
const { indexArtPack, artEntryBlob, readEquipmentArt } = vm.runInContext(
  script + "\n({ indexArtPack, artEntryBlob, readEquipmentArt })", context
);

function legacyPack(name, contents) {
  const filename = Buffer.from(name);
  const data = Buffer.from(contents);
  const header = Buffer.alloc(16);
  header.writeUInt32LE(1, 0);
  header.writeUInt32LE(8, 4);
  header.writeUInt32LE(data.length, 8);
  header.writeUInt32LE(filename.length, 12);
  return new Blob([header, filename, data]);
}

function modernPack(files) {
  const items = Object.entries(files).map(([name, text]) => {
    const bytes = Buffer.from(text);
    return { name: Buffer.from(name + "\0"), length: bytes.length, zipped: deflateSync(bytes) };
  });
  const header = Buffer.alloc(16 + 20 * items.length);
  header.write("PKG\n");
  header.writeUInt16BE(16, 4);
  header.writeUInt16BE(20, 6);
  header.writeUInt32BE(items.length, 8);
  header.writeUInt32BE(items.reduce((size, item) => size + item.name.length, 0), 12);
  const names = Buffer.concat(items.map(item => item.name));
  let pathOffset = 0, entryOffset = header.length + names.length;
  items.forEach((item, i) => {
    const row = 16 + i * 20;
    header.writeUInt32BE(0x01000000 + pathOffset, row + 4);
    header.writeUInt32BE(entryOffset, row + 8);
    header.writeUInt32BE(item.zipped.length, row + 12);
    header.writeUInt32BE(item.length, row + 16);
    pathOffset += item.name.length;
    entryOffset += item.zipped.length;
  });
  return new Blob([header, names, ...items.map(item => item.zipped)]);
}

test("artwork opens legacy archives by slice and rejects a truncated entry", async () => {
  const name = "img/people/human_base.png", file = legacyPack(name, "fake sprite");
  const entries = await indexArtPack(file);
  assert.equal(await (await artEntryBlob(entries.get(name), "image/png")).text(), "fake sprite");
  await assert.rejects(indexArtPack(file.slice(0, -1)), /archive entry/i);
});

test("modern archives resolve a weapon strip's frame and a drone sprite from compressed XML", async () => {
  const file = modernPack({
    "data/blueprints.xml": `<weaponBlueprint name="TEST_WEAPON"><weaponArt>beam</weaponArt></weaponBlueprint>
      <droneBlueprint name="TEST_DRONE"><droneImage>drone_test</droneImage></droneBlueprint>`,
    "data/animations.xml": `<animSheet name="beam_strip" fw="20" fh="42">weapons/beam.png</animSheet>
      <weaponAnim name="beam"><sheet>beam_strip</sheet></weaponAnim>`
  });
  const items = await readEquipmentArt(await indexArtPack(file));
  assert.equal(items.get("TEST_WEAPON").paths[0], "img/weapons/beam.png");
  assert.deepEqual(Array.from(items.get("TEST_WEAPON").crop), [20, 42]);
  assert.equal(items.get("TEST_WEAPON").rotate, true);
  assert.equal(items.get("TEST_DRONE").paths[0], "img/ship/drones/drone_test_base.png");
});
