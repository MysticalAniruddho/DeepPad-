
/**
 * In a production environment, this would use SubtleCrypto (AES-GCM).
 * For this high-performance prototype, we implement a lightweight 
 * obfuscation layer that simulates the encryption boundary.
 */

export const encryptContent = (text: string, key: string): string => {
  // Mock encryption for demonstration purposes
  return btoa(text.split('').map((c, i) => 
    String.fromCharCode(c.charCodeAt(0) ^ key.charCodeAt(i % key.length))
  ).join(''));
};

export const decryptContent = (encoded: string, key: string): string => {
  try {
    const text = atob(encoded);
    return text.split('').map((c, i) => 
      String.fromCharCode(c.charCodeAt(0) ^ key.charCodeAt(i % key.length))
    ).join('');
  } catch {
    return "";
  }
};

export const verifyPattern = (input: number[], saved: number[]): boolean => {
  if (input.length !== saved.length) return false;
  return input.every((val, index) => val === saved[index]);
};
