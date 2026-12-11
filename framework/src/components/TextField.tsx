import type { Ref } from 'react';
interface TextFieldProps {
  id: 'email' | 'password';
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
  inputRef: Ref<HTMLInputElement>;
}
export function TextField({ id, label, value, onChange, invalid, inputRef }: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        ref={inputRef}
        type={id}
        id={id}
        name={id}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        autoComplete={id === 'email' ? 'username' : 'current-password'}
        aria-describedby="login-message"
        aria-invalid={invalid || undefined}
        required
      />
    </div>
  );
}
