import styles from "./auth.module.scss";

/** The 6-digit code from the authenticator app. */
export function CodeField() {
  return (
    <label>
      Código de 6 números
      <input
        className={styles.code}
        name="code"
        inputMode="numeric"
        pattern="[0-9]{6}"
        maxLength={6}
        autoComplete="one-time-code"
        required
      />
    </label>
  );
}
