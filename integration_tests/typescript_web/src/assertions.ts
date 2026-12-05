// oxlint-disable no-console -- Integration tests print serialized messages for diagnostics.
import { isEqual } from 'lodash';

// The "omnifile" records the bytes of every message serialized by the exported functions below.
// It's used to validate that the TypeScript code generator encodes data identically to other code
// generators.
const omnifileHash = 'cfe2ae57b1bb6467c87f11d50829d0b8301566f645dabc19b38c861cd577b0a1';
const omnifileSize = 80_395;
const omnifileBuffer = new ArrayBuffer(omnifileSize);
const omnifileArray = new Uint8Array(omnifileBuffer);
let omnifileOffset = 0;

function deepStrictEqual(x: unknown, y: unknown): void {
  if (!isEqual(x, y)) {
    throw new Error('Mismatch!');
  }
}

export function assertMatch<O>(
  size: (message: O) => number,
  serialize: (message: O) => ArrayBuffer,
  deserialize: (bytes: ArrayBuffer) => unknown,
  actual: O,
  expected: unknown,
): void {
  console.log('Message to be serialized:', actual);

  const actualSize = size(actual);
  console.log('Expected size of the serialized message:', actualSize);

  const arrayBuffer = serialize(actual);
  deepStrictEqual(arrayBuffer.byteLength, actualSize);
  console.log('Bytes from serialization:', arrayBuffer);
  console.log('Size of the serialized message:', arrayBuffer.byteLength);

  const typedArray = new Uint8Array(arrayBuffer);
  omnifileArray.set(typedArray, omnifileOffset);
  omnifileOffset += arrayBuffer.byteLength;

  const replica = deserialize(arrayBuffer);
  deepStrictEqual(replica, expected);
  console.log('Message deserialized from those bytes:', replica);
}

export function assertRoundTrip<O>(
  size: (message: O) => number,
  serialize: (message: O) => ArrayBuffer,
  deserialize: (bytes: ArrayBuffer) => unknown,
  message: O,
): void {
  assertMatch(size, serialize, deserialize, message, message);
}

// Hash the serialized bytes in the browser and compare them with the cross-language fixture.
export async function verifyOmnifile(): Promise<void> {
  deepStrictEqual(omnifileOffset, omnifileBuffer.byteLength);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', omnifileBuffer);
  const hash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  deepStrictEqual(hash, omnifileHash);
  console.log('Integration tests passed.');
}
