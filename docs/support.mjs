const status = document.querySelector('#copy-status');
for (const button of document.querySelectorAll('.wallet button[data-network]')) {
  const address = button.closest('.wallet').querySelector('code');
  const network = button.dataset.network;
  button.hidden = false;
  button.addEventListener('click', async () => {
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      status.textContent = `${network} address copied.`;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      status.textContent = `Could not copy the ${network} address automatically. Copy it manually from the address above the button.`;
    }
  });
}
