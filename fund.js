const { JsonRpcProvider, isAddress, parseEther } = require("ethers");
(async () => {
  const account = process.argv[2];
  if (!isAddress(account)) throw Error("Укажите публичный адрес 0x…");
  const provider = new JsonRpcProvider("http://127.0.0.1:8545");
  if ((await provider.getNetwork()).chainId !== 31337n) throw Error("Нужна сеть Hardhat");
  const signer = await provider.getSigner();
  const tx = await signer.sendTransaction({to: account, value:parseEther("1")});
  await tx.wait();
  console.log("Отправлен 1 тестовый ETH", tx.hash);
  provider.destroy();
})();
