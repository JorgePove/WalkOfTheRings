import { CLOAKS, type CloakId } from '../data/cloaks';

export function CloakPicker({ value, onChange }: { value: CloakId; onChange: (id: CloakId) => void }) {
  return (
    <fieldset className="cloaks">
      <legend>Color de tu capa</legend>
      <div>
        {CLOAKS.map((c) => (
          <label key={c.id}>
            <input type="radio" name="cloak" value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} />
            <span className="swatch" style={{ background: c.color }} />
            {c.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
