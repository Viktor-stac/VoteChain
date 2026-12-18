const { test } = require("node:test");
const assert = require("node:assert/strict");
const { BrowserProvider } = require("ethers");
const provider = new BrowserProvider(require("hardhat").network.provider);
provider.pollingInterval = 50;
const deploy = require("./deploy");
test("yes vote updates count and address status", async () => {
  const c = await deploy(provider);
  assert.equal(await c.hasVoted(c.runner.address), false);
  await (await c.vote(true)).wait();
  assert.deepEqual([...(await c.results())], [1n, 0n]);
  assert.equal(await c.hasVoted(c.runner.address), true);
});
test("VoteCast records voter and choice", async () => {
  const c = await deploy(provider);
  const [log] = (await (await c.vote(false)).wait()).logs;
  assert.equal(log.fragment.name, "VoteCast");
  assert.deepEqual([...log.args], [c.runner.address, false]);
});
test("require rejects second vote without changing counts", async () => {
  const c = await deploy(provider);
  await (await c.vote(true)).wait();
  await assert.rejects(c.vote.staticCall(false), /Already voted/);
  assert.deepEqual([...(await c.results())], [1n, 0n]);
});
test("two different accounts can disagree", async () => {
  const c = await deploy(provider);
  await (await c.vote(false)).wait();
  await (await c.connect(await provider.getSigner(1)).vote(true)).wait();
  assert.deepEqual([...(await c.results())], [1n, 1n]);
});
