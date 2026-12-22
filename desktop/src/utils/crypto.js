// Client-side AES-GCM End-to-End Encryption using Web Crypto API
const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function deriveChatKey(chatId) {
  const material = await window.crypto.subtle.digest(
    'SHA-256',
    encoder.encode(`pulselink-e2ee-key:${chatId}`)
  );
  return window.crypto.subtle.importKey('raw', material, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
}

export async function encryptText(chatId, plainText) {
  const key = await deriveChatKey(chatId);
  const ivBytes = window.crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: ivBytes },
    key,
    encoder.encode(plainText)
  );
  return {
    ciphertext: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
    iv: btoa(String.fromCharCode(...ivBytes)),
  };
}

export async function decryptText(chatId, ciphertext, ivBase64) {
  try {
    const key = await deriveChatKey(chatId);
    const ivBytes = Uint8Array.from(atob(ivBase64), (c) => c.charCodeAt(0));
    const dataBytes = Uint8Array.from(atob(ciphertext), (c) => c.charCodeAt(0));
    const decrypted = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: ivBytes },
      key,
      dataBytes
    );
    return decoder.decode(decrypted);
  } catch {
    return '[Encrypted message]';
  }
}
