import * as Slider from '@radix-ui/react-slider'
import { YEAR_MAX, YEAR_MIN } from '../../lib/placeFilters'
import styles from './Filters.module.css'

interface Props {
  from: number
  to: number
  /** 끄는 동안 매 값마다 */
  onChange: (from: number, to: number) => void
  /** 놓았을 때·키보드 한 번마다(Radix onValueCommit) */
  onCommit: (from: number, to: number) => void
}

const THUMB_LABELS = ['From year', 'To year'] as const

/** 핸들 2개 범위 슬라이더. 드래그·트랙 클릭·키보드(화살표 1년, PageUp/Down·Shift 10년, Home/End)는 Radix 가 맡는다 */
export function YearRangeSlider({ from, to, onChange, onCommit }: Props) {
  const values = [from, to]
  return (
    <fieldset className={styles.slider}>
      <legend className="visually-hidden">Year</legend>
      <Slider.Root
        className={styles.sliderRoot}
        min={YEAR_MIN}
        max={YEAR_MAX}
        step={1}
        minStepsBetweenThumbs={0}
        value={values}
        onValueChange={([nextFrom, nextTo]) => onChange(nextFrom, nextTo)}
        onValueCommit={([nextFrom, nextTo]) => onCommit(nextFrom, nextTo)}
      >
        <Slider.Track className={styles.track}>
          <Slider.Range className={styles.range} />
        </Slider.Track>
        {THUMB_LABELS.map((label, index) => (
          <Slider.Thumb key={label} className={styles.thumb} aria-label={label}>
            <span className={styles.thumbValue}>{values[index]}</span>
          </Slider.Thumb>
        ))}
      </Slider.Root>
    </fieldset>
  )
}
