"use client";

import InputField from "./ui/InputField";
import { useState, useMemo, useEffect } from "react";
import { chainsToTSender, tsenderAbi, erc20Abi } from "@/constants";
import {
  useChainId,
  useAccount,
  useConfig,
  useWriteContract,
  useReadContracts,
} from "wagmi";
import { readContract, waitForTransactionReceipt } from "@wagmi/core";
import { calculateTotal } from "@/utils";
import { formatUnits, isAddress } from "viem";

export default function AirdropForm() {
  const [tokenAddress, setTokenAddress] = useState("");
  const [recipients, setRecipients] = useState("");
  const [amounts, setAmounts] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [mounted, setMounted] = useState(false);
  const chainId = useChainId();
  const config = useConfig();
  const { address: userAddress } = useAccount();
  const totalAmount: number = useMemo(() => calculateTotal(amounts), [amounts]);
  const { data: hash, isPending, writeContractAsync } = useWriteContract();

  // 1. Persistence: Load from Local Storage on mount
  useEffect(() => {
    setMounted(true);
    setTokenAddress(localStorage.getItem("ts_token") || "");
    setRecipients(localStorage.getItem("ts_recipients") || "");
    setAmounts(localStorage.getItem("ts_amounts") || "");
  }, []);

  // 1. Persistence: Save to Local Storage on change
  useEffect(() => {
    localStorage.setItem("ts_token", tokenAddress);
    localStorage.setItem("ts_recipients", recipients);
    localStorage.setItem("ts_amounts", amounts);
  }, [tokenAddress, recipients, amounts]);

  // 2. Fetch Token Details
  const { data: tokenData } = useReadContracts({
    contracts: [
      {
        abi: erc20Abi,
        address: tokenAddress as `0x${string}`,
        functionName: "name",
      },
      {
        abi: erc20Abi,
        address: tokenAddress as `0x${string}`,
        functionName: "symbol",
      },
      {
        abi: erc20Abi,
        address: tokenAddress as `0x${string}`,
        functionName: "decimals",
      },
    ],
    query: { enabled: isAddress(tokenAddress) },
  });

  // Explicitly cast the destructured values
  const name = tokenData?.[0]?.result as string | undefined;
  const symbol = tokenData?.[1]?.result as string | undefined;
  const decimals = tokenData?.[2]?.result as number | undefined;

  async function getApprovedAmount(
    tSenderAddress: string | null
  ): Promise<number> {
    if (!tSenderAddress) {
      alert("No address found. Please use a supported chain");
      return 0;
    }

    // read from the chain to see if we have approved enough amount
    const response = await readContract(config, {
      abi: erc20Abi,
      address: tokenAddress as `0x${string}`,
      functionName: "allowance",
      args: [userAddress, tSenderAddress as `0x${string}`],
    });
    return response as number;
  }

  async function handleSubmit() {
    if (!userAddress) return alert("Please connect your wallet");
    setIsProcessing(true);

    try {
      const tSenderAddress = chainsToTSender[chainId]["tsender"];
      const approvedAmount = await getApprovedAmount(tSenderAddress);
      const neededBigInt = BigInt(totalAmount); // new

      if (approvedAmount < neededBigInt) {
        const approvalHash = await writeContractAsync({
          abi: erc20Abi,
          address: tokenAddress as `0x${string}`,
          functionName: "approve",
          args: [tSenderAddress as `0x${string}`, BigInt(neededBigInt)],
        });

        const approvalReciept = await waitForTransactionReceipt(config, {
          hash: approvalHash,
        });
        console.log("Approval confirmed", approvalReciept);
      }
      const airdropHash = await writeContractAsync({
        abi: tsenderAbi,
        address: tSenderAddress as `0x${string}`,
        functionName: "airdropERC20",
        args: [
          tokenAddress,
          // Comma or new line separated
          recipients
            .split(/[,\n]+/)
            .map((addr) => addr.trim())
            .filter((addr) => addr !== ""),
          amounts
            .split(/[,\n]+/)
            .map((amt) => amt.trim())
            .filter((amt) => amt !== ""),
          neededBigInt,
        ],
      });
      await waitForTransactionReceipt(config, { hash: airdropHash });
      alert("Airdrop Successful!");
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  }

  if (!mounted) return null;

  return (
    <div>
      <InputField
        label="Token Address"
        placeholder="0x"
        value={tokenAddress}
        onChange={(e) => setTokenAddress(e.target.value)}
      />
      <InputField
        label="Recipients"
        placeholder="0x1124, 0x7853"
        value={recipients}
        onChange={(e) => setRecipients(e.target.value)}
        large={true}
      />
      <InputField
        label="Amount"
        placeholder="100, 200, 300, . . ."
        value={amounts}
        onChange={(e) => setAmounts(e.target.value)}
        large={true}
      />
      {isAddress(tokenAddress) && (
        <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg text-sm text-blue-800 animate-in fade-in slide-in-from-top-1">
          <p className="font-semibold">
            Token: {name ? `${name} (${symbol})` : "Loading..."}
          </p>
          <div className="flex justify-between mt-1 text-xs opacity-80">
            <span>Total (Wei): {totalAmount.toLocaleString()}</span>
            <span>
              Total (Tokens):{" "}
              {decimals
                ? formatUnits(BigInt(totalAmount), Number(decimals))
                : "..."}{" "}
              {symbol}
            </span>
          </div>
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={isProcessing || !userAddress}
        className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium px-6 py-3 rounded-lg transition-all shadow-sm active:scale-95"
      >
        {isProcessing && (
          <svg
            className="animate-spin h-5 w-5 text-white"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        )}
        {isProcessing ? "Processing..." : "Send Tokens"}
      </button>
    </div>
  );
}
