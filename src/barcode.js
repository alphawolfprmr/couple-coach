// A barcode reader for phones whose browser has none, like iPhones. Loaded only when someone scans.
import BinaryBitmap from '@zxing/library/esm/core/BinaryBitmap';
import HybridBinarizer from '@zxing/library/esm/core/common/HybridBinarizer';
import RGBLuminanceSource from '@zxing/library/esm/core/RGBLuminanceSource';
import MultiFormatUPCEANReader from '@zxing/library/esm/core/oned/MultiFormatUPCEANReader';
import DecodeHintType from '@zxing/library/esm/core/DecodeHintType';
const hints = new Map([[DecodeHintType.TRY_HARDER, true]]); const r = new MultiFormatUPCEANReader(hints); const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
export async function read(v) {
  const w = v.videoWidth, h = v.videoHeight; if (!w) return null; const k = Math.min(1, 960 / w); c.width = Math.round(w * k); c.height = Math.round(h * 0.5 * k); x.drawImage(v, 0, h * 0.25, w, h * 0.5, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data; const g = new Uint8ClampedArray(c.width * c.height); for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
  try { return r.decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(g, c.width, c.height))), hints).getText(); } catch { return null; }
}
