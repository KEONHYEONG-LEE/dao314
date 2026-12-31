import type { NextApiRequest, NextApiResponse } from "next";
import axios from "axios";

const PI_API_BASE = "https://api.minepi.com/v2/payments";

function getPiApiKey(): string | undefined {
  const raw =
    process.env.PI_API_KEY ||
    process.env.PI_TESTNET_API_KEY ||
    process.env.PI_SERVER_API_KEY;

  if (!raw) return undefined;
  const cleaned = raw.trim().replace(/^["']|["']$/g, "");
  return cleaned || undefined;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const paymentId =
    typeof req.body?.paymentId === "string" ? req.body.paymentId.trim() : "";
  const txid = typeof req.body?.txid === "string" ? req.body.txid.trim() : "";

  if (!paymentId || !txid) {
    return res
      .status(400)
      .json({ error: "Missing paymentId or txid in request body" });
  }

  const piApiKey = getPiApiKey();
  if (!piApiKey) {
    console.error(
      "[Pi Complete Error] PI_API_KEY가 Vercel 환경변수에 설정되지 않았습니다."
    );
    return res.status(500).json({
      error: "PI_API_KEY configuration missing on server",
    });
  }

  try {
    console.log(
      `[Pi Complete Request] paymentId=${paymentId}, txid=${txid} 완료 처리 중...`
    );

    const response = await axios.post(
      `${PI_API_BASE}/${encodeURIComponent(paymentId)}/complete`,
      { txid },
      {
        headers: {
          Authorization: `Key ${piApiKey}`,
          "Content-Type": "application/json",
        },
        timeout: 12000,
      }
    );

    console.log(
      `[Pi Complete Success] paymentId=${paymentId} 트랜잭션 정상 완료!`
    );
    return res.status(200).json({
      ok: true,
      message: "Payment completed successfully",
      paymentId,
      txid,
      data: response.data,
    });
  } catch (error: any) {
    const status =
      axios.isAxiosError(error) && error.response?.status
        ? error.response.status
        : error?.code === "ECONNABORTED"
          ? 504
          : 500;

    const details = axios.isAxiosError(error)
      ? error.response?.data ?? error.message
      : error?.message ?? "Unknown error";

    console.error(
      `[Pi Complete Failed] paymentId=${paymentId} txid=${txid} status=${status}`,
      JSON.stringify(details)
    );

    return res.status(status).json({
      ok: false,
      error: "Failed to complete payment",
      paymentId,
      txid,
      details,
    });
  }
}
