/**
 * Utility untuk mengonversi payload QRIS Statis milik Tahu Walik
 * menjadi QRIS Dinamis (EMVCo Merchant Presented Mode) dengan nominal otomatis.
 */

export const STATIC_QRIS_PAYLOAD =
  "00020101021126570011ID.DANA.WWW011893600915303687694702090368769470303UMI51440014ID.CO.QRIS.WWW0215ID10266364894720303UMI5204581253033605802ID5910Tahu Walik6013Jakarta Barat610511710630490FE";

export const QRIS_MERCHANT_INFO = {
  merchantName: "Tahu Walik",
  merchantCity: "Jakarta Barat",
  nmid: "ID1026636489472",
} as const;

/**
 * Menghitung checksum CRC16-CCITT (polinomial 0x1021, initial value 0xFFFF)
 * dan mengembalikannya dalam format 4 digit hexadecimal huruf kapital.
 */
export function calculateCRC16CCITT(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= (payload.charCodeAt(i) & 0xff) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Mengubah payload QRIS Statis menjadi QRIS Dinamis berdasarkan nominal total pesanan.
 *
 * Langkah transformasi sesuai standar EMVCo QRIS:
 * 1. Ubah Point of Initiation Method dari statis (`010211`) menjadi dinamis (`010212`).
 * 2. Hapus 4 karakter CRC lama di akhir string (setelah tag `6304`).
 * 3. Sisipkan Tag `54` (panjang 2 digit + nominal bulat tanpa koma/titik) tepat sebelum `5802ID`.
 * 4. Hitung ulang checksum CRC16-CCITT (0x1021 / 0xFFFF) dan tempel 4 digit hex kapital di akhir.
 */
export function generateDynamicQris(
  amount: number,
  staticQris: string = STATIC_QRIS_PAYLOAD
): string {
  const roundedAmount = Math.round(Number(amount));
  if (!Number.isFinite(roundedAmount) || roundedAmount <= 0) {
    return staticQris;
  }

  // 1. Hapus 4 karakter CRC lama setelah tag 6304
  const crcTagIndex = staticQris.lastIndexOf("6304");
  if (crcTagIndex === -1) {
    throw new Error("Format payload QRIS tidak valid: tag CRC 6304 tidak ditemukan.");
  }
  let payloadWithoutCrc = staticQris.slice(0, crcTagIndex + 4);

  // 2. Ubah tag statis 010211 menjadi dinamis 010212
  if (payloadWithoutCrc.includes("010211")) {
    payloadWithoutCrc = payloadWithoutCrc.replace("010211", "010212");
  }

  // 3. Buat Tag 54 (Transaction Amount) — nominal bulat tanpa koma/titik
  const amountStr = String(roundedAmount);
  const amountLen = String(amountStr.length).padStart(2, "0");
  const tag54 = `54${amountLen}${amountStr}`;

  // Sisipkan Tag 54 tepat sebelum 5802ID (Country Code Indonesia)
  const countryCodeIndex = payloadWithoutCrc.indexOf("5802ID");
  if (countryCodeIndex === -1) {
    throw new Error("Format payload QRIS tidak valid: tag 5802ID tidak ditemukan.");
  }

  const dynamicPayloadWithoutCrc =
    payloadWithoutCrc.slice(0, countryCodeIndex) +
    tag54 +
    payloadWithoutCrc.slice(countryCodeIndex);

  // 4. Hitung ulang CRC16-CCITT dan tempel di akhir string
  const newCrc = calculateCRC16CCITT(dynamicPayloadWithoutCrc);
  return `${dynamicPayloadWithoutCrc}${newCrc}`;
}
