import { useId, useRef, useState, type FormEvent } from 'react'
import sendIcon from '../../assets/images/icon-send.png'
import { isValidEmail } from '../../lib/email'
import styles from './NewsletterForm.module.css'

type Status = 'idle' | 'valid' | 'invalid'

const ERROR_MESSAGE = 'Please enter a valid email!'

/**
 * 뉴스레터 폼 — Figma `@Input validation`.
 * 첫 검증은 blur·submit 때, 그 뒤로는 입력마다 다시 검증한다(타이핑 중 오류로 다그치지 않게).
 */
export function NewsletterForm() {
  const id = useId()
  const inputId = `${id}-email`
  const errorId = `${id}-error`
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [checked, setChecked] = useState(false)
  const [subscribed, setSubscribed] = useState(false)

  const status: Status = checked ? (isValidEmail(value) ? 'valid' : 'invalid') : 'idle'

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setChecked(true)
    if (isValidEmail(value)) {
      setSubscribed(true)
    } else {
      inputRef.current?.focus()
    }
  }

  return (
    <form className={styles.form} data-status={status} noValidate onSubmit={handleSubmit}>
      <label className={styles.label} htmlFor={inputId}>
        Subscribe to our newsletter
      </label>
      <div className={styles.field}>
        <input
          ref={inputRef}
          id={inputId}
          className={styles.input}
          type="email"
          name="email"
          autoComplete="email"
          placeholder="Enter your email"
          value={value}
          aria-invalid={checked ? status === 'invalid' : undefined}
          aria-describedby={status === 'invalid' ? errorId : undefined}
          onChange={(event) => {
            setValue(event.target.value)
            setSubscribed(false)
          }}
          onBlur={() => {
            if (value.trim() !== '') setChecked(true)
          }}
        />
        <button className={styles.send} type="submit" aria-label="Subscribe">
          <img src={sendIcon} alt="" width={32} height={32} />
        </button>
      </div>
      {/* 문구 한 줄 자리를 늘 잡아 둔다 — 오류·완료 문구가 나타나도 아래 내용이 밀리지 않게(둘은 동시에 안 나옴) */}
      <div className={styles.message}>
        {status === 'invalid' && (
          <p id={errorId} className={styles.error}>
            {ERROR_MESSAGE}
          </p>
        )}
        <p className={styles.success} role="status">
          {subscribed && (
            <span className={styles.successText}>Thanks! You&apos;re subscribed.</span>
          )}
        </p>
      </div>
    </form>
  )
}
