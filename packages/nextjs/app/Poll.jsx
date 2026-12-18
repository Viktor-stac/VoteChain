"use client";
import { useEffect, useState } from "react";
import { createPublicClient, createWalletClient, http, custom } from "viem";
import config from "../scaffold.config";
import contracts from "../contracts/deployedContracts.json";
import { getParsedError } from "../utils/scaffold-eth/getParsedError";
import { getTargetNetworks } from "../utils/scaffold-eth/networks";
import { useCopyToClipboard } from "../hooks/scaffold-eth/useCopyToClipboard";
const [chain] = getTargetNetworks();
const contract = contracts[chain.id].VoteChain;
const rpc = "http://127.0.0.1:8545";
const client = createPublicClient({
  chain,
  transport: http(rpc, { retryCount: 0 }),
  pollingInterval: 500,
});
const short = (a) => a.slice(0, 6) + "…" + a.slice(-4);
function wallet() {
  const eth = window.ethereum;
  if (!eth) throw Error("Установите расширение MetaMask.");
  return createWalletClient({ chain, transport: custom(eth) });
}
export default function Poll({ results = false }) {
  const { copyToClipboard, isCopiedToClipboard } = useCopyToClipboard();
  const [account, set] = useState(""),
    [data, update] = useState(null),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(false);
  useEffect(() => {
    const change = ([address]) => {
      set(address || "");
      say("");
      update(null);
    };
    window.ethereum
      ?.request({ method: "eth_accounts" })
      .then(change)
      .catch(() => {});
    window.ethereum?.on?.("accountsChanged", change);
    return () => window.ethereum?.removeListener?.("accountsChanged", change);
  }, []);
  useEffect(() => {
    let live = true;
    async function refresh() {
      try {
        const read = (functionName, args = []) =>
          client.readContract({ ...contract, functionName, args });
        const [[y, n], done] = await Promise.all([
          read("results"),
          account && read("hasVoted", [account]),
        ]);
        if (live) {
          update({ y: Number(y), n: Number(n), done });
          fail(false);
        }
      } catch {
        if (live) fail(true);
      }
    }
    refresh();
    const id = setInterval(refresh, config.pollingInterval);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [account, busy]);
  async function act(choice) {
    wait(true);
    say("Ожидаем подтверждения в кошельке…");
    try {
      const w = wallet();
      if (choice === undefined) {
        set((await w.requestAddresses())[0]);
        say("");
        return;
      }
      if ((await w.getChainId()) !== chain.id) {
        try {
          await w.switchChain({ id: chain.id });
        } catch (e) {
          if ((e.cause?.code ?? e.code) !== 4902) throw e;
          await w.addChain({
            chain: { ...chain, rpcUrls: { default: { http: [rpc] } } },
          });
          await w.switchChain({ id: chain.id });
        }
      }
      const hash = await w.writeContract({
        ...contract,
        account,
        functionName: "vote",
        args: [choice],
      });
      say("Транзакция отправлена. Ждём блок…");
      const receipt = await client.waitForTransactionReceipt({
        hash,
        timeout: 60000,
      });
      if (receipt.status !== "success")
        throw Error("Транзакция отклонена контрактом.");
      update((d) => ({ ...d, done: true }));
      say("Голос учтён · Блок № " + receipt.blockNumber);
    } catch (e) {
      say("Ошибка · " + getParsedError(e).slice(0, 140));
    } finally {
      wait(false);
    }
  }
  const { y = 0, n = 0, done } = data || {},
    total = y + n,
    p = total ? Math.round((y * 100) / total) : 0;
  return (
    <>
      <header>
        <nav>
          <strong>
            <i>✓</i> VoteChain
          </strong>
          <a className={!results ? "active" : ""} href="/">
            Голосование
          </a>
          <a className={results ? "active" : ""} href="/results">
            Итоги
          </a>
          <button disabled={busy || !!account} onClick={() => act()}>
            {account ? short(account) : "Подключить MetaMask"}
          </button>
        </nav>
      </header>
      <main>
        <small>СТУДЕНЧЕСКИЙ СОВЕТ　 /　 ОПРОС 01</small>
        <h1>
          Продлить работу библиотеки
          <br />
          до 22:00 в дни сессии?
        </h1>
        <section className={results ? "wide" : ""}>
          {!results && (
            <article>
              <h2>Ваш голос</h2>
              <p>
                {done
                  ? "Этот адрес уже проголосовал."
                  : account
                    ? "Выберите вариант и подтвердите в кошельке."
                    : "Подключите кошелёк для участия."}
              </p>
              <div className="buttons">
                {[true, false].map((v) => (
                  <button
                    key={String(v)}
                    disabled={!account || busy || done || !data || error}
                    onClick={() => act(v)}
                  >
                    {v ? "✓　За" : "×　Против"}
                  </button>
                ))}
              </div>
              <p role="status">
                {msg || "С одного адреса можно голосовать один раз."}
              </p>
            </article>
          )}
          <article>
            <h2>Результаты</h2>
            {error ? (
              "Нет связи с контрактом. Проверьте сеть и адрес."
            ) : !data ? (
              "Загрузка…"
            ) : (
              <div className="stats">
                <div
                  className="ring"
                  style={{
                    background:
                      "conic-gradient(#6244df " +
                      p +
                      "%, " +
                      (total ? "#ff9672" : "#eeeef6") +
                      " 0)",
                  }}
                >
                  <div>
                    <b>{total}</b>Всего
                  </div>
                </div>
                <div className="legend">
                  <div>
                    <span style={{ color: "#6244df" }}>●</span>　За{" "}
                    <b>
                      {y} · {p}%
                    </b>
                  </div>
                  <div>
                    <span style={{ color: "#ff9672" }}>●</span>　Против{" "}
                    <b>
                      {n} · {total ? 100 - p : 0}%
                    </b>
                  </div>
                </div>
              </div>
            )}
          </article>
        </section>
        <footer>
          Hardhat　·　31337{" "}
          <button
            className="copy"
            onClick={() => copyToClipboard(contract.address)}
            title={contract.address}
          >
            {isCopiedToClipboard
              ? "Скопировано"
              : "Контракт　" + short(contract.address)}
          </button>
        </footer>
      </main>
    </>
  );
}
