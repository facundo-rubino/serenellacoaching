type OwnerFieldProps = {
  isOwner: boolean;
  name: string;
  label: string;
  help?: string;
  defaultValue: string | number;
  type?: string;
};

/**
 * Fields only Facundo edits (web address, order, how it shows in Google, embedded links).
 * For Serenella they travel hidden and keep their value.
 */
export function OwnerField({
  isOwner,
  name,
  label,
  help,
  defaultValue,
  type = "text",
}: OwnerFieldProps) {
  if (!isOwner) {
    return <input type="hidden" name={name} value={defaultValue} />;
  }

  return (
    <label>
      {label}
      <input name={name} type={type} defaultValue={defaultValue} />
      {help ? <small>{help}</small> : null}
    </label>
  );
}
