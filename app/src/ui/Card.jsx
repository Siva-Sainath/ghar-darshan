import * as Dialog from '@radix-ui/react-dialog';
import Icon from './Icon.jsx';

// One thing at a time: a title, a plain line, and a way back. Never blocks the bar underneath.
export default function Card({ title, line, wide, small, left, folded, over, onHome, cardRef, children }) {
  return (
    <Dialog.Root open modal={false} onOpenChange={open => !open && onHome()}>
      <Dialog.Content ref={cardRef} className={`card${wide ? ' card-wide' : ''}${small ? ' card-small' : ''}${left ? ' card-left' : ''}${folded ? ' folded' : ''}${over ? ' card-over' : ''}`} onInteractOutside={e => e.preventDefault()} aria-describedby={undefined}
        onOpenAutoFocus={e => { e.preventDefault(); e.currentTarget.focus(); }}>
        <header className="card-head">
          <Dialog.Title>{title}</Dialog.Title>
          <button type="button" className="btn" onClick={onHome}><Icon name="close" size={24} />Close</button>
        </header>
        <div className="card-body">
          {line && <p className="lead">{line}</p>}
          {children}
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
