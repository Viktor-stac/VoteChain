const fs = require("node:fs");
const solc = require("solc");
const { ContractFactory, JsonRpcProvider } = require("ethers");
async function deploy(provider) {
  const name = "VoteChain.sol";
  const content = fs.readFileSync(__dirname + "/contracts/" + name, "utf8");
  const out = JSON.parse(
    solc.compile(
      JSON.stringify({
        language: "Solidity",
        sources: { [name]: { content } },
        settings: {
          outputSelection: { "*": { "*": ["abi", "evm.bytecode"] } },
        },
      }),
    ),
  );
  if (!out.contracts) throw Error(JSON.stringify(out.errors));
  const { abi, evm } = out.contracts[name].VoteChain;
  const factory = new ContractFactory(
    abi,
    evm.bytecode.object,
    await provider.getSigner(),
  );
  return (await factory.deploy()).waitForDeployment();
}
module.exports = deploy;
if (require.main === module)
  (async () => {
    const provider = new JsonRpcProvider("http://127.0.0.1:8545");
    const c = await deploy(provider);
    const VoteChain = {
      address: c.target,
      abi: JSON.parse(c.interface.formatJson()),
    };
    fs.writeFileSync(
      __dirname + "/../nextjs/contracts/deployedContracts.json",
      JSON.stringify({ 31337: { VoteChain } }, null, 2),
    );
    console.log(c.target);
    provider.destroy();
  })();
