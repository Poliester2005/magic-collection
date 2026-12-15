import { useEffect, useRef } from "react";

/**
 * Janela modal (<dialog> nativo). Fecha com Esc, com o botão Fechar ou clicando no fundo.
 * Montada sob demanda (open padrão) ou controlada pelo pai com `open`.
 * `onClose` roda sempre que a janela fecha, por qualquer um desses caminhos.
 */
export default function Sheet({ title, open = true, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <div className="sheet-head">
        <h2>{title}</h2>
        <button className="secondary" onClick={() => ref.current.close()}>
          Fechar
        </button>
      </div>
      <div className="sheet-body">{children}</div>
    </dialog>
  );
}
