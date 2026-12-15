import { useMoney } from "../money";

/** Preço de uma cópia e, havendo mais de uma, o total. `card` vem de /cards. */
export default function Price({ card: { unit, estimated, quantity } }) {
  const money = useMoney();
  return (
    <>
      <p className="price">
        {unit == null ? (
          <span className="muted">Sem preço</span>
        ) : (
          <>
            {money(unit)}
            {estimated && <span className="muted"> estimado</span>}
          </>
        )}
      </p>
      {unit != null && quantity > 1 && (
        <p className="muted">{money(unit * quantity)} no total</p>
      )}
    </>
  );
}
