/** Copy directly, or select the address so the user can copy it manually. */
export async function copyWallet(address, clipboard, selectAddress) {
  try {
    await clipboard.writeText(address);
    return 'Address copied.';
  } catch {
    return selectAddress()
      ? 'Clipboard unavailable. Address selected; copy it manually.'
      : 'Clipboard unavailable. Select the address and copy it manually.';
  }
}
