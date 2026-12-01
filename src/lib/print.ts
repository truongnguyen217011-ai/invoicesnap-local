/**
 * Prints standalone HTML to PDF via a hardened hidden-iframe `srcdoc` pattern
 * (never blocked by browser popup blockers) with a safe popup fallback.
 */
export function printHtmlDocument(html: string): { ok: boolean; error?: string } {
  try {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';

    let printed = false;
    const cleanup = () => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };

    const triggerPrint = () => {
      if (printed) return;
      printed = true;
      const win = iframe.contentWindow;
      if (!win) {
        cleanup();
        return;
      }
      win.addEventListener('afterprint', cleanup, { once: true });
      win.focus();
      win.print();
      setTimeout(cleanup, 60_000);
    };

    iframe.onload = () => {
      setTimeout(triggerPrint, 80);
    };

    document.body.appendChild(iframe);
    iframe.srcdoc = html;
    setTimeout(triggerPrint, 600);
    return { ok: true };
  } catch {
    // Fallback to popup window if hidden iframe printing fails
  }

  const printWin = window.open('', '_blank', 'width=1024,height=840');
  if (!printWin) {
    return {
      ok: false,
      error:
        'Print window was blocked by your browser. Allow popups or download the standalone HTML invoice and print it to PDF.',
    };
  }
  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();
  printWin.focus();
  setTimeout(() => {
    printWin.print();
  }, 350);
  return { ok: true };
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
