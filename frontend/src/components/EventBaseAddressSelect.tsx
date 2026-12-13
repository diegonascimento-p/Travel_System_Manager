import { baseAddressChoices } from "../controllers/eventBaseAddress";

interface Props {
  eventName: string;
  value: string | null;
  options: string[];
  onChange: (baseAddress: string) => void;
}

/** The dropdown choosing the base address one event is measured from. */
export function EventBaseAddressSelect({ eventName, value, options, onChange }: Props) {
  const choices = baseAddressChoices(options, value);
  return (
    <select
      aria-label={`Base address for ${eventName}`}
      value={value ?? ""}
      disabled={choices.length === 0}
      onChange={(e) => onChange(e.target.value)}
    >
      {value === null && (
        <option value="" disabled>
          Choose a base address
        </option>
      )}
      {choices.map((address) => (
        <option key={address} value={address}>
          {address}
        </option>
      ))}
    </select>
  );
}
