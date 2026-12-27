// Every "email me" on the site opens this small box. A plain mailto link does nothing (or opens an empty tab)
// for everyone who never set up a mail app, and most people never did.
export const MAIL = 'nehasharma.byte@gmail.com';

// mailto:someone?subject=Hi%20there -> the same letter as a Gmail address
export function toGmail(mailto: string): string {
  const url = new URL(mailto), subject = url.searchParams.get('subject'), body = url.searchParams.get('body');
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${MAIL}${subject ? `&su=${encodeURIComponent(subject)}` : ''}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
}

export function mailbox(write: () => void) {
  const box = document.getElementById('mail') as HTMLDialogElement, gmail = document.getElementById('mailgm') as HTMLAnchorElement, app = document.getElementById('mailapp') as HTMLAnchorElement;
  const copy = document.getElementById('mailcopy')!, address = document.getElementById('mailad')!, letter = document.getElementById('mailq')!;
  let text = ''; // what the letter already says, if anything
  const label = () => (text ? 'Copy letter' : 'Copy address');

  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="mailto:"]');
    if (!a || a === app || a.closest('#clog') || e.ctrlKey || e.metaKey) return; // the letter Nyx wrote has its own three buttons
    e.preventDefault();
    gmail.href = toGmail(a.href); app.href = a.href;
    text = new URL(a.href).searchParams.get('body') ?? ''; letter.hidden = !text; letter.textContent = text; copy.textContent = label();
    document.getElementById('mailnyx')!.hidden = !!text;
    box.showModal();
  });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text ? `To: ${MAIL}\n\n${text}` : MAIL); copy.textContent = 'Copied ✓'; } catch { getSelection()?.selectAllChildren(text ? letter : address); copy.textContent = 'Press Ctrl+C'; }
  });
  document.getElementById('mailnyx')!.addEventListener('click', () => { box.close(); write(); });
  document.getElementById('mailx')!.addEventListener('click', () => box.close());
  box.addEventListener('keydown', (e) => e.stopPropagation()); // Esc closes the box, not the page behind it
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); // a click next to it
}
